use std::env::{self, VarError};
use std::io;
use std::net::{AddrParseError, SocketAddr};
use std::num::ParseIntError;
use std::path::PathBuf;
use std::str::ParseBoolError;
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
use rustls::pki_types::pem::{self, PemObject};
use rustls::pki_types::{CertificateDer, PrivateKeyDer};
use serde::Serialize;
use snafu::{OptionExt, ResultExt, Snafu, ensure};

#[derive(Debug, Snafu)]
pub(super) enum Error {
    #[snafu(display("set {name} to a nonempty UTF-8 value"))]
    Required { name: &'static str },

    #[snafu(display("invalid UTF-8 in {name}"))]
    Encoding { name: &'static str },

    #[snafu(display("LOCUS_AUDIENCE must identify the API, not the OIDC client"))]
    Audience,

    #[snafu(display("invalid LOCUS_TRUST_PROXY"))]
    Proxy { source: ParseBoolError },

    #[snafu(display("choose either LOCUS_TRUST_PROXY or a TLS certificate and key"))]
    ConflictingTls,

    #[cfg(unix)]
    #[snafu(display("could not register the TLS reload signal"))]
    Reload { source: io::Error },

    #[snafu(display("invalid LOCUS_LISTEN"))]
    Listen { source: AddrParseError },

    #[snafu(display("invalid PGPORT"))]
    Port { source: ParseIntError },

    #[snafu(display("could not read {}", path.display()))]
    Read { path: PathBuf, source: io::Error },

    #[snafu(display("invalid PEM in {}", path.display()))]
    Pem { path: PathBuf, source: pem::Error },

    #[snafu(display("could not configure server TLS"))]
    Tls { source: rustls::Error },

    #[snafu(display("could not resolve PGHOST"))]
    Resolve { source: io::Error },

    #[snafu(display("PGHOST has no addresses"))]
    NoAddress,

    #[snafu(display("could not connect to PostgreSQL"))]
    Connect { source: compio_postgres::Error },

    #[snafu(display("could not initialize the history store"))]
    Open { source: locus_server::Error },
}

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

fn required(name: &'static str) -> Result<String, Error> {
    // VarError::NotUnicode carries the original value, which can be a password.
    env::var(name)
        .ok()
        .filter(|s| !s.trim().is_empty())
        .context(RequiredSnafu { name })
}

fn setting(name: &'static str, default: &str) -> Result<String, Error> {
    match env::var(name) {
        Ok(s) => Ok(s),
        Err(VarError::NotPresent) => Ok(default.to_owned()),
        Err(VarError::NotUnicode(_)) => EncodingSnafu { name }.fail(),
    }
}

impl Config {
    pub fn load() -> Result<Self, Error> {
        let oidc = Provider {
            issuer: required("LOCUS_ISSUER")?,
            client_id: required("LOCUS_CLIENT_ID")?,
            audience: required("LOCUS_AUDIENCE")?,
        };
        ensure!(oidc.client_id != oidc.audience, AudienceSnafu);
        let trust_proxy = setting("LOCUS_TRUST_PROXY", "false")?
            .parse()
            .context(ProxySnafu)?;
        let tls = if trust_proxy {
            ensure!(
                env::var_os("LOCUS_TLS_CERT").is_none() && env::var_os("LOCUS_TLS_KEY").is_none(),
                ConflictingTlsSnafu
            );
            None
        } else {
            let reload = Arc::new(AtomicBool::new(false));
            #[cfg(unix)]
            signal_hook::flag::register(signal_hook::consts::signal::SIGHUP, reload.clone())
                .context(ReloadSnafu)?;
            Some(Tls {
                cert: setting("LOCUS_TLS_CERT", "tls/fullchain.pem")?.into(),
                key: setting("LOCUS_TLS_KEY", "tls/privkey.pem")?.into(),
                reload,
            })
        };
        Ok(Self {
            listen: setting("LOCUS_LISTEN", "127.0.0.1:8443")?
                .parse()
                .context(ListenSnafu)?,
            tls,
            oidc,
            database: Database {
                host: setting("PGHOST", "127.0.0.1")?,
                port: setting("PGPORT", "5432")?.parse().context(PortSnafu)?,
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
        let cert = compio::fs::read(&self.cert)
            .await
            .context(ReadSnafu { path: &self.cert })?;
        let chain = CertificateDer::pem_slice_iter(&cert)
            .collect::<Result<Vec<_>, _>>()
            .context(PemSnafu { path: &self.cert })?;
        let pem = compio_postgres::Zeroizing::new(
            compio::fs::read(&self.key)
                .await
                .context(ReadSnafu { path: &self.key })?,
        );
        let key = PrivateKeyDer::from_pem_slice(&pem).context(PemSnafu { path: &self.key })?;
        let config =
            ServerConfig::builder_with_provider(Arc::new(rustls::crypto::ring::default_provider()))
                .with_safe_default_protocol_versions()
                .context(TlsSnafu)?
                .with_no_client_auth()
                .with_single_cert(chain, key)
                .context(TlsSnafu)?;
        Ok(TlsAcceptor::from(Arc::new(config)))
    }
}

impl Database {
    pub async fn connect(&self) -> Result<Store<TcpTransport>, Error> {
        let addr = (self.host.as_str(), self.port)
            .to_socket_addrs_async()
            .await
            .context(ResolveSnafu)?
            .next()
            .context(NoAddressSnafu)?;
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
        let db = Connection::connect_tcp(config)
            .await
            .context(ConnectSnafu)?;
        Store::open(db).await.context(OpenSnafu)
    }
}
