# Product workspace

This workspace was created from a Jokebook starter. See the `jokebook` field in [package.json](package.json) for the selected preset, catalog revision and SHA-256 of [docs/STACK.md](docs/STACK.md). `docs/STACK.md` is the exact catalog shipped with this product; do not fetch or replace it by hand. The two installed agent skills and their source commits are recorded in `skills-lock.json`.

Jokebook initialized a Git repository in this directory, created an initial commit, and ignored dependency, build and Rust `target/` output.

## Layout

```text
apps/web/             SvelteKit web application
apps/desktop/         Tauri desktop client (desktop and full presets)
apps/mobile/          Swift core, SwiftUI iOS app and Jetpack Compose Android app
api/Cargo.toml        Rust workspace
api/crates/core/      Shared Rust domain core
api/crates/server/    Axum HTTP API
packages/ui/          Shared Svelte components and design primitives
devops/local/backend/ Local Compose services (PostgreSQL)
docs/STACK.md         Pinned architecture and package catalog
```

Put local containers under `devops/local/<frontend|backend>` and hosted deployment definitions under the provider, such as `devops/aws/backend` or `devops/aws/frontend`.

## Prerequisites

- Node.js **26.13.1 LTS** and pnpm **12.25.1** on PATH.
- Rust and Cargo **1.100.1**. With rustup, install that release and set a directory override.
- Docker with Compose for the optional local PostgreSQL container, or a reachable PostgreSQL **18.7** instance.

The Vite+ environment manager chooses a Node.js runtime and supports selecting a pinned pnpm version. The default workspace follows that documented combination and uses its one root pnpm lockfile. Deno has npm compatibility and its own dependency management. Jokebook has qualified the Node and pnpm path. Deno has no verified starter profile. [Vite+ environment guide](https://viteplus.dev/guide/env)

## Develop

```sh
pnpm install --frozen-lockfile
pnpm dev:web       # Rust API at 127.0.0.1:3000, SvelteKit at 127.0.0.1:5173
pnpm dev:desktop   # API, web and the Tauri client (desktop and full presets)
pnpm dev:mobile    # API on the local network plus a native mobile app (mobile and full presets)
pnpm check
cargo check --manifest-path api/Cargo.toml --locked --workspace
cargo test --manifest-path api/Cargo.toml --locked --workspace
```

The individual processes remain available as `pnpm api` and `pnpm dev`. `dev:mobile` binds the API to `0.0.0.0:3000` and prints the LAN address. It runs an iOS simulator on macOS and a connected Android device or emulator elsewhere; set `MOBILE_PLATFORM=android` or `MOBILE_PLATFORM=ios` to choose, and `IOS_SIMULATOR` to select an installed simulator by name or UDID. Debug mobile builds allow local HTTP, and iOS asks for local-network access on first use. For a physical iPhone or iPad, keep the API running, open `apps/mobile/ios/JokebookMobile.xcodeproj` in Xcode, select the device and your signing team, and run the app.

The browser starter's **Check API** button calls `GET /api/health`. The independent `GET /api/ready` returns 204 after a successful PostgreSQL query and 503 when the database is unavailable or unset. To use the local container, export a development-only `POSTGRES_PASSWORD`, run `pnpm db:start` (it reads `devops/local/backend/compose.yaml`), and give the API shell a correctly URL-encoded `DATABASE_URL` for user `product`, database `product`, and host `127.0.0.1:5432`. Run `pnpm db:stop` to stop the container. Its named volume keeps the data.

## Production web

Run `pnpm build` to produce `apps/web/build`. The default deployment serves prerendered HTML and client assets from that directory and routes `/api/*` to Rust on the same origin. To run both through Axum from the repo root:

```sh
pnpm build
WEB_DIST="$PWD/apps/web/build" cargo run --release --manifest-path api/Cargo.toml --locked -p product-api
```

Set `API_ADDR` and `DATABASE_URL` for the deployment environment. A reverse proxy can serve the static directory directly if it routes `/api/*` separately. Keep credentials in the API environment.

## Native targets

- **Desktop** lives in `apps/desktop` when selected. On macOS with Xcode command-line tools, run `pnpm --filter desktop tauri dev` or `pnpm --filter desktop tauri build --bundles app`. Update the generated `com.example.*` bundle ID before signing and distribution. See [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/) for other platforms.
- **Mobile** lives in `apps/mobile` when selected. It contains a shared Swift 6.4.3 core, a SwiftUI iOS app and a Jetpack Compose Android app. The Android NDK r30, Gradle 9.5.0, Swift SDK for Android 6.4.3 and Maven Local `SwiftKitCore` setup are in [apps/mobile/README.md](apps/mobile/README.md). Run `swiftly run +6.4.3 swift test` in `core`, `./gradlew :app:assembleDebug :features:greeting:testDebugUnitTest` in `android`, and regenerate `ios/JokebookMobile.xcodeproj` with XcodeGen 2.49.0. Replace `dev.jokebook.mobile` before shipping.

## Find a package or platform API

```sh
npm exec --yes --package=@divithselvam/jokebook -- jokebook stack list
npm exec --yes --package=@divithselvam/jokebook -- jokebook stack show runtime-validation --json
npm exec --yes --package=@divithselvam/jokebook -- jokebook add runtime-validation --dry-run
```

The `runtime-validation` recipe installs the package pinned by that catalog capability in its declared workspace. Read the individual capability in [docs/STACK.md](docs/STACK.md) for setup beyond dependency installation.

## Upgrade

Inspect a newer bundled starter without writing anything:

```sh
npm exec --yes --package=@divithselvam/jokebook -- jokebook upgrade --check
```

Jokebook keeps your edits and updates untouched starter files with a three-way merge. The check writes nothing. A plan with conflicts is blocked, and `--apply` refuses to change any file until those conflicts are resolved.

After a clean check, apply the plan:

```sh
npm exec --yes --package=@divithselvam/jokebook -- jokebook upgrade --apply
```

Apply writes the changed files atomically, restores the product if a write fails, and creates a report under `.jokebook/`. Review the report and `git diff`, run `pnpm install` if dependencies changed, then run the product checks. The catalog stays pinned until you upgrade; never replace `docs/STACK.md` by hand.
