# Better Tabs

Zotero plugin of the family “Better for Zotero” (prefix `btabs`).

- Design: follow the working rules of the family in `CorsiQa/better-for-zotero` (`CLAUDE.md`), cloned next to this repository as `../better-for-zotero`. In short: check every design decision against the design system, extend the system where it is silent, and ask the owner whenever an instruction contradicts it.
- Deviations and exceptions are listed in `docs/design-audit.md`.
- The list of functions with their defaults and levels is `ROADMAP.md`; every change gets an entry under “Unreleased” in `CHANGELOG.md`.
- Shared files copied from the family repository (`content/family-ui.js`, `content/family-strings.js`, `design/`) are never edited here: change them there and run `node scripts/sync-family-kit.mjs`.
