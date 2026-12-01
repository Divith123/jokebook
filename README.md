# Jokebook

[![npm](https://img.shields.io/npm/v/@divithselvam/jokebook.svg)](https://www.npmjs.com/package/@divithselvam/jokebook)
[![license](https://img.shields.io/npm/l/@divithselvam/jokebook.svg)](LICENSE)

Jokebook is a versioned project generator for production-minded web products. One command creates a pnpm workspace with a SvelteKit web app, a Rust/Axum API, PostgreSQL development configuration, and optional Tauri desktop and shared-Swift native mobile clients.

Every generated product carries a byte-for-byte copy of the architecture and package catalog it was built from, plus two project-local agent skills whose source commits are recorded in `skills-lock.json`. Generation is staged, checked, moved into place only after dependency installation and skill verification succeed, and initializes a Git repository with an initial commit. Existing products can merge a newer bundled starter with `jokebook upgrade` without discarding local edits.

## Requirements

- **Node.js 26.13.1** with its **npm 11.20.0** and `npx`.
- **pnpm 12.25.1** on `PATH`.
- **Git**.
- For native targets: Rust 1.100.1, Docker, Xcode 27.2, Swift 6.4.3, the Swift SDK for Android, Android NDK r30 and a JDK as described in the generated mobile `README.md`.

Jokebook rejects a different Node or pnpm release before writing a product. The CLI itself is published for Node 26.13.1.

## Install and run

Without a global install:

```sh
npm exec --yes --package=@divithselvam/jokebook -- jokebook init
npm exec --yes --package=@divithselvam/jokebook -- jokebook init my-product --preset web --no-interactive --json
```

Or install the executable globally:

```sh
npm install --global @divithselvam/jokebook
jokebook init
```

## Presets

| Preset | Surfaces |
| --- | --- |
| `web` (default) | SvelteKit, Vite+, Rust/Axum API and PostgreSQL development configuration |
| `desktop` | Web foundation plus a Tauri desktop client |
| `mobile` | Web foundation plus a shared Swift core, a SwiftUI iOS app and a Jetpack Compose Android app |
| `full` | Web foundation, Tauri desktop client, SwiftUI iOS app and Jetpack Compose Android app |

No GPUI preset is shipped. The catalog documents GPUI for products that need a native Rust renderer, but Jokebook has no verified upstream generation route for it.

## Commands

```text
jokebook init [product] [--preset web|desktop|mobile|full] [--dir <path>] [--with <recipe>]...
              [--interactive | --no-interactive] [--json] [--dry-run]
jokebook stack list [--json]
jokebook stack show <capability> [--json]
jokebook add <recipe> [--no-interactive] [--json] [--dry-run]
jokebook upgrade [--check | --apply] [--json]
jokebook --help
jokebook --version
```

### `init`

Flags take precedence. In an interactive terminal, Jokebook prompts only for missing values: product name, destination, preset and optional recipes. It shows the resolved plan before writing.

`--no-interactive`, `--json`, CI, a missing TTY or `TERM=dumb` select unattended mode. Unattended mode requires a product name and never reads stdin. Defaults are the `web` preset, no recipes and `./<product>`.

`--dir` sets the exact destination. Its parent must already exist; the destination itself must be absent or an empty real directory. `--dry-run` validates and prints the resolved plan without writing a project, changing manifests or installing skills.

The command exits `0` on success, `1` on failure and `130` on cancellation. `--json` prints exactly one parseable object to stdout in both cases, with the operation, stage, destination, starter revision, resolved settings, installed skills, actionable error details and a corrected usage line when relevant.

### `stack`

`stack list` and `stack show` are read-only. Inside a generated product they read that product's pinned `docs/STACK.md` and verify its SHA-256. Elsewhere they read the catalog bundled with the CLI.

Capability rows, sections, table headers, workspace ownership and automated recipes come from the catalog's machine-readable metadata. `stack show` accepts a capability slug from `stack list` or a unique backticked package name. It reports the recommendation, versions, owning workspace, source row and links, setup notes and recipe status.

### `add`

`add runtime-validation` (alias `valibot`) resolves the package and exact version declared by the catalog recipe, installs it in the recipe's workspace with the product's pnpm workspace, and verifies a real import. It can also be selected with `init --with runtime-validation`. Repeating the recipe verifies the existing installation and makes no change.

Automated recipes require the current starter revision. If the product is older, run `jokebook upgrade --apply` first. Catalog capabilities without an automated recipe return their documented setup guidance and leave the product untouched. Run `add` from the product directory or any of its subdirectories.

### `upgrade`

`upgrade --check` plans a three-way merge between the bundled old and new starters and reports added, updated, merged and removed files. It writes nothing. `upgrade --apply` writes the same plan only when there are no conflicts.

Jokebook keeps local edits. Text files use `git merge-file`; `package.json` and `tauri.conf.json` use a semantic three-way merge; new and removed files are compared against the bundled old starter. A conflict blocks the whole plan: `--apply` refuses to change any file and exits non-zero. Applied writes are atomic, and a failed write restores every touched file from its backup.

A completed upgrade writes a report under `.jokebook/`, updates the product marker and moves the pinned catalog, Rust workspace and local Compose file when upgrading from an older layout. Moved files keep local edits through the same three-way merge. A catalog-only release is handled without changing the starter revision. Review the report and `git diff`, run `pnpm install` if dependencies changed, then run the product checks.

## What a product contains

```text
my-product/
  apps/web/              SvelteKit web application
  apps/desktop/          Tauri desktop client (desktop and full)
  apps/mobile/           Shared Swift core, SwiftUI iOS app and Jetpack Compose Android app
                         (mobile and full; see apps/mobile/README.md)
  api/Cargo.toml         Rust workspace
  api/crates/core/       Shared Rust domain core
  api/crates/server/     Rust/Axum HTTP API
  packages/ui/           Shared Svelte components for web and desktop
  devops/local/backend/  Local Compose services (PostgreSQL)
  docs/STACK.md          Pinned architecture and package catalog
  scripts/dev.mjs        Combined web, desktop and mobile development commands
  AGENTS.md              Agent guidance for the catalog and update workflow
  skills-lock.json       Skills CLI provenance for both project skills
  pnpm-workspace.yaml    One pnpm workspace and root lockfile
  package.json           Product marker, preset, catalog revision and catalog hash
  .git/                  Repository initialized with an initial commit
```

Local containers live under `devops/local/<frontend|backend>`; hosted deployment definitions use the provider name, such as `devops/aws/backend` or `devops/cloudflare/frontend`.

The generated `README.md` covers development commands, the API and readiness endpoints, production static hosting, native prerequisites, catalog lookup and the upgrade workflow. `pnpm dev:web` starts the API and web app, `pnpm dev:desktop` adds the Tauri client, and `pnpm dev:mobile` binds the API to the local network and launches a native mobile app.

## How generation works

1. Resolve flags and prompts into one validated configuration.
2. Reject a non-empty destination before touching the filesystem.
3. Extract the versioned starter into a staging directory alongside the destination.
4. Write the product marker, copy the pinned catalog to `docs/STACK.md` and configure desktop identifiers when needed.
5. Run `pnpm install --frozen-lockfile` in the staged workspace.
6. Apply selected recipes and install both project-local agent skills.
7. Initialize a Git repository in the staging directory and create the initial commit.
8. Re-check the destination and rename the completed staging directory into place.

If any step fails, the staging directory is removed and an existing empty destination is left untouched. Child processes receive closed stdin, a non-interactive environment and a cancellation signal.

## Catalog and recipes

The canonical catalog lives at `catalogs/<revision>/STACK.md`. Catalog `1.2.0` is the current revision, with SHA-256 `7dbbc7f0a44a1d424646e9ce6c51598e69c4738d2772ed17db3844aa2d1282e5`. Catalog `1.1.0` remains bundled as a frozen upgrade base at SHA-256 `14f8bf06942076bf593e89e20f6413677fbf8f0cf4aee9151fbe87e604150e17`, and catalog `1.0.0` at `850953320cc8e9093b9c3286e4279596dbdd274319e2b60ab648977ae4e90307`.

The `1.1.0` catalog added a machine-readable `jokebook-catalog` block that declares section ownership, table headers and recipes. The `1.2.0` catalog updates the workspace metadata and repository tree for `api/`, `packages/ui`, `devops/` and `docs/STACK.md`. The frozen `1.0.0` catalog predates the metadata block, so the CLI keeps a clearly marked legacy section map for it only.

Every generated product gets a byte-for-byte copy of the catalog bundled with its starter at `docs/STACK.md`. The CLI refuses to continue if that file no longer matches the hash recorded in `package.json`; older products that still keep the catalog at the root remain readable. The published package contains only the current catalog at `dist/catalog/STACK.md`; bundled starter revisions live under `dist/starters/<revision>/<surface>.tgz`.

`runtime-validation` is the only automated recipe because it has a real, repeatable integration check. Other capabilities remain documented recommendations; they are not installed blindly. Recipe aliases, implementation, package, summary, workspace and capability target all come from the catalog metadata.

## Agent skills

Every real `init` installs these two skills with the pinned Skills CLI 1.9.1, from the staged product root:

- `Divith123/skills` → `blame-the-intern`
- `googlechrome/modern-web-guidance` → `modern-web-guidance`

Both use the project-local `universal` target and copy mode. Jokebook verifies each `SKILL.md` identity and the source repository and commit recorded by the Skills CLI. The starter's `AGENTS.md` then tells agents to load both skills, read `docs/STACK.md` before scaffolding or changing dependencies, and use `jokebook upgrade --check` before `--apply`.

No agent command or global skill installation is required after generation.

## Runtime decisions

The default and only qualified runtime path is Node 26.13.1 with pnpm 12.25.1. Vite+'s environment management selects Node and supports a pinned pnpm version; the starter uses one root pnpm workspace and lockfile.

Deno is not a supported product profile. It has npm compatibility and its own dependency management, but Jokebook has no verified Deno starter that passes official scaffolding, workspace resolution, Vite+ builds, both Skills CLI installs, Tauri tooling and packed-CLI checks. Shipping a Deno label without those checks would be misleading.

## Local verification

This repository intentionally does not depend on GitHub Actions. The release gate runs locally with the pinned toolchain:

```sh
npm ci
npm run verify
```

`npm run verify` runs ESLint, the test suite and a packed-package smoke test. The smoke test packs the npm tarball, inspects its contents, checks the bundled catalog and starter indexes, then runs `jokebook --version`, `stack list`, `stack show`, an `init --dry-run` and an `upgrade` refusal outside a product. It also covers catalog-only and starter upgrades, moved paths, conflict refusal, catalog parsing and archive contents. `npm run verify:package` runs only the package check.

Before a release, inspect the package and run a publish dry run:

```sh
npm pack
npm publish --access public --dry-run
```

`prepublishOnly` runs `npm run verify`, so a publish cannot bypass the local gate. `npm run build` compiles the CLI, copies the current catalog to `dist/catalog/` and creates a `web`, `desktop` and `mobile` archive for every bundled starter revision under `dist/starters/`. The `1.0.0` and `1.1.0` revisions stay available as upgrade bases.

## Starter provenance

Starter **1.2.0** moves the pinned catalog to `docs/STACK.md`, the Rust workspace to `api/` and the local Compose file to `devops/local/backend/`, adds a shared `packages/ui` Svelte package used by both web clients, generates the mobile overlay at `apps/mobile`, ignores Rust `target/` output and initializes a Git repository with an initial commit. It also adds `dev:web`, `dev:desktop` and `dev:mobile` product commands that combine the API with the selected surface. Starter **1.1.0** added the catalog and upgrade contract. Starter **1.0.0** remains frozen with the 30 November 2026 catalog at SHA-256 `850953320cc8e9093b9c3286e4279596dbdd274319e2b60ab648977ae4e90307`.

| Source | Generation |
| --- | --- |
| CLI | oclif 6.0.15 `generate` and `generate command` |
| Workspace and `AGENTS.md` | Vite+ 1.8.0 `vp create vite:monorepo --agent codex --package-manager pnpm --no-interactive` |
| Web | `sv@1.7.1 create`, minimal and demo templates with the static adapter. The demo supplies the generated route-options file. |
| PostgreSQL compose | Svelte CLI 1.7.1 official Drizzle add-on with PostgreSQL and Docker. The Compose service was integrated with SQLx. |
| Rust | Cargo 1.100.1 `init --lib`, `new --bin`, `add` and `generate-lockfile` |
| Desktop | `create-tauri-app@4.7.5` Svelte TypeScript template, built by Tauri CLI 2.13.0 |
| Mobile | Hand-written SwiftPM `MobileCore` and `MobileCoreAndroid` targets, SwiftUI app, Jetpack Compose app, swift-java 0.7.0 JNI bindings, Swift 6.4.3, Kotlin 2.4.21, Compose BOM 2026.09.00, Gradle 9.5.0 and NDK r30 |
| Skills | Vercel Skills CLI 1.9.1, run locally with `--agent universal --copy --yes` |

Refresh starter sources with the upstream generators, verify the resulting workspace locks and target builds, then publish a new starter revision and catalog metadata before packing. The Jokebook source repository uses npm to build and distribute the CLI; each generated product uses pnpm.

Release verification for 1.2.0 runs on macOS on Apple silicon. The CLI and starter use cross-platform Node APIs, but Linux and Windows native builds are not part of the 1.2.0 verification matrix. The generated README lists the host-specific prerequisites.

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request. Security reports belong in [SECURITY.md](SECURITY.md). Participation is covered by the [Code of Conduct](CODE_OF_CONDUCT.md).

## License

MIT. See [LICENSE](LICENSE).
