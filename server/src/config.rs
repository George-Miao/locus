use std::env::{self, VarError};
use std::net::SocketAddr;
use std::path::PathBuf;
use std::sync::Arc;
use std::sync::atomic::{AtomicBool, Ordering};

use compio::net::ToSocketAddrsAsync;
use compio::tls::TlsAcceptor;
use compio_postgres::{
    AuthenticationPolicy, Connection, ConnectionOptions, QueryLimits, TcpConfig, TcpOptions,
    TcpTransport, WireLimits,
};
use locus_server::Store;
use rustls::ServerConfig;
use rustls::pki_types::pem::PemObject;
use rustls::pki_types::{CertificateDer, PrivateKeyDer};
use serde::Serialize;

use crate::Error;

pub(super) struct Config {
    pub listen: SocketAddr,
    pub tls: Option<Tls>,
    pub oidc: Provider,
    pub database: Database,
}

#[derive(Serialize)]
pub(super) struct Provider {
    pub issuer: String,
    pub client_id: String,
    pub audience: String,
}

pub(super) struct Database {
    host: String,
    port: u16,
    user: String,
    database: String,
    password: compio_postgres::Zeroizing<String>,
}

pub(super) struct Tls {
    cert: PathBuf,
    key: PathBuf,
    reload: Arc<AtomicBool>,
}

fn required(name: &str) -> Result<String, Error> {
    match env::var(name) {
        Ok(s) if !s.trim().is_empty() => Ok(s),
        _ => Err(format!("set {name} to a nonempty UTF-8 value").into()),
    }
}

fn setting(name: &str, default: &str) -> Result<String, Error> {
    match env::var(name) {
        Ok(s) => Ok(s),
        Err(VarError::NotPresent) => Ok(default.to_owned()),
        Err(VarError::NotUnicode(_)) => Err(format!("invalid UTF-8 in {name}").into()),
    }
}

impl Config {
    pub fn load() -> Result<Self, Error> {
        let oidc = Provider {
            issuer: required("LOCUS_ISSUER")?,
            client_id: required("LOCUS_CLIENT_ID")?,
            audience: required("LOCUS_AUDIENCE")?,
        };
        if oidc.client_id == oidc.audience {
            return Err("LOCUS_AUDIENCE must identify the API, not the OIDC client".into());
        }
        let tls = if setting("LOCUS_TRUST_PROXY", "false")?.parse::<bool>()? {
            if env::var_os("LOCUS_TLS_CERT").is_some() || env::var_os("LOCUS_TLS_KEY").is_some() {
                return Err("choose either LOCUS_TRUST_PROXY or a TLS certificate and key".into());
            }
            None
        } else {
            let reload = Arc::new(AtomicBool::new(false));
            #[cfg(unix)]
            signal_hook::flag::register(signal_hook::consts::signal::SIGHUP, reload.clone())?;
            Some(Tls {
                cert: setting("LOCUS_TLS_CERT", "tls/fullchain.pem")?.into(),
                key: setting("LOCUS_TLS_KEY", "tls/privkey.pem")?.into(),
                reload,
            })
        };
        Ok(Self {
            listen: setting("LOCUS_LISTEN", "127.0.0.1:8443")?.parse()?,
            tls,
            oidc,
            database: Database {
                host: setting("PGHOST", "127.0.0.1")?,
                port: setting("PGPORT", "5432")?.parse()?,
                user: setting("PGUSER", "locus")?,
                database: setting("PGDATABASE", "locus")?,
                password: compio_postgres::Zeroizing::new(required("PGPASSWORD")?),
            },
        })
    }
}

impl Tls {
    pub fn refresh(&self) -> bool {
        self.reload.swap(false, Ordering::Relaxed)
    }

    pub async fn acceptor(&self) -> Result<TlsAcceptor, Error> {
        let cert = compio::fs::read(&self.cert).await?;
        let chain = CertificateDer::pem_slice_iter(&cert).collect::<Result<Vec<_>, _>>()?;
        let pem = compio_postgres::Zeroizing::new(compio::fs::read(&self.key).await?);
        let key = PrivateKeyDer::from_pem_slice(&pem)?;
        let config =
            ServerConfig::builder_with_provider(Arc::new(rustls::crypto::ring::default_provider()))
                .with_safe_default_protocol_versions()?
                .with_no_client_auth()
                .with_single_cert(chain, key)?;
        Ok(TlsAcceptor::from(Arc::new(config)))
    }
}

impl Database {
    pub async fn connect(&self) -> Result<Store<TcpTransport>, Error> {
        let addr = (self.host.as_str(), self.port)
            .to_socket_addrs_async()
            .await?
            .next()
            .ok_or("PGHOST has no addresses")?;
        let options = ConnectionOptions::internet_service()
            .with_wire_limits(WireLimits::large())
            .with_query_limits(QueryLimits::large_results());
        let config = TcpConfig::new(
            addr,
            self.user.as_str(),
            self.database.as_str(),
            AuthenticationPolicy::scram_sha256(self.password.as_str()),
            TcpOptions::low_latency(),
            options,
        );
        Ok(Store::open(Connection::connect_tcp(config).await?).await?)
    }
}
