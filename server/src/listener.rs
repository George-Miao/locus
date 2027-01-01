use std::cell::Cell;
use std::convert::Infallible;
use std::future::ready;
use std::io;
use std::net::{Shutdown, SocketAddr};
use std::rc::Rc;
use std::sync::Arc;
use std::time::Duration;

use async_lock::{Semaphore, SemaphoreGuardArc};
use axum::Router;
use axum::extract::Request;
use compio::buf::{BufResult, IoBuf, IoBufMut};
use compio::io::{AsyncRead, AsyncWrite};
use compio::net::{TcpListener, TcpStream};
use compio::runtime::{JoinHandle, spawn};
use compio::time::{sleep, timeout};
use compio::tls::{TlsAcceptor, TlsStream};
use cyper_axum::{IncomingStream, Listener};
use futures_util::io::{AsyncReadExt, AsyncWriteExt, ReadHalf, WriteHalf};
use futures_util::stream::{LocalBoxStream, StreamExt};
use snafu::Report;
use socket2::SockRef;
use tower::{Service, service_fn};

use crate::config::Tls;

const CONNECTIONS: usize = 64;

type Secure = TlsStream<TcpStream>;
type Stream = (Half<ReadHalf<Secure>>, Half<WriteHalf<Secure>>);
type Peer = (SocketAddr, Option<Rc<Session>>);

// Hyper reads ahead while flushing replies. A completion-based split would
// keep TLS locked until the next read finishes. Split TLS per poll instead.
enum Half<T> {
    Plain(TcpStream),
    Tls(T),
}

impl AsyncRead for Half<ReadHalf<Secure>> {
    async fn read<B: IoBufMut>(&mut self, mut buf: B) -> BufResult<usize, B> {
        let reader = match self {
            Self::Plain(socket) => return socket.read(buf).await,
            Self::Tls(reader) => reader,
        };
        let result = reader.read(buf.ensure_init()).await;
        if let Ok(n) = result {
            // SAFETY: ensure_init initialized the entire slice passed to
            // rustls, and the concrete reader reports at most its length.
            unsafe { buf.advance_to(n) };
        }
        BufResult(result, buf)
    }
}

impl AsyncWrite for Half<WriteHalf<Secure>> {
    async fn write<B: IoBuf>(&mut self, buf: B) -> BufResult<usize, B> {
        match self {
            Self::Plain(socket) => socket.write(buf).await,
            Self::Tls(writer) => BufResult(writer.write(buf.as_init()).await, buf),
        }
    }

    async fn flush(&mut self) -> io::Result<()> {
        match self {
            Self::Plain(socket) => socket.flush().await,
            Self::Tls(writer) => writer.flush().await,
        }
    }

    async fn shutdown(&mut self) -> io::Result<()> {
        match self {
            Self::Plain(socket) => socket.shutdown().await,
            Self::Tls(writer) => writer.close().await,
        }
    }
}

// Keep the slot and deadlines until Hyper drops the connection service, not
// just until the handler returns. A slow reader can stall the response too.
struct Session {
    _slot: SemaphoreGuardArc,
    _lifetime: JoinHandle<()>,
    headers: Cell<Option<JoinHandle<()>>>,
}

fn deadline(socket: TcpStream, seconds: u64) -> JoinHandle<()> {
    spawn(async move {
        sleep(Duration::from_secs(seconds)).await;
        let _ = SockRef::from(&socket).shutdown(Shutdown::Both);
    })
}

struct Incoming {
    address: SocketAddr,
    ready: LocalBoxStream<'static, (Stream, Peer)>,
}

impl Listener for Incoming {
    type Addr = Peer;
    type Io = Stream;

    async fn accept(&mut self) -> (Self::Io, Self::Addr) {
        self.ready
            .next()
            .await
            .expect("TCP accept loop is infinite")
    }

    fn local_addr(&self) -> io::Result<Self::Addr> {
        Ok((self.address, None))
    }
}

pub(super) async fn serve(
    mut listener: TcpListener,
    address: SocketAddr,
    mut tls: Option<(Tls, TlsAcceptor)>,
    router: Router,
) -> io::Result<()> {
    let slots = Arc::new(Semaphore::new(CONNECTIONS));
    let incoming = async_stream::stream! {
        loop {
            let slot = slots.acquire_arc().await;
            let (socket, peer) = Listener::accept(&mut listener).await;
            if let Some((files, current)) = &mut tls && files.refresh() {
                match files.acceptor().await {
                    Ok(next) => {
                        *current = next;
                        eprintln!("reloaded TLS certificate");
                    }
                    Err(err) => eprintln!("retained current TLS certificate: {}", Report::from_error(err)),
                }
            }
            let acceptor = tls.as_ref().map(|(_, acceptor)| acceptor.clone());
            yield async move {
                let stream = match acceptor {
                    Some(acceptor) => {
                        let tls = timeout(Duration::from_secs(10), acceptor.accept(socket.clone()))
                            .await.ok()?.ok()?;
                        let (read, write) = tls.split();
                        (Half::Tls(read), Half::Tls(write))
                    }
                    None => (Half::Plain(socket.clone()), Half::Plain(socket.clone())),
                };
                let session = Session {
                    _slot: slot,
                    _lifetime: deadline(socket.clone(), 180),
                    headers: Cell::new(Some(deadline(socket, 10))),
                };
                Some((stream, (peer, Some(Rc::new(session)))))
            };
        }
    };
    let streams = incoming
        .buffer_unordered(CONNECTIONS)
        .filter_map(ready)
        .boxed_local();
    let service = service_fn(move |connection: IncomingStream<'_, Incoming>| {
        let session = connection
            .remote_addr()
            .1
            .clone()
            .expect("accepted socket has a session");
        let mut router = router.clone();
        ready(Ok::<_, Infallible>(service_fn(move |request: Request| {
            session.headers.take();
            router.call(request)
        })))
    });
    cyper_axum::serve(
        Incoming {
            address,
            ready: streams,
        },
        service,
    )
    .await
}

#[cfg(test)]
mod tests {
    use axum::routing::get;
    use cyper::Client;

    use super::*;

    #[compio::test]
    async fn response_does_not_wait_for_a_second_request_or_eof() {
        let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
        let address = listener.local_addr().unwrap();
        let router = Router::new().route("/", get(|| async { "complete" }));
        let _server = spawn(serve(listener, address, None, router));
        let client = Client::builder().no_proxy().build().unwrap();
        let request = client.get(format!("http://{address}/")).unwrap();
        let reply = timeout(Duration::from_secs(3), async {
            request.send().await.unwrap().bytes().await.unwrap()
        })
        .await
        .expect("a pending read must not block a write");
        assert_eq!(reply, "complete");
    }
}
