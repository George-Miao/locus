# syntax=docker/dockerfile:1
FROM rust:1-trixie AS build
WORKDIR /src
COPY Cargo.toml Cargo.lock ./
COPY core/Cargo.toml core/
COPY core/src core/src
COPY server/Cargo.toml server/
COPY server/src server/src
COPY client/android/bindings/Cargo.toml client/android/bindings/
COPY client/android/bindings/src client/android/bindings/src
RUN --mount=type=cache,target=/usr/local/cargo/registry \
    cargo build --locked --release -p locus-server --bin locus-server

FROM debian:trixie-slim
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates && \
    rm -rf /var/lib/apt/lists/*
COPY --from=build /src/target/release/locus-server /usr/local/bin/locus-server
USER 65532:65532
EXPOSE 8443
ENTRYPOINT ["/usr/local/bin/locus-server"]
