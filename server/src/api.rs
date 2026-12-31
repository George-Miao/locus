use std::io;
use std::time::Duration;

use compio::io::{AsyncRead, AsyncWrite, AsyncWriteExt};
use compio::time::timeout;
use compio_postgres::TcpTransport;
use futures_util::future::select_all;
use futures_util::lock::Mutex;
use httparse::{EMPTY_HEADER, Request, Status};
use locus_core::history::{Edit, Query};
use locus_server::{Account, Error as StoreError, Store};
use serde::{Deserialize, Serialize};
use serde_json::{from_slice, to_vec};

use crate::Error;
use crate::config::Database;
use crate::http::{self, Framing, Message, header};
use crate::oidc::{Denied, Oidc};

const MAX_BODY: usize = 8 * 1024 * 1024;
const WORKERS: usize = 4;

type History = Store<TcpTransport>;
type Reply = Result<Vec<u8>, Failure>;

pub(super) struct Api {
    oidc: Oidc,
    database: Database,
    workers: [Mutex<Option<History>>; WORKERS],
}

#[derive(Clone, Copy)]
enum Route {
    Upload,
    Edit,
    Changes,
    Map,
    Search,
    Backup,
    Progress,
}

#[derive(Deserialize)]
struct Cursor {
    after: i64,
    revision: Option<i64>,
}

#[derive(Deserialize)]
struct Progress<'a> {
    stream: &'a str,
}

#[derive(Serialize)]
struct Identity<'a> {
    issuer: &'a str,
    subject: &'a str,
}

#[derive(Serialize)]
struct Receipt {
    next: i64,
}

#[derive(Debug)]
enum Failure {
    BadRequest,
    Unauthorized,
    NotFound,
    Conflict(Option<i64>),
    Unavailable,
    Internal,
}

impl Api {
    pub async fn open(oidc: Oidc, database: Database) -> Result<Self, Error> {
        // Finish schema initialization before concurrent connections can open.
        let first = database.connect().await?;
        let mut workers = std::array::from_fn(|_| Mutex::new(None));
        workers[0] = Mutex::new(Some(first));
        Ok(Self {
            oidc,
            database,
            workers,
        })
    }

    pub async fn serve(&self, mut stream: impl AsyncRead + AsyncWrite) -> io::Result<()> {
        let result = self.request(&mut stream).await;
        let (status, bytes) = match result {
            Ok(body) => ("200 OK", body),
            Err(error) => error.response(),
        };
        let challenge = if status == "401 Unauthorized" {
            "WWW-Authenticate: Bearer\r\n"
        } else {
            ""
        };
        let head = format!(
            "HTTP/1.1 {status}\r\nConnection: close\r\nCache-Control: no-store\r\nContent-Type: \
             application/json\r\n{challenge}Content-Length: {}\r\n\r\n",
            bytes.len()
        );
        stream.write_all(head.into_bytes()).await.0?;
        http::write(&mut stream, bytes).await?;
        stream.shutdown().await
    }

    async fn request(&self, stream: &mut (impl AsyncRead + AsyncWrite)) -> Reply {
        let mut msg = timeout(Duration::from_secs(10), Message::read(stream))
            .await
            .map_err(|_| Failure::BadRequest)??;
        let mut headers = [EMPTY_HEADER; 64];
        let mut req = Request::new(&mut headers);
        let status = req.parse(msg.head()).map_err(|_| Failure::BadRequest)?;
        if status != Status::Complete(msg.head().len())
            || req.version == Some(1) && header(req.headers, "Host")?.is_none_or(str::is_empty)
        {
            return Err(Failure::BadRequest);
        }
        let framing = Framing::parse(req.headers, Framing::Length(0), MAX_BODY)?;
        if req.method == Some("GET") && framing != Framing::Length(0) {
            return Err(Failure::BadRequest);
        }
        if (req.method, req.path) == (Some("GET"), Some("/config")) {
            return json(&self.oidc.provider);
        }
        let bearer = header(req.headers, "Authorization")?
            .and_then(|s| s.split_once(' '))
            .filter(|(scheme, _)| scheme.eq_ignore_ascii_case("Bearer"))
            .ok_or(Failure::Unauthorized)?;
        let subject = self.oidc.subject(bearer.1.trim_start_matches(' ')).await?;
        let issuer = &self.oidc.provider.issuer;
        let subject = subject.as_str();
        let route = match (req.method, req.path) {
            (Some("GET"), Some("/me")) => return json(&Identity { issuer, subject }),
            (Some("POST"), Some("/upload")) => Route::Upload,
            (Some("POST"), Some("/edit")) => Route::Edit,
            (Some("POST"), Some("/changes")) => Route::Changes,
            (Some("POST"), Some("/map")) => Route::Map,
            (Some("POST"), Some("/search")) => Route::Search,
            (Some("POST"), Some("/backup")) => Route::Backup,
            (Some("POST"), Some("/progress")) => Route::Progress,
            _ => return Err(Failure::NotFound),
        };
        if let Some(expect) = header(req.headers, "Expect")? {
            if !expect.eq_ignore_ascii_case("100-continue") {
                return Err(Failure::BadRequest);
            }
            stream.write_all("HTTP/1.1 100 Continue\r\n\r\n").await.0?;
            stream.flush().await?;
        }
        let body = timeout(Duration::from_secs(60), msg.body(stream, framing, MAX_BODY))
            .await
            .map_err(|_| Failure::BadRequest)??;
        self.execute(route, Account { issuer, subject }, body).await
    }

    async fn execute(&self, route: Route, user: Account<'_>, body: &[u8]) -> Reply {
        let mut slot = match self.workers.iter().find_map(Mutex::try_lock) {
            Some(guard) => guard,
            None => select_all(self.workers.iter().map(Mutex::lock)).await.0,
        };
        // Take ownership across awaits: cancellation or a failed transaction
        // must never put an indeterminate connection back into circulation.
        let mut db = match slot.take() {
            Some(db) => db,
            None => self
                .database
                .connect()
                .await
                .map_err(|_| Failure::Unavailable)?,
        };
        let result = route.run(&mut db, user, body).await;
        if !matches!(result, Err(Failure::Internal | Failure::Unavailable)) {
            *slot = Some(db);
        }
        result
    }
}

impl Route {
    async fn run(self, db: &mut History, user: Account<'_>, body: &[u8]) -> Reply {
        match self {
            Self::Upload => json(&Receipt {
                next: db.ingest(user, body).await?,
            }),
            Self::Edit => {
                db.edit(user, &from_slice::<Edit>(body)?).await?;
                Ok(b"{}".to_vec())
            }
            Self::Changes => {
                let cursor: Cursor = from_slice(body)?;
                json(&db.changes(user, cursor.after).await?)
            }
            Self::Map => json(&db.map(user, &from_slice::<Query>(body)?).await?),
            Self::Search => json(&db.query(user, &from_slice::<Query>(body)?).await?),
            Self::Backup => {
                let cursor: Cursor = from_slice(body)?;
                json(&db.backup(user, cursor.after, cursor.revision).await?)
            }
            Self::Progress => {
                let request: Progress<'_> = from_slice(body)?;
                json(&Receipt {
                    next: db.progress(user, request.stream).await?,
                })
            }
        }
    }
}

fn json(value: &impl Serialize) -> Reply {
    to_vec(value).map_err(|_| Failure::Internal)
}

impl Failure {
    fn response(self) -> (&'static str, Vec<u8>) {
        let status = match self {
            Self::BadRequest => "400 Bad Request",
            Self::Unauthorized => "401 Unauthorized",
            Self::NotFound => "404 Not Found",
            Self::Conflict(Some(next)) => {
                return ("409 Conflict", format!("{{\"next\":{next}}}").into_bytes());
            }
            Self::Conflict(None) => "409 Conflict",
            Self::Unavailable => "503 Service Unavailable",
            Self::Internal => "500 Internal Server Error",
        };
        (status, b"{}".to_vec())
    }
}

impl From<Denied> for Failure {
    fn from(error: Denied) -> Self {
        match error {
            Denied::Invalid => Self::Unauthorized,
            Denied::Unavailable => Self::Unavailable,
        }
    }
}

impl From<io::Error> for Failure {
    fn from(_: io::Error) -> Self {
        Self::BadRequest
    }
}

impl From<serde_json::Error> for Failure {
    fn from(_: serde_json::Error) -> Self {
        Self::BadRequest
    }
}

impl From<StoreError> for Failure {
    fn from(error: StoreError) -> Self {
        match error {
            StoreError::Gap(next) | StoreError::Conflict(next) => Self::Conflict(Some(next)),
            StoreError::Stale => Self::Conflict(None),
            StoreError::Database(_) => Self::Unavailable,
            StoreError::Row(_) => Self::Internal,
            _ => Self::BadRequest,
        }
    }
}
