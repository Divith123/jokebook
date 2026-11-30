# Architecture

Jokebook has two deliverables:

1. A small oclif CLI that resolves, stages and verifies product generation.
2. Versioned starter archives that contain the actual product workspace.

The CLI does not generate application files at runtime. It extracts a verified starter revision, writes the product-specific marker and configuration, installs dependencies, applies supported recipes and installs the two project skills.

## Repository layout

```text
bin/run.js                 CLI entry point
src/index.ts               release constants, workflow, destination and catalog helpers
src/commands/init.ts       generation command
src/commands/add.ts        recipe inspection and application
src/commands/stack/        catalog list and detail commands
starter/1.0.0/             versioned starter sources
docs/STACK.md              canonical package and platform catalog
scripts/verify.mjs         local release gate
scripts/verify-package.mjs packed-package smoke test
test/                      CLI and catalog tests
```

`npm run build` compiles `src/` into `dist/` and creates three starter archives:

- `starter-1.0.0-web.tgz`
- `starter-1.0.0-desktop.tgz`
- `starter-1.0.0-mobile.tgz`

The desktop archive contains the web foundation plus the Tauri client. The mobile archive is an overlay rooted at `mobile/` and extracted into `apps/` for mobile and full presets, producing `apps/mobile/`. It contains a SwiftPM core, a SwiftUI iOS app and a Jetpack Compose Android app. Generated projects, Swift build caches, Gradle caches and Xcode projects are excluded from the archive. The published package contains the compiled CLI, the archives and the catalog, not the starter source tree.

## Generation flow

`Init.run()` resolves one `Settings` object from flags and prompts. It validates the product name, resolves the destination through `realpath` and `lstat`, and rejects a non-empty destination before writing.

`materialize()` creates a temporary directory next to the destination. It then:

1. Extracts the correct starter archive.
2. Extracts the mobile overlay when the preset needs it.
3. Checks the bundled catalog hash.
4. Copies `STACK.md` into the staged product.
5. Writes the product name and `jokebook` marker into `package.json`.
6. Rewrites the Tauri product name, identifier and window title when the desktop surface is present.
7. Runs `pnpm install --frozen-lockfile`.
8. Applies selected recipes.
9. Installs both skills and verifies their identity and provenance.
10. Re-checks the destination and renames the staging directory into place.

The staging directory is always removed in a `finally` block. A failure never leaves a half-generated product at the destination.

## Product marker and catalog integrity

Each generated `package.json` contains:

```json
{
  "jokebook": {
    "preset": "web",
    "stackSha256": "850953320cc8e9093b9c3286e4279596dbdd274319e2b60ab648977ae4e90307",
    "starter": "1.0.0"
  }
}
```

`findProduct()` walks upward from the current directory until it finds this marker. Commands then read the product's own `STACK.md` and compare its SHA-256 with the marker. A modified catalog stops the command instead of silently using different package guidance.

## Skills

`installSkill()` runs the pinned Skills CLI from the staging root with closed stdin:

```text
npx --yes skills@1.9.1 add <repository> --skill <name> --agent universal --copy --yes
```

It then verifies:

- `.agents/skills/<name>/SKILL.md` exists and is a regular file.
- The YAML front matter contains the exact skill name.
- `skills-lock.json` records the expected source repository, `sourceType: "github"`, `installMode: "copy"` and a 40-character commit.
- The installed skill is recorded in the JSON result.

The starter's `AGENTS.md` is exactly two lines, one instruction per skill. It is shipped with the starter and never generated interactively.

## Recipes

`applyRecipe()` takes an exclusive `.jokebook-recipe-lock` directory, re-inspects the product under the lock, and applies only recipes with a real integration test. The supported recipe is `runtime-validation`:

- Inspect `apps/web/package.json` for an existing Valibot declaration.
- Refuse conflicting declarations.
- Pin `valibot@1.5.0` with `pnpm --filter ./apps/web add --save-exact --lockfile-only`.
- Run `pnpm install --frozen-lockfile`.
- Import and parse a value from `apps/web`.
- On failure, restore the original manifest and lockfile and reinstall the original dependency graph.
- Remove the lock directory in a `finally` block.

Repeating an applied recipe verifies the installation and reports `alreadyApplied: true` without changing files.

## Failure and JSON contract

`Workflow.report()` owns the command result. Success prints either formatted text or one JSON object. Failure prints either a stage-prefixed error with details or one JSON error object, sets `process.exitCode`, and never prints a second result.

Error details include the stage, destination, starter revision, redacted command, working directory, deliverable, exit code, signal, stdout, stderr and relevant tool versions. Child output is captured so it cannot corrupt JSON. SIGINT and SIGTERM abort the active child process; cancellation exits `130`.

## Release gates

There is no hosted CI. `npm run verify` is the local gate:

1. ESLint over `src`, `test` and `scripts`.
2. TypeScript compilation, starter archive creation and the test suite.
3. `scripts/verify-package.mjs`: pack the npm tarball, install it into a clean temporary directory, run `jokebook --version`, read the catalog and resolve a dry-run plan.

`prepublishOnly` runs the same gate. A release additionally requires a real generation run, `swift test` for the shared core, an Xcode simulator test for the SwiftUI app and a Gradle debug, release and unit-test run for the Android app, an npm tarball inspection and a public publish dry run.

## Constraints

- One pnpm workspace and root lockfile per product.
- One Cargo workspace for the Rust API.
- No interactive child processes.
- No silent fallbacks for missing prerequisites, failed skill installs or catalog drift.
- No starter edits in place after a revision is released.
- No hosted CI dependency.
