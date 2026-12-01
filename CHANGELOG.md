# Changelog

All notable changes to Jokebook are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.2.0] - 2026-12-01

### Added

- `packages/ui`, a real shared Svelte component package used by both the web and desktop clients.
- Generated `dev:web`, `dev:desktop` and `dev:mobile` commands. `dev:web` runs the API with the web app, `dev:desktop` adds the Tauri client, and `dev:mobile` binds the API to the local network and launches a native mobile app.
- Generated Git repositories. `jokebook init` runs `git init` in the completed staging directory, stages the product and creates an initial commit authored by Jokebook.
- `/target` and `/api/target` ignore rules in the generated `.gitignore`.

### Changed

- The pinned catalog now lives at `docs/STACK.md`; generated agent guidance, README files, catalog lookup and upgrades use that path.
- The Rust workspace moved to `api/Cargo.toml`, with the domain core at `api/crates/core` and the Axum API at `api/crates/server`. The Tauri host joins the workspace from `apps/desktop/src-tauri`.
- Local Compose services moved to `devops/local/backend/compose.yaml`; the `db:start` and `db:stop` scripts reference that path. Generated READMEs document `devops/<platform>/<frontend|backend>` for hosted environments.
- Starter and catalog revisions are 1.2.0. Catalog 1.2.0 updates the workspace metadata and repository tree.
- `jokebook upgrade` moves the catalog, Rust workspace and local Compose file from 1.0.0 and 1.1.0 layouts while preserving local edits through three-way merges.
- The mobile overlay is generated at `apps/mobile` for the `mobile` and `full` presets.
- Documentation, archive tests and upgrade tests cover the new layout and development commands.

## [1.1.0] - 2026-12-01

### Added

- `jokebook upgrade` with `--check` and `--apply`: three-way merge against the bundled old and new starters, structural merges for `package.json` and `tauri.conf.json`, automatic text merges with `git merge-file`, and conflict refusal.
- Atomic upgrade writes with per-file backups, rollback after a failed write, path validation, and a report under `.jokebook/`.
- Catalog-only updates when the catalog changes without a starter revision bump.
- Machine-readable `jokebook-catalog` metadata in catalog 1.1.0, declaring section ownership, table headers and automated recipes.
- A bundled starter index at `dist/starters/index.json` and per-revision archive paths at `dist/starters/<revision>/<surface>.tgz`.
- Catalog-driven recipe resolution: ids, aliases, package, version, capability, summary and workspace come from the catalog instead of constants in commands.
- Packed-package verification of the tarball layout, catalog hash, starter index, version output, `stack list`, `stack show`, `init --dry-run` and outside-product `upgrade` refusal.
- Tests for catalog metadata, legacy catalog fallback, archive layout, clean upgrades, conflict refusal and catalog-only updates.

### Changed

- Package version and catalog/starter revisions are 1.1.0. Starter 1.1.0 reuses the verified 1.0.0 application sources; it updates agent guidance and generated READMEs and removes the placeholder catalog marker.
- The npm package ships only the current catalog at `dist/catalog/STACK.md`; every bundled starter revision remains available for upgrades.
- Generated `AGENTS.md` now explains the catalog contract, the upgrade check/apply workflow, conflict refusal and post-upgrade checks.
- Recipe and archive selection no longer hardcode versioned packument strings, archive filenames, catalog hashes, workspace paths or status text.
- `add` requires the current starter revision and tells older products to upgrade first.
- Documentation, `CONTRIBUTING.md` and release checks describe the new build layout and upgrade lifecycle.

### Fixed

- Skill installation no longer fails when Jokebook itself runs through `npm exec --package=@divithselvam/jokebook`: the nested `npx` call no longer inherits npm's outer package selection.
- Upgrade plans no longer report success while unresolved conflicts remain, and a failed apply no longer leaves a half-updated marker.
- Starter extraction creates its destination before reading archives.
- Previously stale release metadata in `package.json`, `bin/run.js` and the verify script is derived from the package manifest and generated indexes.

### Security

- Upgrade refuses absolute paths, paths that escape the product, and non-file replacement targets.
- Upgrade restores every touched file when an application step fails.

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

[1.2.0]: https://github.com/Divith123/jokebook/releases/tag/v1.2.0
[1.1.0]: https://github.com/Divith123/jokebook/releases/tag/v1.1.0
[1.0.0]: https://github.com/Divith123/jokebook/releases/tag/v1.0.0
