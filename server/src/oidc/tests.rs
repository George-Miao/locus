use std::cell::RefCell;
use std::sync::Arc;
use std::time::{Duration, Instant};

use base64::Engine;
use base64::engine::general_purpose::URL_SAFE_NO_PAD;
use compio::tls::TlsConnector;
use futures_util::lock::Mutex;
use jsonwebtoken::{Algorithm, EncodingKey, Header, encode};
use rustls::{ClientConfig, RootCertStore};
use serde_json::{Value, json};

use super::{Denied, Keys, Oidc, Provider, https};

fn provider() -> Provider {
    Provider {
        issuer: "https://login.example/tenant".into(),
        client_id: "mobile".into(),
        audience: "locus".into(),
    }
}

// The first Ed25519 example in RFC 8032 section 7.1.
fn public() -> Value {
    let x =
        hex::decode("d75a980182b10ab7d54bfed3c964073a0ee172f3daa62325af021a68f707511a").unwrap();
    json!({"kty":"OKP", "crv":"Ed25519", "x":URL_SAFE_NO_PAD.encode(x), "kid":"one", "use":"sig"})
}

fn issuer() -> Oidc {
    let provider = provider();
    let jwks = serde_json::from_value(json!({"keys":[public()]})).unwrap();
    let cache = RefCell::new(Keys::new(&provider, jwks).unwrap());
    let config =
        ClientConfig::builder_with_provider(Arc::new(rustls::crypto::ring::default_provider()))
            .with_safe_default_protocol_versions()
            .unwrap()
            .with_root_certificates(RootCertStore::empty())
            .with_no_client_auth();
    Oidc {
        provider,
        client: TlsConnector::from(Arc::new(config)),
        cache,
        refresh: Mutex::new(Instant::now() + Duration::from_secs(600)),
    }
}

fn signed(claims: &Value, kid: &str, typ: &str) -> String {
    let der = hex::decode(concat!(
        "302e020100300506032b657004220420",
        "9d61b19deffd5a60ba844af492ec2cc44449c5697b326919703bac031cae7f60"
    ))
    .unwrap();
    let mut header = Header::new(Algorithm::EdDSA);
    header.kid = Some(kid.into());
    header.typ = Some(typ.into());
    encode(&header, claims, &EncodingKey::from_ed_der(&der)).unwrap()
}

fn access() -> Value {
    json!({
        "iss":provider().issuer, "aud":["locus", "profile"], "sub":"user-a",
        "exp":4102444800_u64, "token_use":"access"
    })
}

#[compio::test]
async fn validates_audience_time_and_token_purpose_before_authorizing_subject() {
    let verifier = issuer();
    let token = signed(&access(), "one", "at+jwt");
    assert_eq!(verifier.subject(&token).await.unwrap(), "user-a");
    for (field, value) in [
        ("aud", json!("mobile")),
        ("aud", json!([])),
        ("iss", json!("https://login.example/other")),
        ("iss", json!([provider().issuer])),
        ("exp", json!(1)),
        ("exp", Value::Null),
        ("nbf", json!(4102444800_u64)),
        ("sub", json!("")),
        ("sub", json!("a\0b")),
        ("token_use", json!("id")),
        ("typ", json!("Refresh")),
    ] {
        let mut claims = access();
        claims[field] = value;
        let token = signed(&claims, "one", "JWT");
        assert_eq!(
            verifier.subject(&token).await,
            Err(Denied::Invalid),
            "{field}"
        );
    }
}

#[compio::test]
async fn rejects_tampering_wrong_keys_and_expired_key_cache() {
    let verifier = issuer();
    let token = signed(&access(), "one", "JWT");
    let mut claims = access();
    claims["sub"] = json!("user-b");
    let payload = URL_SAFE_NO_PAD.encode(serde_json::to_vec(&claims).unwrap());
    let forgery = token.replace(token.split('.').nth(1).unwrap(), &payload);
    for invalid in [
        forgery,
        signed(&access(), "two", "JWT"),
        signed(&access(), "one", "id+jwt"),
    ] {
        assert_eq!(verifier.subject(&invalid).await, Err(Denied::Invalid));
    }
    verifier.cache.borrow_mut().expires = Instant::now();
    assert_eq!(verifier.subject(&token).await, Err(Denied::Unavailable));
}

#[test]
fn rejects_ambiguous_or_ineligible_signing_keys() {
    let mut encryption = public();
    encryption["use"] = json!("enc");
    let mut signing_only = public();
    signing_only["key_ops"] = json!(["sign"]);
    let symmetric = json!({"kty":"oct", "alg":"HS256", "k":"AQID", "kid":"one"});
    for keys in [
        json!([public(), public()]),
        json!([encryption, signing_only, symmetric]),
    ] {
        let set = serde_json::from_value(json!({"keys":keys})).unwrap();
        assert!(Keys::new(&provider(), set).is_err());
    }
}

#[test]
fn discovery_cannot_downgrade_transport_or_embed_credentials() {
    for url in [
        "http://example.test/keys",
        "https://user@example.test",
        "https://example.test/#keys",
    ] {
        assert!(https(url).is_err());
    }
}
