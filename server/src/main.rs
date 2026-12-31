mod api;
mod config;
mod http;
mod oidc;

use std::cell::RefCell;
use std::io;
use std::time::Duration;

use api::Api;
use compio::net::{TcpListener, TcpStream};
use compio::time::{sleep, timeout};
use compio::tls::TlsAcceptor;
use config::{Config, Tls};
use futures_util::StreamExt;
use oidc::Oidc;

type Error = Box<dyn std::error::Error>;

struct Server {
    api: Api,
    tls: Option<(Tls, RefCell<TlsAcceptor>)>,
}

impl Server {
    async fn serve(&self, stream: TcpStream) -> io::Result<()> {
        let Some((tls, current)) = &self.tls else {
            return self.api.serve(stream).await;
        };
        if tls.refresh() {
            match tls.acceptor().await {
                Ok(next) => {
                    current.replace(next);
                    eprintln!("reloaded TLS certificate");
                }
                Err(err) => eprintln!("retained current TLS certificate: {err}"),
            }
        }
        let acceptor = current.borrow().clone();
        let stream = timeout(Duration::from_secs(10), acceptor.accept(stream))
            .await
            .map_err(|_| io::ErrorKind::TimedOut)??;
        self.api.serve(stream).await
    }
}

#[compio::main]
async fn main() -> Result<(), Error> {
    let config = Config::load()?;
    let tls = match config.tls {
        Some(files) => {
            let acceptor = files.acceptor().await?;
            Some((files, RefCell::new(acceptor)))
        }
        None => {
            eprintln!("HTTP mode: restrict access to the trusted TLS reverse proxy");
            None
        }
    };
    let oidc = Oidc::open(config.oidc).await?;
    let api = timeout(Duration::from_secs(30), Api::open(oidc, config.database)).await??;
    let server = Server { api, tls };
    let listener = TcpListener::bind(config.listen).await?;
    eprintln!("Locus listening on {}", listener.local_addr()?);
    let server = &server;
    listener
        .incoming()
        .for_each_concurrent(64, |incoming| async move {
            match incoming {
                Ok(stream) => {
                    // Dropping the connection cancels stalled transfers and
                    // queries.
                    let _ = timeout(Duration::from_secs(180), server.serve(stream)).await;
                }
                Err(err) => {
                    eprintln!("accept failed: {err}");
                    sleep(Duration::from_secs(1)).await;
                }
            }
        })
        .await;
    Ok(())
}
