//! One HTTP/1 exchange per connection. Share framing with OIDC discovery so
//! both directions have size limits and reject ambiguous message boundaries.

use std::io::ErrorKind::InvalidData;
use std::io::{self};

use compio::buf::{BufResult, IntoInner, IoBuf};
use compio::io::{AsyncRead, AsyncReadExt, AsyncWrite, AsyncWriteExt};
use httparse::{Header, Status};

const MAX_HEAD: usize = 32 * 1024;
const MAX_CHUNK_OVERHEAD: usize = 128 * 1024;

pub(super) fn header<'a>(headers: &[Header<'a>], name: &str) -> io::Result<Option<&'a str>> {
    let mut matching = headers.iter().filter(|h| h.name.eq_ignore_ascii_case(name));
    let Some(first) = matching.next() else {
        return Ok(None);
    };
    if matching.next().is_some() {
        return Err(InvalidData.into());
    }
    Ok(Some(str::from_utf8(first.value).map_err(|_| InvalidData)?))
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(super) enum Framing {
    Length(usize),
    Chunked,
    UntilClose,
}

impl Framing {
    pub(super) fn parse(headers: &[Header<'_>], default: Self, limit: usize) -> io::Result<Self> {
        let length = header(headers, "Content-Length")?;
        let coding = header(headers, "Transfer-Encoding")?;
        match (length, coding) {
            (None, None) => Ok(default),
            (None, Some(s)) if s.eq_ignore_ascii_case("chunked") => Ok(Self::Chunked),
            (Some(s), None) if s.as_bytes().iter().all(u8::is_ascii_digit) => {
                let n = s.parse().map_err(|_| InvalidData)?;
                if n > limit {
                    return Err(InvalidData.into());
                }
                Ok(Self::Length(n))
            }
            _ => Err(InvalidData.into()),
        }
    }
}

pub(super) struct Message {
    bytes: Vec<u8>,
    start: usize,
}

impl Message {
    pub(super) async fn read(stream: &mut impl AsyncRead) -> io::Result<Self> {
        let mut bytes = Vec::with_capacity(MAX_HEAD);
        loop {
            let from = bytes.len().saturating_sub(3);
            bytes = append(stream, bytes).await?;
            if let Some(n) = bytes[from..].windows(4).position(|w| w == b"\r\n\r\n") {
                let start = from + n + 4;
                return Ok(Self { bytes, start });
            }
            if bytes.len() >= MAX_HEAD {
                return Err(InvalidData.into());
            }
        }
    }

    pub(super) fn head(&self) -> &[u8] {
        &self.bytes[..self.start]
    }

    pub(super) async fn body(
        &mut self,
        stream: &mut impl AsyncRead,
        framing: Framing,
        limit: usize,
    ) -> io::Result<&[u8]> {
        let mut bytes = std::mem::take(&mut self.bytes);
        let end = match framing {
            Framing::Length(n) => {
                let end = self.start + n;
                if bytes.len() < end {
                    let from = bytes.len();
                    bytes.reserve_exact(end - from);
                    let BufResult(result, data) = stream.read_exact(bytes.slice(from..end)).await;
                    result?;
                    bytes = data.into_inner();
                }
                end
            }
            Framing::Chunked => {
                let mut pos = self.start;
                let mut dst = self.start;
                loop {
                    let (offset, size) = loop {
                        match httparse::parse_chunk_size(&bytes[pos..]).map_err(|_| InvalidData)? {
                            Status::Complete(line) => break line,
                            Status::Partial if bytes.len() - pos < 4096 => {
                                bytes = append(stream, bytes).await?;
                            }
                            Status::Partial => return Err(InvalidData.into()),
                        }
                    };
                    pos += offset;
                    let size = usize::try_from(size).map_err(|_| InvalidData)?;
                    if pos - dst > MAX_CHUNK_OVERHEAD || size > limit - (dst - self.start) {
                        return Err(InvalidData.into());
                    }
                    let end = pos + size;
                    while bytes.len() < end + 2 {
                        bytes = append(stream, bytes).await?;
                    }
                    if &bytes[end..end + 2] != b"\r\n" {
                        return Err(InvalidData.into());
                    }
                    if size == 0 {
                        // Trailers are not part of either protocol.
                        break dst;
                    }
                    bytes.copy_within(pos..end, dst);
                    pos = end + 2;
                    dst += size;
                }
            }
            Framing::UntilClose => loop {
                if bytes.len() - self.start > limit {
                    return Err(InvalidData.into());
                }
                bytes.reserve(1);
                let BufResult(result, data) = stream.append(bytes).await;
                bytes = data;
                if result? == 0 {
                    break bytes.len();
                }
            },
        };
        if end > bytes.len() || end - self.start > limit {
            return Err(InvalidData.into());
        }
        self.bytes = bytes;
        Ok(&self.bytes[self.start..end])
    }
}

async fn append(stream: &mut impl AsyncRead, mut bytes: Vec<u8>) -> io::Result<Vec<u8>> {
    if bytes.len() == bytes.capacity() {
        bytes.reserve(1);
    }
    let BufResult(result, bytes) = stream.append(bytes).await;
    if result? == 0 {
        return Err(io::ErrorKind::UnexpectedEof.into());
    }
    Ok(bytes)
}

pub(super) async fn write(stream: &mut impl AsyncWrite, bytes: Vec<u8>) -> io::Result<()> {
    stream.write_all(bytes).await.0?;
    stream.flush().await
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn conflicting_message_boundaries_are_rejected() {
        let length = Header {
            name: "Content-Length",
            value: b"8",
        };
        let chunked = Header {
            name: "Transfer-Encoding",
            value: b"chunked",
        };
        for headers in [[length, length], [length, chunked], [chunked, chunked]] {
            assert!(Framing::parse(&headers, Framing::Length(0), 32).is_err());
        }
        assert!(Framing::parse(&[length], Framing::Length(0), 7).is_err());
    }

    #[compio::test]
    async fn split_bodies_keep_bytes_already_read_with_headers() {
        for framing in [Framing::Length(5), Framing::UntilClose] {
            let mut prefix = b"HTTP/1.1 200 OK\r\n\r\nab".as_slice();
            let mut rest = b"cde".as_slice();
            let mut msg = Message::read(&mut prefix).await.unwrap();
            assert_eq!(msg.body(&mut rest, framing, 5).await.unwrap(), b"abcde");
        }
    }

    #[compio::test]
    async fn chunked_frames_preserve_binary_and_enforce_total_size() {
        let wire =
            b"POST /upload HTTP/1.1\r\nHost: host\r\n\r\n2\r\n\x00\xff\r\n1\r\nA\r\n0\r\n\r\n";
        let mut stream = wire.as_slice();
        let mut msg = Message::read(&mut stream).await.unwrap();
        assert_eq!(
            msg.body(&mut stream, Framing::Chunked, 3).await.unwrap(),
            b"\x00\xffA"
        );
        let mut stream = wire.as_slice();
        let mut msg = Message::read(&mut stream).await.unwrap();
        assert!(msg.body(&mut stream, Framing::Chunked, 2).await.is_err());
    }
}
