use std::cell::RefCell;
use std::collections::HashMap;
use std::sync::Arc;
use std::time::{Duration, Instant};

use compio::net::TcpStream;
use compio::time::timeout;
use compio::tls::TlsConnector;
use futures_util::lock::Mutex;
use httparse::{EMPTY_HEADER, Response, Status};
use jsonwebtoken::jwk::{
    AlgorithmParameters, EllipticCurve, Jwk, JwkSet, KeyAlgorithm, KeyOperations, PublicKeyUse,
};
use jsonwebtoken::{Algorithm, DecodingKey, Validation, decode, decode_header};
use rustls::{ClientConfig, RootCertStore};
use serde::Deserialize;
use serde::de::DeserializeOwned;
use url::{Position, Url};

use crate::Error;
use crate::config::Provider;
use crate::http::{self, Framing, Message};

const MAX_DOCUMENT: usize = 1024 * 1024;
const LIFETIME: Duration = Duration::from_secs(600);
const REFRESH_INTERVAL: Duration = Duration::from_secs(30);

#[derive(Deserialize)]
struct Discovery {
    issuer: String,
    jwks_uri: String,
}

#[derive(Deserialize)]
struct Claims {
    iss: String,
    sub: String,
    token_use: Option<String>,
    typ: Option<String>,
}

pub(super) struct Oidc {
    pub provider: Provider,
    client: TlsConnector,
    cache: RefCell<Keys>,
    refresh: Mutex<Instant>,
}

struct Keys {
    keys: HashMap<String, Key>,
    expires: Instant,
}

struct Key {
    key: DecodingKey,
    validation: Validation,
}

#[derive(Debug, PartialEq, Eq)]
pub(super) enum Denied {
    Invalid,
    Unavailable,
}

impl Oidc {
    pub async fn open(provider: Provider) -> Result<Self, Error> {
        let issuer = https(&provider.issuer)?;
        if issuer.query().is_some() {
            return Err("OIDC issuer may not include a query".into());
        }
        let mut roots = RootCertStore::from_iter(webpki_roots::TLS_SERVER_ROOTS.iter().cloned());
        let native = rustls_native_certs::load_native_certs();
        let (loaded, _) = roots.add_parsable_certificates(native.certs);
        if loaded == 0 && std::env::var_os("SSL_CERT_FILE").is_some() {
            return Err("SSL_CERT_FILE did not provide any usable certificates".into());
        }
        let config =
            ClientConfig::builder_with_provider(Arc::new(rustls::crypto::ring::default_provider()))
                .with_safe_default_protocol_versions()?
                .with_root_certificates(roots)
                .with_no_client_auth();
        let client = TlsConnector::from(Arc::new(config));
        let keys = Keys::discover(&provider, &client).await?;
        Ok(Self {
            provider,
            client,
            cache: RefCell::new(keys),
            refresh: Mutex::new(Instant::now() + REFRESH_INTERVAL),
        })
    }

    pub async fn subject(&self, token: &str) -> Result<String, Denied> {
        let header = decode_header(token).map_err(|_| Denied::Invalid)?;
        let kid = header
            .kid
            .filter(|id| !id.is_empty())
            .ok_or(Denied::Invalid)?;
        if header.crit.is_some()
            || header.typ.is_some_and(|s| {
                !["JWT", "at+jwt", "application/at+jwt"]
                    .iter()
                    .any(|t| s.eq_ignore_ascii_case(t))
            })
        {
            return Err(Denied::Invalid);
        }
        // A key miss can signal rotation, but untrusted key IDs cannot cause
        // unbounded network requests or stall holders of current keys.
        if self.cache.borrow().missing(&kid) {
            let mut next = self.refresh.lock().await;
            if self.cache.borrow().missing(&kid) && Instant::now() >= *next {
                *next = Instant::now() + REFRESH_INTERVAL;
                match Keys::discover(&self.provider, &self.client).await {
                    Ok(keys) => self.cache.replace(keys),
                    Err(err) => {
                        eprintln!("OIDC discovery failed: {err}");
                        return Err(Denied::Unavailable);
                    }
                };
            }
        }
        let cache = self.cache.borrow();
        if Instant::now() >= cache.expires {
            return Err(Denied::Unavailable);
        }
        let key = cache.keys.get(&kid).ok_or(Denied::Invalid)?;
        let claims = decode::<Claims>(token, &key.key, &key.validation)
            .map_err(|_| Denied::Invalid)?
            .claims;
        if claims.iss != self.provider.issuer
            || claims.sub.trim().is_empty()
            || claims.sub.contains('\0')
            || claims.sub.len() > 255
            || claims.token_use.is_some_and(|s| s != "access")
            || claims.typ.is_some_and(|s| {
                !s.eq_ignore_ascii_case("bearer") && !s.eq_ignore_ascii_case("at+jwt")
            })
        {
            return Err(Denied::Invalid);
        }
        Ok(claims.sub)
    }
}

impl Keys {
    fn missing(&self, kid: &str) -> bool {
        Instant::now() >= self.expires || !self.keys.contains_key(kid)
    }

    async fn discover(provider: &Provider, client: &TlsConnector) -> Result<Self, Error> {
        let url = format!(
            "{}/.well-known/openid-configuration",
            provider.issuer.trim_end_matches('/')
        );
        let doc: Discovery = fetch(client, &url).await?;
        if doc.issuer != provider.issuer {
            return Err("OIDC discovery issuer does not match LOCUS_ISSUER".into());
        }
        Self::new(provider, fetch(client, &doc.jwks_uri).await?)
    }

    fn new(provider: &Provider, jwks: JwkSet) -> Result<Self, Error> {
        let mut keys = HashMap::new();
        for jwk in jwks.keys {
            let Some(key) = Key::new(provider, &jwk) else {
                continue;
            };
            let Some(id) = jwk.common.key_id.filter(|s| !s.is_empty()) else {
                continue;
            };
            if keys.insert(id, key).is_some() {
                return Err("OIDC duplicate signing key ID".into());
            }
        }
        if keys.is_empty() {
            return Err("OIDC provider has no supported public signing keys with IDs".into());
        }
        Ok(Self {
            keys,
            expires: Instant::now() + LIFETIME,
        })
    }
}

impl Key {
    fn new(provider: &Provider, jwk: &Jwk) -> Option<Self> {
        let params = &jwk.common;
        if !matches!(params.public_key_use, None | Some(PublicKeyUse::Signature))
            || params
                .key_operations
                .as_ref()
                .is_some_and(|ops| !ops.contains(&KeyOperations::Verify))
        {
            return None;
        }
        let algorithm = match (&jwk.algorithm, params.key_algorithm) {
            (AlgorithmParameters::RSA(rsa), alg) if rsa.n.len() >= 342 => match alg {
                Some(KeyAlgorithm::RS256) | None => Algorithm::RS256,
                Some(KeyAlgorithm::RS384) => Algorithm::RS384,
                Some(KeyAlgorithm::RS512) => Algorithm::RS512,
                Some(KeyAlgorithm::PS256) => Algorithm::PS256,
                Some(KeyAlgorithm::PS384) => Algorithm::PS384,
                Some(KeyAlgorithm::PS512) => Algorithm::PS512,
                _ => return None,
            },
            (AlgorithmParameters::EllipticCurve(ec), Some(KeyAlgorithm::ES256) | None)
                if ec.curve == EllipticCurve::P256 =>
            {
                Algorithm::ES256
            }
            (AlgorithmParameters::EllipticCurve(ec), Some(KeyAlgorithm::ES384) | None)
                if ec.curve == EllipticCurve::P384 =>
            {
                Algorithm::ES384
            }
            (AlgorithmParameters::OctetKeyPair(ed), Some(KeyAlgorithm::EdDSA) | None)
                if ed.curve == EllipticCurve::Ed25519 && ed.x.len() == 43 =>
            {
                Algorithm::EdDSA
            }
            _ => return None,
        };
        let key = DecodingKey::from_jwk(jwk).ok()?;
        let mut validation = Validation::new(algorithm);
        validation.set_required_spec_claims(&["exp", "iss", "aud", "sub"]);
        validation.set_issuer(&[&provider.issuer]);
        validation.set_audience(&[&provider.audience]);
        validation.leeway = 0;
        validation.reject_tokens_expiring_in_less_than = 1;
        validation.validate_nbf = true;
        Some(Self { key, validation })
    }
}

fn https(input: &str) -> Result<Url, Error> {
    let url = Url::parse(input)?;
    if url.scheme() != "https"
        || url.host().is_none()
        || !url.username().is_empty()
        || url.password().is_some()
        || url.fragment().is_some()
    {
        return Err("OIDC endpoints require HTTPS without credentials or fragments".into());
    }
    Ok(url)
}

async fn fetch<T: DeserializeOwned>(client: &TlsConnector, input: &str) -> Result<T, Error> {
    let url = https(input)?;
    timeout(Duration::from_secs(8), async {
        let host = url
            .host_str()
            .ok_or("missing OIDC host")?
            .trim_matches(['[', ']']);
        let stream = TcpStream::connect((host, url.port().unwrap_or(443))).await?;
        let mut stream = client.connect(host, stream).await?;
        let request = format!(
            "GET {} HTTP/1.1\r\nHost: {}\r\nAccept: application/json, \
             application/jwk-set+json\r\nConnection: close\r\n\r\n",
            &url[Position::BeforePath..],
            &url[Position::BeforeHost..Position::AfterPort],
        );
        http::write(&mut stream, request.into_bytes()).await?;
        let mut msg = Message::read(&mut stream).await?;
        let mut headers = [EMPTY_HEADER; 64];
        let mut response = Response::new(&mut headers);
        if response.parse(msg.head())? != Status::Complete(msg.head().len())
            || response.code != Some(200)
        {
            return Err("OIDC endpoint did not return HTTP 200".into());
        }
        let framing = Framing::parse(response.headers, Framing::UntilClose, MAX_DOCUMENT)?;
        let body = msg.body(&mut stream, framing, MAX_DOCUMENT).await?;
        Ok(serde_json::from_slice(body)?)
    })
    .await?
}

#[cfg(test)]
mod tests;
