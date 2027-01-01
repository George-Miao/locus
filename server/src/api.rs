use std::rc::Rc;
use std::time::Duration;

use axum::Router;
use axum::body::{HttpBody, to_bytes};
use axum::extract::{Request, State};
use axum::http::{HeaderMap, HeaderValue, Method, StatusCode, Version, header};
use axum::response::{IntoResponse, Response};
use axum::routing::{get, post};
use compio::time::{Elapsed, timeout};
use compio_postgres::TcpTransport;
use futures_util::future::select_all;
use futures_util::lock::Mutex;
use locus_core::history::{Edit, Query};
use locus_server::{Account, Error as StoreError, Store};
use send_wrapper::SendWrapper;
use serde::{Deserialize, Serialize};
use serde_json::{from_slice, to_vec};
use snafu::{OptionExt, ResultExt, Snafu, ensure};

use crate::config::{self, Database};
use crate::oidc::{Denied, Oidc};

const MAX_BODY: usize = 8 * 1024 * 1024;
const WORKERS: usize = 4;

type History = Store<TcpTransport>;
type Reply = Result<Vec<u8>, Failure>;

// Cyper Axum polls and drops all services on the owning Compio thread.
type Shared = SendWrapper<Rc<Api>>;

pub(super) struct Api {
    oidc: Oidc,
    database: Database,
    workers: [Mutex<Option<History>>; WORKERS],
}

#[derive(Clone, Copy)]
enum Endpoint {
    Config,
    Me,
    History(Route),
    Unknown,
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

#[derive(Debug, Snafu)]
enum Failure {
    BadRequest,
    Unauthorized,
    NotFound,

    #[snafu(transparent)]
    Access {
        source: Denied,
    },

    #[snafu(transparent)]
    Timeout {
        source: Elapsed,
    },

    #[snafu(transparent)]
    Body {
        source: axum::Error,
    },

    #[snafu(transparent)]
    Connect {
        source: config::Error,
    },

    #[snafu(transparent)]
    Store {
        source: StoreError,
    },

    #[snafu(context(false), display("invalid JSON request"))]
    Request {
        source: serde_json::Error,
    },

    #[snafu(display("could not serialize the response"))]
    Response {
        source: serde_json::Error,
    },
}

impl Api {
    pub async fn open(oidc: Oidc, database: Database) -> Result<Self, config::Error> {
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

    pub fn router(self) -> Router {
        let handle = |endpoint| {
            move |State(api): State<Shared>, request: Request| {
                SendWrapper::new(async move {
                    let result = timeout(Duration::from_secs(180), api.request(endpoint, request))
                        .await
                        .unwrap_or_else(|err| Err(err.into()));
                    response(result)
                })
            }
        };
        let command = |route| post(handle(Endpoint::History(route)));
        Router::new()
            .route("/config", get(handle(Endpoint::Config)))
            .route("/me", get(handle(Endpoint::Me)))
            .route("/upload", command(Route::Upload))
            .route("/edit", command(Route::Edit))
            .route("/changes", command(Route::Changes))
            .route("/map", command(Route::Map))
            .route("/search", command(Route::Search))
            .route("/backup", command(Route::Backup))
            .route("/progress", command(Route::Progress))
            .fallback(handle(Endpoint::Unknown))
            .method_not_allowed_fallback(handle(Endpoint::Unknown))
            .with_state(SendWrapper::new(Rc::new(self)))
    }

    async fn request(&self, mut endpoint: Endpoint, request: Request) -> Reply {
        let (parts, body) = request.into_parts();
        let headers = &parts.headers;
        if parts.version == Version::HTTP_11 {
            ensure!(
                single(headers, header::HOST)?.is_some_and(|v| !v.is_empty()),
                BadRequestSnafu
            );
        }
        let size = body.size_hint();
        ensure!(size.lower() <= MAX_BODY as u64, BadRequestSnafu);
        if parts.method == Method::GET {
            ensure!(size.exact() == Some(0), BadRequestSnafu);
        }
        if parts.method == Method::HEAD || parts.uri.query().is_some() {
            endpoint = Endpoint::Unknown;
        }
        if matches!(endpoint, Endpoint::Config) {
            return json(&self.oidc.provider);
        }
        let (_, token) = single(headers, header::AUTHORIZATION)?
            .and_then(|s| s.split_once(' '))
            .filter(|(scheme, _)| scheme.eq_ignore_ascii_case("Bearer"))
            .context(UnauthorizedSnafu)?;
        let subject = self.oidc.subject(token.trim_start_matches(' ')).await?;
        let issuer = &self.oidc.provider.issuer;
        let subject = subject.as_str();
        let route = match endpoint {
            Endpoint::Me => return json(&Identity { issuer, subject }),
            Endpoint::History(route) => route,
            _ => return NotFoundSnafu.fail(),
        };
        if let Some(expect) = single(headers, header::EXPECT)? {
            ensure!(expect.eq_ignore_ascii_case("100-continue"), BadRequestSnafu);
        }
        let body = timeout(Duration::from_secs(60), to_bytes(body, MAX_BODY)).await??;
        self.execute(route, Account { issuer, subject }, &body)
            .await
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
            None => self.database.connect().await?,
        };
        let result = route.run(&mut db, user, body).await;
        if !matches!(
            result,
            Err(Failure::Response { .. }
                | Failure::Store {
                    source: StoreError::Database { .. } | StoreError::Row { .. },
                })
        ) {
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

fn single(headers: &HeaderMap, name: header::HeaderName) -> Result<Option<&str>, Failure> {
    let mut values = headers.get_all(name).iter();
    let value = values.next();
    ensure!(values.next().is_none(), BadRequestSnafu);
    value
        .map(|v| v.to_str().ok().context(BadRequestSnafu))
        .transpose()
}

fn response(result: Reply) -> Response {
    let (status, bytes) = match result {
        Ok(bytes) => (StatusCode::OK, bytes),
        Err(err) => err.response(),
    };
    let mut response = (status, bytes).into_response();
    let headers = response.headers_mut();
    headers.insert(header::CACHE_CONTROL, HeaderValue::from_static("no-store"));
    headers.insert(
        header::CONTENT_TYPE,
        HeaderValue::from_static("application/json"),
    );
    headers.insert(header::CONNECTION, HeaderValue::from_static("close"));
    if status == StatusCode::UNAUTHORIZED {
        headers.insert(header::WWW_AUTHENTICATE, HeaderValue::from_static("Bearer"));
    }
    response
}

fn json(value: &impl Serialize) -> Reply {
    to_vec(value).context(ResponseSnafu)
}

impl Failure {
    fn response(self) -> (StatusCode, Vec<u8>) {
        let status = match self {
            Self::Unauthorized
            | Self::Access {
                source: Denied::Invalid,
            } => StatusCode::UNAUTHORIZED,
            Self::NotFound => StatusCode::NOT_FOUND,
            Self::Store {
                source: StoreError::Gap { next } | StoreError::Conflict { next },
            } => {
                return (
                    StatusCode::CONFLICT,
                    format!("{{\"next\":{next}}}").into_bytes(),
                );
            }
            Self::Store {
                source: StoreError::Stale,
            } => StatusCode::CONFLICT,
            Self::Access {
                source: Denied::Unavailable,
            }
            | Self::Connect { .. }
            | Self::Store {
                source: StoreError::Database { .. },
            } => StatusCode::SERVICE_UNAVAILABLE,
            Self::Response { .. }
            | Self::Store {
                source: StoreError::Row { .. },
            } => StatusCode::INTERNAL_SERVER_ERROR,
            Self::BadRequest
            | Self::Timeout { .. }
            | Self::Body { .. }
            | Self::Request { .. }
            | Self::Store { .. } => StatusCode::BAD_REQUEST,
        };
        (status, b"{}".to_vec())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn conflicts_only_return_a_cursor_for_upload_retries() {
        for error in [
            StoreError::Gap { next: 8 },
            StoreError::Conflict { next: 8 },
        ] {
            assert_eq!(
                Failure::from(error).response(),
                (StatusCode::CONFLICT, br#"{"next":8}"#.to_vec())
            );
        }
        assert_eq!(
            Failure::from(StoreError::Stale).response(),
            (StatusCode::CONFLICT, b"{}".to_vec())
        );
    }

    #[test]
    fn request_and_response_failures_keep_diagnostics_private() {
        let request = Failure::from(from_slice::<u32>(b"null").unwrap_err());
        let non_string_keys = std::collections::BTreeMap::from([((1, 2), true)]);
        let response = json(&non_string_keys).unwrap_err();
        assert_eq!(
            request.response(),
            (StatusCode::BAD_REQUEST, b"{}".to_vec())
        );
        assert_eq!(
            response.response(),
            (StatusCode::INTERNAL_SERVER_ERROR, b"{}".to_vec())
        );
    }
}
