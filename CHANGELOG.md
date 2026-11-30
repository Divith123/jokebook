# Changelog

All notable changes to Jokebook are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-11-30

### Added

- Versioned starter 1.0.0 with `web`, `desktop`, `mobile` and `full` presets.
- SvelteKit and Vite+ web foundation, Rust/Axum API, Cargo workspace, PostgreSQL Compose configuration and one root pnpm lockfile.
- Optional Tauri desktop client generated from the official Tauri template.
- Optional shared Swift 6.4.3 core with a SwiftUI iOS app and a Jetpack Compose Android app, linked through swift-java 0.7.0 JNI bindings and the Swift SDK for Android.
- `jokebook init` with interactive and unattended modes, dry runs, JSON output, exact destination handling, staging and cancellation.
- `jokebook stack list` and `jokebook stack show` with catalog hash verification and full capability lookup.
- `jokebook add runtime-validation` (alias `valibot`) with exact pinning, idempotency, verification and rollback.
- Project-local installation of `blame-the-intern` and `modern-web-guidance` through the pinned Skills CLI 1.9.1.
- Provenance checks for both skills and the exact two-line generated `AGENTS.md`.
- Byte-for-byte `STACK.md` copies whose SHA-256 is recorded in each product.
- Local release verification with ESLint, tests, a packed-package smoke test and `prepublishOnly`.
- Node 26.13.1, npm 11.20.0 and pnpm 12.25.1 pins.

### Security

- Child processes run with closed stdin, a non-interactive environment and a cancellation signal.
- Error output redacts likely tokens, credentials and authorization headers.
- Existing non-empty destinations are refused.
- A staged product is moved into place only after dependency installation, recipe checks and both skill verifications succeed.

[1.0.0]: https://github.com/Divith123/jokebook/releases/tag/v1.0.0
