use std::cell::RefCell;
use std::collections::HashMap;
use std::sync::Arc;
use std::time::{Duration, Instant};

use axum::http::{StatusCode, header};
use compio::time::{Elapsed, timeout};
use cyper::{Client, redirect};
use futures_util::TryStreamExt;
use futures_util::lock::Mutex;
use jsonwebtoken::jwk::{
    AlgorithmParameters, EllipticCurve, Jwk, JwkSet, KeyAlgorithm, KeyOperations, PublicKeyUse,
};
use jsonwebtoken::{Algorithm, DecodingKey, Validation, decode, decode_header};
use rustls::{ClientConfig, RootCertStore};
use serde::Deserialize;
use serde::de::DeserializeOwned;
use snafu::{OptionExt, Report, ResultExt, Snafu, ensure};
use url::Url;

use crate::config::Provider;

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
    client: Client,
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

#[derive(Debug, Snafu)]
pub(super) enum Error {
    #[snafu(display("invalid OIDC endpoint URL"))]
    Url { source: url::ParseError },

    #[snafu(display("OIDC endpoints require HTTPS without credentials or fragments"))]
    Endpoint,

    #[snafu(display("OIDC issuer may not include a query"))]
    Query,

    #[snafu(display("SSL_CERT_FILE did not provide any usable certificates"))]
    Roots,

    #[snafu(display("could not configure OIDC TLS"))]
    Tls { source: rustls::Error },

    #[snafu(display("OIDC discovery issuer does not match LOCUS_ISSUER"))]
    Issuer,

    #[snafu(display("OIDC duplicate signing key ID"))]
    DuplicateKey,

    #[snafu(display("OIDC provider has no supported public signing keys with IDs"))]
    NoKeys,

    #[snafu(display("OIDC request timed out"))]
    Timeout { source: Elapsed },

    #[snafu(context(false), display("OIDC request failed"))]
    Request { source: cyper::Error },

    #[snafu(display("OIDC document exceeds {MAX_DOCUMENT} bytes"))]
    TooLarge,

    #[snafu(display("OIDC endpoint did not return HTTP 200"))]
    Status,

    #[snafu(display("invalid OIDC response document"))]
    Document { source: serde_json::Error },
}

#[derive(Debug, Eq, PartialEq, Snafu)]
pub(super) enum Denied {
    #[snafu(display("invalid access token"))]
    Invalid,

    #[snafu(display("OIDC signing keys unavailable"))]
    Unavailable,
}

impl Oidc {
    pub async fn open(provider: Provider) -> Result<Self, Error> {
        let issuer = https(&provider.issuer)?;
        ensure!(issuer.query().is_none(), QuerySnafu);
        let mut roots = RootCertStore::from_iter(webpki_roots::TLS_SERVER_ROOTS.iter().cloned());
        let native = rustls_native_certs::load_native_certs();
        let (loaded, _) = roots.add_parsable_certificates(native.certs);
        ensure!(
            loaded != 0 || std::env::var_os("SSL_CERT_FILE").is_none(),
            RootsSnafu
        );
        let config =
            ClientConfig::builder_with_provider(Arc::new(rustls::crypto::ring::default_provider()))
                .with_safe_default_protocol_versions()
                .context(TlsSnafu)?
                .with_root_certificates(roots)
                .with_no_client_auth();
        let client = client(config)?;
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
            .context(InvalidSnafu)?;
        if header.crit.is_some()
            || header.typ.is_some_and(|s| {
                !["JWT", "at+jwt", "application/at+jwt"]
                    .iter()
                    .any(|t| s.eq_ignore_ascii_case(t))
            })
        {
            return InvalidSnafu.fail();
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
                        eprintln!("OIDC discovery failed: {}", Report::from_error(err));
                        return UnavailableSnafu.fail();
                    }
                };
            }
        }
        let cache = self.cache.borrow();
        ensure!(Instant::now() < cache.expires, UnavailableSnafu);
        let key = cache.keys.get(&kid).context(InvalidSnafu)?;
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
            return InvalidSnafu.fail();
        }
        Ok(claims.sub)
    }
}

impl Keys {
    fn missing(&self, kid: &str) -> bool {
        Instant::now() >= self.expires || !self.keys.contains_key(kid)
    }

    async fn discover(provider: &Provider, client: &Client) -> Result<Self, Error> {
        let url = format!(
            "{}/.well-known/openid-configuration",
            provider.issuer.trim_end_matches('/')
        );
        let doc: Discovery = fetch(client, &url).await?;
        ensure!(doc.issuer == provider.issuer, IssuerSnafu);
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
            ensure!(keys.insert(id, key).is_none(), DuplicateKeySnafu);
        }
        ensure!(!keys.is_empty(), NoKeysSnafu);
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
    let url = Url::parse(input).context(UrlSnafu)?;
    if url.scheme() != "https"
        || url.host().is_none()
        || !url.username().is_empty()
        || url.password().is_some()
        || url.fragment().is_some()
    {
        return EndpointSnafu.fail();
    }
    Ok(url)
}

fn client(config: ClientConfig) -> Result<Client, Error> {
    Ok(Client::builder()
        .use_rustls(Arc::new(config))
        .no_proxy()
        .redirect(redirect::Policy::none())
        .build()?)
}

async fn fetch<T: DeserializeOwned>(client: &Client, input: &str) -> Result<T, Error> {
    let request = client
        .get(https(input)?)?
        .header(header::ACCEPT, "application/json, application/jwk-set+json")?;
    timeout(Duration::from_secs(8), async {
        let mut response = request.send().await?;
        ensure!(response.status() == StatusCode::OK, StatusSnafu);
        let size = response.content_length().unwrap_or(0);
        ensure!(size <= MAX_DOCUMENT as u64, TooLargeSnafu);
        let mut body = Vec::with_capacity(size as usize);
        while let Some(chunk) = response.try_next().await? {
            ensure!(chunk.len() <= MAX_DOCUMENT - body.len(), TooLargeSnafu);
            body.extend_from_slice(&chunk);
        }
        serde_json::from_slice(&body).context(DocumentSnafu)
    })
    .await
    .context(TimeoutSnafu)?
}

#[cfg(test)]
mod tests;
