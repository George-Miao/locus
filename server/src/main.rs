mod api;
mod config;
mod listener;
mod oidc;

use std::io;
use std::net::SocketAddr;
use std::time::Duration;

use api::Api;
use compio::net::TcpListener;
use compio::time::{Elapsed, timeout};
use config::Config;
use oidc::Oidc;
use snafu::{ResultExt, Snafu};

#[derive(Debug, Snafu)]
enum Error {
    #[snafu(transparent)]
    Config { source: config::Error },

    #[snafu(transparent)]
    Oidc { source: oidc::Error },

    #[snafu(display("timed out opening the history store"))]
    DatabaseTimeout { source: Elapsed },

    #[snafu(display("could not listen on {address}"))]
    Bind {
        address: SocketAddr,
        source: io::Error,
    },

    #[snafu(display("could not determine the listening address"))]
    LocalAddress { source: io::Error },

    #[snafu(display("could not serve the Locus API"))]
    Serve { source: io::Error },
}

#[compio::main]
#[snafu::report]
async fn main() -> Result<(), Error> {
    let config = Config::load()?;
    let tls = match config.tls {
        Some(files) => {
            let acceptor = files.acceptor().await?;
            Some((files, acceptor))
        }
        None => {
            eprintln!("HTTP mode: restrict access to the trusted TLS reverse proxy");
            None
        }
    };
    let oidc = Oidc::open(config.oidc).await?;
    let api = timeout(Duration::from_secs(30), Api::open(oidc, config.database))
        .await
        .context(DatabaseTimeoutSnafu)??;
    let listener = TcpListener::bind(config.listen).await.context(BindSnafu {
        address: config.listen,
    })?;
    let address = listener.local_addr().context(LocalAddressSnafu)?;
    eprintln!("Locus listening on {address}");
    listener::serve(listener, address, tls, api.router())
        .await
        .context(ServeSnafu)
}
