# Jokebook

[![npm](https://img.shields.io/npm/v/@divithselvam/jokebook.svg)](https://www.npmjs.com/package/@divithselvam/jokebook)
[![license](https://img.shields.io/npm/l/@divithselvam/jokebook.svg)](LICENSE)

Jokebook is a versioned project generator for production-minded web products. One command creates a pnpm workspace with a SvelteKit web app, a Rust/Axum API, PostgreSQL development configuration, and optional Tauri desktop and shared-Swift native mobile clients.

Every generated product carries a byte-for-byte copy of the architecture and package catalog it was built from, plus two project-local agent skills whose source commits are recorded in `skills-lock.json`. Generation is staged, checked, and moved into place only after dependency installation and skill verification succeed.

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
jokebook --help
jokebook --version
```

### `init`

Flags take precedence. In an interactive terminal, Jokebook prompts only for missing values: product name, destination, preset and optional recipes. It shows the resolved plan before writing.

`--no-interactive`, `--json`, CI, a missing TTY or `TERM=dumb` select unattended mode. Unattended mode requires a product name and never reads stdin. Defaults are the `web` preset, no recipes and `./<product>`.

`--dir` sets the exact destination. Its parent must already exist; the destination itself must be absent or an empty real directory. `--dry-run` validates and prints the resolved plan without writing a project, changing manifests or installing skills.

The command exits `0` on success, `1` on failure and `130` on cancellation. `--json` prints exactly one parseable object to stdout in both cases, with the operation, stage, destination, starter revision, resolved settings, installed skills, actionable error details and a corrected usage line when relevant.

### `stack`

`stack list` and `stack show` are read-only. Inside a generated product they read that product's pinned `STACK.md` and verify its SHA-256. Elsewhere they read the catalog bundled with the CLI.

`stack show` accepts a capability slug from `stack list` or a unique backticked package name. It reports the recommendation, version evidence, owning workspace, source rows and links, supported setup notes and verification status.

### `add`

`add runtime-validation` (alias `valibot`) resolves the catalog's exact Valibot 1.5.0 pin in `apps/web`, installs it with the product's pnpm workspace, and verifies a real import. It can also be selected with `init --with runtime-validation`. Repeating the recipe verifies the existing installation and makes no change.

Catalog capabilities without an automated recipe return their documented setup guidance and leave the product untouched. Run `add` from the product directory or any of its subdirectories.

## What a product contains

```text
my-product/
  apps/web/              SvelteKit web application
  apps/desktop/          Tauri desktop client (desktop and full)
  apps/mobile/           Shared Swift core, SwiftUI iOS app and Jetpack Compose Android app
                         (mobile and full; see apps/mobile/README.md)
  services/api/          Rust/Axum HTTP API
  packages/              Shared workspace packages
  STACK.md               Pinned architecture and package catalog
  AGENTS.md              Two-line project instruction for coding agents
  skills-lock.json       Skills CLI provenance for both project skills
  pnpm-workspace.yaml    One pnpm workspace and root lockfile
  Cargo.toml             Rust workspace
  package.json           Product marker, preset and catalog hash
```

The generated `README.md` covers development commands, the API and readiness endpoints, production static hosting, native prerequisites and catalog lookup commands.

## How generation works

1. Resolve flags and prompts into one validated configuration.
2. Reject a non-empty destination before touching the filesystem.
3. Extract the versioned starter into a staging directory alongside the destination.
4. Write the product marker, copy the pinned catalog and configure desktop identifiers when needed.
5. Run `pnpm install --frozen-lockfile` in the staged workspace.
6. Apply selected recipes and install both project-local agent skills.
7. Re-check the destination and rename the completed staging directory into place.

If any step fails, the staging directory is removed and an existing empty destination is left untouched. Child processes receive closed stdin, a non-interactive environment and a cancellation signal.

## Catalog and recipes

`docs/STACK.md` is the canonical package and platform decision record. Starter 1.0.0 preserves the 30 November 2026 catalog at SHA-256 `850953320cc8e9093b9c3286e4279596dbdd274319e2b60ab648977ae4e90307`.

Every generated product gets a byte-for-byte copy of that revision. The CLI refuses to continue if a product's `STACK.md` no longer matches the hash recorded in its `package.json`. Catalog rows are parsed into capability slugs, versions, workspace ownership, setup notes and source links by `jokebook stack list` and `jokebook stack show`.

`runtime-validation` is the only automated recipe in 1.0.0 because it has a real, repeatable integration test. Other capabilities remain documented recommendations; they are not installed blindly.

## Agent skills

Every real `init` installs these two skills with the pinned Skills CLI 1.9.1, from the staged product root:

- `Divith123/skills` → `blame-the-intern`
- `googlechrome/modern-web-guidance` → `modern-web-guidance`

Both use the project-local `universal` target and copy mode. Jokebook verifies each `SKILL.md` identity and the source repository and commit recorded by the Skills CLI. It then writes the starter's exact two-line `AGENTS.md`:

```text
Use `blame-the-intern` from `.agents/skills/blame-the-intern/SKILL.md` and read `STACK.md` before scaffolding or changing dependencies.
Use `modern-web-guidance` from `.agents/skills/modern-web-guidance/SKILL.md` for browser UI, accessibility, and web performance.
```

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

`npm run verify` runs ESLint, the test suite and a packed-package smoke test. The smoke test builds the tarball, installs it into a clean temporary directory, runs `jokebook --version`, reads the full catalog and resolves a dry-run plan. `npm run verify:package` runs only that package check.

Before a release, inspect the package and run a publish dry run:

```sh
npm pack
npm publish --access public --dry-run
```

`prepublishOnly` runs `npm run verify`, so a publish cannot bypass the local gate. `npm run build` produces the compiled CLI and the three starter archives in `dist/`.

## Starter provenance

Starter **1.0.0** preserves the 30 November 2026 catalog at SHA-256 `850953320cc8e9093b9c3286e4279596dbdd274319e2b60ab648977ae4e90307`.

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

Refresh starter sources with the upstream generators, verify the resulting workspace locks and target builds, then update the starter revision and catalog digest before packing. The Jokebook source repository uses npm to build and distribute the CLI; each generated product uses pnpm.

Release verification for 1.0.0 runs on macOS on Apple silicon. The CLI and starter use cross-platform Node APIs, but Linux and Windows native builds are not part of the 1.0.0 verification matrix. The generated README lists the host-specific prerequisites.

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request. Security reports belong in [SECURITY.md](SECURITY.md). Participation is covered by the [Code of Conduct](CODE_OF_CONDUCT.md).

## License

MIT. See [LICENSE](LICENSE).
