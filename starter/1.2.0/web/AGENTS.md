Use `blame-the-intern` from `.agents/skills/blame-the-intern/SKILL.md` before changing code.
Use `modern-web-guidance` from `.agents/skills/modern-web-guidance/SKILL.md` for browser UI, accessibility, and web performance.

Read `docs/STACK.md` before scaffolding, choosing packages, or changing dependencies. It is the canonical catalog shipped with this product; the `jokebook` field in `package.json` records its catalog revision and SHA-256. Never fetch or replace `docs/STACK.md` by hand.

Inspect a newer bundled starter with `npm exec --yes --package=@divithselvam/jokebook -- jokebook upgrade --check`. Review the planned files and conflicts, then run the same command with `upgrade --apply`. Jokebook keeps local edits, refuses to apply while conflicts remain, and writes a report under `.jokebook/`. After an upgrade, run `pnpm install`, review `git diff`, and run the product checks.
