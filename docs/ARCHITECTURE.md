# Architecture

Jokebook has two deliverables:

1. A small oclif CLI that resolves, stages, verifies and upgrades product workspaces.
2. Versioned starter archives and catalog revisions that contain the actual product sources and package guidance.

The CLI does not generate application files at runtime. It extracts a verified starter revision, writes the product-specific marker and configuration, installs dependencies, applies supported recipes, installs the two project skills, and can later merge a newer bundled starter into the product.

## Repository layout

```text
bin/run.js                 CLI entry point
catalogs/<revision>/       canonical package and platform catalog per revision
src/index.ts               release metadata, workflow, destination and catalog helpers
src/starter.ts             starter index lookup and archive extraction
src/upgrade.ts             upgrade planning, three-way merge and rollback
src/commands/init.ts       generation command
src/commands/add.ts        recipe inspection and application
src/commands/upgrade.ts    upgrade command
src/commands/stack/        catalog list and detail commands
starter/<revision>/        versioned starter sources by surface
scripts/build.mjs          TypeScript compilation and release assembly
scripts/build-release.mjs  archives, catalog copy and generated indexes
scripts/verify.mjs         local release gate
scripts/verify-package.mjs packed-package smoke test and tarball inspection
test/                      CLI, catalog, archive and upgrade tests
```

`npm run build` compiles `src/` into `dist/`, then `scripts/build-release.mjs`:

1. Reads `jokebook.starter` and `jokebook.catalog` from `package.json`.
2. Verifies the pinned Node version in `.node-version` and `.nvmrc`.
3. Copies `catalogs/<catalog>/STACK.md` to `dist/catalog/STACK.md` and writes `dist/catalog/index.json` with its SHA-256.
4. Archives every directory under `starter/<revision>/` as `dist/starters/<revision>/<surface>.tgz`.
5. Writes `dist/starters/index.json` with the current revision, all bundled revisions, their surfaces and the catalog digest.

The desktop archive contains the web foundation plus the Tauri client. The mobile archive is an overlay rooted at `mobile/` and extracted into `apps/` for mobile and full presets, producing `apps/mobile/`. It contains a SwiftPM core, a SwiftUI iOS app and a Jetpack Compose Android app. Generated projects, Swift build caches, Gradle caches and Xcode projects are excluded from the archive. The published package contains the compiled CLI, the current catalog, every bundled starter archive and the two generated indexes; it does not contain the starter or catalog source trees.

## Generation flow

`Init.run()` resolves one `Settings` object from flags and prompts. It validates the product name, resolves the destination through `realpath` and `lstat`, and rejects a non-empty destination before writing.

`materialize()` creates a temporary directory next to the destination. It then:

1. Reads the starter index and extracts the selected surface.
2. Extracts the mobile overlay when the preset needs it.
3. Validates the bundled catalog against `dist/catalog/index.json`.
4. Copies the current catalog into `docs/STACK.md` in the staged product.
5. Writes the product name and `jokebook` marker into `package.json`.
6. Rewrites the Tauri product name, identifier and window title when the desktop surface is present.
7. Runs `pnpm install --frozen-lockfile`.
8. Applies selected recipes.
9. Installs both skills and verifies their identity and provenance.
10. Initializes a Git repository and creates the initial commit.
11. Re-checks the destination and renames the staging directory into place.

The staging directory is always removed in a `finally` block. A failure never leaves a half-generated product at the destination.

## Product marker and catalog integrity

Each generated `package.json` contains:

```json
{
  "jokebook": {
    "catalog": "1.2.0",
    "preset": "web",
    "stackSha256": "7dbbc7f0a44a1d424646e9ce6c51598e69c4738d2772ed17db3844aa2d1282e5",
    "starter": "1.2.0"
  }
}
```

`findProduct()` walks upward from the current directory until it finds this marker. Commands then read the product's own `docs/STACK.md` and compare its SHA-256 with the marker. Products generated before starter 1.2.0 keep the catalog at `STACK.md`; the CLI reads that legacy path and moves it on upgrade. A modified catalog stops the command instead of silently using different package guidance.

Outside a product, `catalogDocument()` reads `dist/catalog/index.json`, requires the recorded revision to equal `jokebook.catalog` from `package.json`, and verifies `dist/catalog/STACK.md` against the recorded digest. A stale or edited package fails visibly.

## Catalog parsing

Catalog `1.2.0` carries the `<!-- jokebook-catalog ... -->` JSON block introduced in `1.1.0`. It declares:

- Each section heading, its table header and the workspace that owns its rows.
- Each automated recipe: id, aliases, capability, implementation, package, summary and workspace.

`compileCatalog()` verifies that every declared section exists, that declared tables are not used from the wrong section, and that capability ids are unique. Recipe metadata must point at a real capability, use a unique slug, declare a relative workspace path, and pin the exact package version in that capability's selection. A declaration that cannot be satisfied fails the command instead of falling back to invented guidance.

Catalog `1.0.0` predates the metadata block. Its frozen section ownership map lives in `src/commands/stack/list.ts` and is used only when no metadata block is present. Every newer catalog must declare its own metadata; `1.1.0` and `1.2.0` do.

`stack list` returns every capability with its slug, section, selection, setup, versions, workspace, source line, links and status. `stack show` resolves the same rows by capability slug or unique package name. Automated recipes report their recipe id; other rows remain recommendations.

## Skills and agent guidance

`installSkill()` runs the pinned Skills CLI from the staging root with closed stdin:

```text
npx --yes skills@1.9.1 add <repository> --skill <name> --agent universal --copy --yes
```

It then verifies:

- `.agents/skills/<name>/SKILL.md` exists and is a regular file.
- The YAML front matter contains the exact skill name.
- `skills-lock.json` records the expected source repository, `sourceType: "github"`, `installMode: "copy"` and a 40-character commit.
- The installed skill is recorded in the JSON result.

The starter's `AGENTS.md` tells agents to load both skills, treat `docs/STACK.md` as the canonical catalog, and inspect upgrades before applying them. It is shipped with the starter and never generated interactively.

## Recipes

`resolveRecipe()` reads the recipe from catalog metadata. It matches the recipe id or an alias, finds the capability row, and extracts the exact package version from that row. `applyRecipe()` takes an exclusive `.jokebook-recipe-lock` directory, re-inspects the product under the lock, and applies only declarations whose implementation the CLI can verify.

The supported implementation is `valibot`:

- Inspect the recipe workspace's `package.json` for an existing declaration.
- Refuse declarations in a conflicting dependency group or at a different version.
- Pin the catalog version with `pnpm --filter ./<workspace> add --save-exact --lockfile-only`.
- Run `pnpm install --frozen-lockfile`.
- Import and parse a value from the recipe workspace.
- On failure, restore the original manifest and lockfile and reinstall the original dependency graph.
- Remove the lock directory in a `finally` block.

Recipes require the product to use the CLI's current starter revision. Older products run `jokebook upgrade --apply` first. Repeating an applied recipe verifies the installation and reports `alreadyApplied: true` without changing files.

## Upgrade planning and application

`upgrade` compares the marker's starter revision with the CLI's current revision. If they match, it only checks the catalog digest and can perform a catalog-only update of `docs/STACK.md` and the marker. If they differ, both revisions must be bundled in `dist/starters/`, and the command extracts the product preset's old and new surfaces into a temporary directory.

Every starter path is planned with a three-way comparison of the product file, the bundled old starter and the bundled new starter:

- Unchanged product files take the new version.
- Unchanged starter files keep local edits.
- Both sides changed text files are merged with `git merge-file`.
- `package.json` and `tauri.conf.json` are merged structurally, excluding the product marker, which is written from the target release.
- Files added by the starter and already occupied locally are conflicts.
- Files removed by the starter are removed only when the product copy matches the old starter.
- Binary files changed on both sides are conflicts.
- The 1.2.0 layout moves the catalog to `docs/STACK.md`, the root `Cargo.toml`, `Cargo.lock` and `src/lib.rs` plus `services/api/` into `api/`, and `compose.yaml` into `devops/local/backend/`; a moved file keeps local edits through the same three-way merge.

A plan with conflicts has status `blocked`. `upgrade --check` prints the plan and writes nothing. `upgrade --apply` refuses a blocked plan before touching any file.

`applyUpgrade()` validates that every target stays inside the product and is a regular file or absent, backs up each touched file, and writes through a temporary file plus rename. If any write or removal fails, every file that was already touched is restored from its backup. A successful apply writes a report under `.jokebook/`; a catalog-only update writes `.jokebook/catalog-<revision>.md` instead of an upgrade report.

## Failure and JSON contract

`Workflow.report()` owns the command result. Success prints either formatted text or one JSON object. Failure prints either a stage-prefixed error with details or one JSON error object, sets `process.exitCode`, and never prints a second result.

Error details include the stage, destination, starter revision, redacted command, working directory, deliverable, exit code, signal, stdout, stderr and relevant tool versions. Child output is captured so it cannot corrupt JSON. SIGINT and SIGTERM abort the active child process; cancellation exits `130`.

## Release gates

There is no hosted CI. `npm run verify` is the local gate:

1. ESLint over `src`, `test` and `scripts`.
2. TypeScript compilation, catalog and starter assembly, and the test suite.
3. `scripts/verify-package.mjs`: pack the npm tarball, inspect its files and generated indexes, then run `jokebook --version`, `stack list`, `stack show`, an `init --dry-run` and an outside-product `upgrade` refusal from a clean temporary directory.

`prepublishOnly` runs the same gate. A release additionally requires a real generation run, `swift test` for the shared core, an Xcode simulator test for the SwiftUI app and a Gradle debug, release and unit-test run for the Android app, an npm tarball inspection and a public publish dry run.

## Constraints

- One pnpm workspace and root lockfile per product.
- One Cargo workspace for the Rust API under `api/`.
- One Git repository per generated product, initialized with an initial commit.
- No interactive child processes.
- No silent fallbacks for missing prerequisites, failed skill installs or catalog drift.
- No starter edits in place after a revision is released.
- No hosted CI dependency.
