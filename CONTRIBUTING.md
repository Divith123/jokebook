# Contributing to Jokebook

Thanks for improving Jokebook. This guide keeps changes reviewable and the release checks trustworthy.

## Development setup

Use the pinned runtime and package manager:

- Node.js **26.13.1**
- npm **11.20.0**
- pnpm **12.25.1** for generated products and end-to-end checks

```sh
git clone https://github.com/Divith123/jokebook.git
cd jokebook
npm ci
```

The repository has no hosted CI. Run the local gate before every push:

```sh
npm run verify
```

`npm run verify` runs ESLint, the test suite and a packed-package smoke test. It uses the pinned versions in `.nvmrc`, `.node-version` and `package.json`.

## What to work on

- Bug reports should include the CLI version, Node and pnpm versions, operating system, preset, the exact command, expected behavior and the smallest useful log with secrets removed.
- Feature requests should explain the user problem before proposing an implementation.
- Keep pull requests focused. Do not mix unrelated refactors, formatting sweeps or dependency upgrades into a behavior change.
- For a behavior change, add or update a test that would fail without the change.

## Code expectations

- TypeScript is strict and runs as ESM with NodeNext resolution.
- Follow the existing oclif command structure in `src/commands/`.
- Keep new logic in the smallest module that owns it. Do not add abstractions for a single caller.
- Preserve the one-result JSON contract: exactly one object on stdout, with child output captured.
- Keep stdin closed for child processes and unattended runs.
- Do not loosen ESLint rules, skip tests or add `any` casts to make a check pass. Fix the cause.
- Never commit secrets, personal credentials, local absolute paths or generated dependency caches.

## Starter and catalog changes

`catalogs/<revision>/STACK.md` is the canonical catalog. Starter releases under `starter/<revision>/` and catalog revisions are versioned artifacts, not scratch space.

If you change the catalog or a starter surface:

1. Regenerate with the upstream generator recorded in the provenance table.
2. Add a new `starter/<revision>/` directory and update the affected surface files. Never edit a released revision.
3. Add a new `catalogs/<catalog>/STACK.md`, including the `jokebook-catalog` metadata block when the revision is not the frozen `1.0.0` catalog.
4. Update `jokebook.catalog` and `jokebook.starter` in `package.json`, and bump the package version when the release changes.
5. Regenerate `dist/catalog/` and `dist/starters/` with `npm run build`.
6. Verify every claimed preset: frozen install, Svelte check and build, Cargo checks and tests, and the native build you changed.
7. Run the full `init` flow for each claimed preset and confirm both skill installs, `docs/STACK.md`, the catalog-aware `AGENTS.md`, the Git repository and initial commit, and `jokebook upgrade --check`.
8. Test an upgrade from every supported bundled revision, including moved catalog, Rust and Compose paths, a clean apply and a conflict refusal.

Generated products keep their recorded catalog revision and hash. A catalog-only change can upgrade without a new starter revision; a source change needs a new starter revision and the old one stays bundled as the upgrade base.

## Tests that need the real toolchain

The default suite is fast and hermetic. Full generation needs Node 26.13.1, pnpm 12.25.1, Git, network access to npm and GitHub, and the native toolchains for the preset under test.

A complete local release check looks like this:

```sh
npm run verify

# Real unattended generation, with stdin closed
npx --yes node@26.13.1 bin/run.js init sample-product \
  --preset full --dir /tmp/jokebook-e2e/sample-product --no-interactive --json </dev/null

# In the generated product
test -d .git
git log -1 --format=%s | grep -q '^Initialize product with Jokebook$'
pnpm install --frozen-lockfile
pnpm check
pnpm build
cargo test --manifest-path api/Cargo.toml --locked --workspace
jokebook upgrade --check --json

# Native targets when the host has the prerequisites
pnpm --filter desktop check
pnpm --filter desktop build
cd apps/mobile/core
swiftly run +6.4.3 swift test
cd ../android
./gradlew :app:assembleDebug :app:assembleRelease :features:greeting:testDebugUnitTest
cd ../ios
xcodegen generate
xcodebuild -project JokebookMobile.xcodeproj -scheme JokebookMobile \
  -destination 'platform=iOS Simulator,name=iPhone 17' \
  -skipPackagePluginValidation -skipMacroValidation CODE_SIGNING_ALLOWED=NO test
```

The mobile README lists the Swift SDK for Android, NDK r30, Maven Local
`SwiftKitCore` and XcodeGen setup. The iOS simulator test requires an installed
simulator. Create one when `xcrun simctl list devices available` is empty.

## Commits and pull requests

- Use a short imperative subject, for example `Fix destination validation for empty directories`.
- Explain why in the body when the reason is not obvious.
- Include the commands and results that verify the change.
- Update documentation when behavior, flags or prerequisites change.
- Fill in the pull request template, including the checks you ran and any check you could not run.

## Release checklist

Releases are local and explicit:

```sh
npm run verify
npm pack
npm publish --access public --dry-run
npm publish --access public
```

`prepublishOnly` runs `npm run verify`, so publishing cannot skip the gate. After publishing, verify the npm registry entry and the public GitHub release notes.
