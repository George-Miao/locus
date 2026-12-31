# syntax=docker/dockerfile:1
FROM postgres:19-trixie AS build
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential pkg-config postgresql-server-dev-19 libgeos-dev libgmp-dev \
    libjson-c-dev libproj-dev libxml2-dev perl
WORKDIR /build
ADD --checksum=sha256:2ea6a877939b9c9dcaad640d588f47e3e691b65df2159bfea55d5c910a213aad \
    https://download.osgeo.org/postgis/source/postgis-3.7.1.tar.gz postgis.tar.gz
RUN tar -xzf postgis.tar.gz --strip-components=1 && \
    ./configure --with-pgconfig=/usr/lib/postgresql/19/bin/pg_config \
      --without-raster --without-topology --without-protobuf && \
    make -j"$(nproc)" && make install DESTDIR=/stage

FROM postgres:19-trixie
RUN apt-get update && apt-get install -y --no-install-recommends \
    libgeos-c1t64 libgmp10 libjson-c5 libproj25 libxml2 proj-data && \
    rm -rf /var/lib/apt/lists/*
COPY --from=build /stage/usr/ /usr/
COPY <<'SQL' /docker-entrypoint-initdb.d/10-locus.sql
CREATE EXTENSION postgis;
\getenv password LOCUS_DB_PASSWORD
CREATE ROLE locus LOGIN PASSWORD :'password';
GRANT USAGE, CREATE ON SCHEMA public TO locus;
SQL
