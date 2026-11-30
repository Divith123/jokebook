# Product workspace

This workspace was created from a Jokebook starter. See the `jokebook` field in [package.json](package.json) for the selected preset, catalog revision and SHA-256 of [STACK.md](STACK.md). `STACK.md` is the exact catalog shipped with this product; do not fetch or replace it by hand. The two installed agent skills and their source commits are recorded in `skills-lock.json`.

## Prerequisites

- Node.js **26.13.1 LTS** and pnpm **12.25.1** on PATH.
- Rust and Cargo **1.100.1**. With rustup, install that release and set a directory override.
- Docker with Compose for the optional local PostgreSQL container, or a reachable PostgreSQL **18.7** instance.

The Vite+ environment manager chooses a Node.js runtime and supports selecting a pinned pnpm version. The default workspace follows that documented combination and uses its one root pnpm lockfile. Deno has npm compatibility and its own dependency management. Jokebook has qualified the Node and pnpm path. Deno has no verified starter profile. [Vite+ environment guide](https://viteplus.dev/guide/env)

## Develop

```sh
pnpm install --frozen-lockfile
pnpm api        # Rust HTTP API at 127.0.0.1:3000
pnpm dev        # in a second terminal, SvelteKit with an /api dev proxy
pnpm check
cargo check --locked --workspace
cargo test --locked --workspace
```

The browser starter's **Check API** button calls `GET /api/health`. The independent `GET /api/ready` returns 204 after a successful PostgreSQL query and 503 when the database is unavailable or unset. To use the local container, export a development-only `POSTGRES_PASSWORD`, run `pnpm db:start`, and give the API shell a correctly URL-encoded `DATABASE_URL` for user `product`, database `product`, and host `127.0.0.1:5432`. Run `pnpm db:stop` to stop the container. Its named volume keeps the data.

## Production web

Run `pnpm build` to produce `apps/web/build`. The default deployment serves prerendered HTML and client assets from that directory and routes `/api/*` to Rust on the same origin. To run both through Axum from the repo root:

```sh
pnpm build
WEB_DIST="$PWD/apps/web/build" cargo run --release --locked -p product-api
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

The `runtime-validation` recipe installs the package pinned by that catalog capability in its declared workspace. Read the individual capability in [STACK.md](STACK.md) for setup beyond dependency installation.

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

Apply writes the changed files atomically, restores the product if a write fails, and creates a report under `.jokebook/`. Review the report and `git diff`, run `pnpm install` if dependencies changed, then run the product checks. The catalog stays pinned until you upgrade; never replace `STACK.md` by hand.
