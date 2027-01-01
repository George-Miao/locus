# Locus

- Android must record and display history offline without an account. The self-hosted server is optional.
- Use Jetpack Compose Material 3 with `LocusTheme` for Android UI. Keep map SDKs and drawing gestures inside `AndroidView`. Only Google Road and Terrain need `MAPS_API_KEY`.
- Keep the shared logo in `asset/logo.svg`. Android uses the `letters` and `pin` paths.
- Keep protocol, compression, visit counts and edit semantics in `core/`. `gradle -p client/android :app:assembleDebug` builds the app and local UniFFI bindings together.
- A reversible eraser affects density only. Permanent deletion applies to raw history, future uploads and backup merges. Never add device counts to an account snapshot.
- Preserve released history and sync compatibility. Match `versionName` to the Cargo workspace version, increment `versionCode`, then tag the verified `main` commit `vX.Y.Z`. Tags publish Android artifacts to GitHub Releases and the server to GHCR. Only the highest stable version gets `latest`. Restrict the `MAPS_API_KEY` Actions secret to Maps SDK for Android, `dev.miao.locus` and the release certificate.
- Identify samples by account, stream and sequence, not timestamps. Offline retries must never restore deleted history.
- Use `foo/mod.rs` for Rust directory modules and `foo.rs` for leaf modules.
- Use SNAFU for Rust errors, Cyper for HTTP clients and Cyper Axum for the server. Keep HTTP responses and UniFFI exception variants stable.
- Use Compio with `io_uring` only on Linux. Keep polling disabled, including through transitive features.
- Keep one default `numtide/devshell` in `flake.nix`. Run `locus-emulator` as an omp background service. It uses the host GPU, sets Android to bright mode and launches Locus. Use `locus-run` to redeploy and `locus-log` for logs. Set `ANDROID_SERIAL` for multiple devices.
- For database changes run `cargo test -p locus-server --test history` in that shell. It starts a temporary PostGIS cluster.
- For Locus Go hardware, enter the root shell, then `cd locus-go`. Follow `locus-go/AGENTS.md`. Both CAD servers resolve paths relative to `locus-go/`.

Update this file when project constraints or workflows change. Replace stale guidance rather than appending a change log.
