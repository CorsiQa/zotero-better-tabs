# Contributing

Thank you for helping to improve Better Tabs. Bug reports, ideas, translations and code are all welcome.

## Reporting problems

Use the [bug report form](https://github.com/CorsiQa/zotero-better-tabs/issues/new?template=bug_report.yml). Please include your Zotero version, your operating system, other plugins that change the tab bar, and the debug output (**Help → Debug Output Logging**, lines starting with `[BetterTabs]`).

## Translations

All texts are in `content/locale/<language>.js`, one file per language. English (`en.js`) is the reference.

1. Keep the key on the left and the placeholders in curly braces such as `{n}` or `{name}`.
2. Keep an ellipsis (…) at the end of button labels that have one: it tells users that a dialog follows.
3. Run `node scripts/check-locales.mjs` to check that no key or placeholder is missing.

To add a language, copy `en.js`, translate it, add the language code to the list in `bootstrap.js` and to `LANGUAGES` in `content/core.js`, and add a folder in `locale/` with `better-tabs.ftl`.

## Code

See the table in [README.md](README.md#development). Zotero's internal tab interfaces are used only in `content/tabs-api.js`; check it after every Zotero update. CSS classes, IDs, setting keys and log lines carry the prefix `btabs` / `[BetterTabs]`.

## Building and testing

```
node scripts/build.mjs
```

creates `dist/better-tabs-<version>.xpi`. Install it in a separate Zotero profile for testing (start Zotero with `-P` to create one), not in the profile with your research data.

Automatic tests: `npm ci`, then `npm run test:node` (without Zotero) and `npm run test:zotero` (in a real Zotero); see [README.md](README.md#tests). Add a test for every bug you fix.

## Versions

The project follows [Semantic Versioning](https://semver.org/): `MAJOR.MINOR.PATCH`.

- PATCH (1.0.0 → 1.0.1): bug fixes only.
- MINOR (1.0.1 → 1.1.0): new features that keep existing settings, groups and pinned tabs working.
- MAJOR (1.1.0 → 2.0.0): changes that break something for existing users, for example an incompatible data format or dropping support for a Zotero version.
- Pre-releases carry a suffix: `1.0.0-beta.1`, `1.0.0-beta.2`, … and come before `1.0.0`.

## Releasing

1. Raise `version` in `manifest.json` and in `CITATION.cff` (also `date-released`), and run `npm version <version> --no-git-tag-version` for `package.json` and `package-lock.json` (the tests check that the versions match). In `CHANGELOG.md`, rename “Unreleased” to `## <version> – <date>` and start a new empty “Unreleased” section above it.
2. Check `strict_min_version` and `strict_max_version` in `manifest.json`: list only Zotero versions you have tested.
3. Merge into `main`.
4. Until the first release, run the workflow `Publish release` by hand (Actions tab); afterwards add its push trigger again. The workflow notices the new version, checks the translations, builds the plugin and publishes the release `v<version>` with the changelog section as description. It attaches the `.xpi` file and `updates.json`. Zotero then offers the update to all users. If the changelog has no section for the version, the workflow stops without a release.

A release can also be published by hand on GitHub (**Releases → Draft a new release**, tag `v<version>`, not as a pre-release). The workflow `Release` then builds and attaches the files.

When a new Zotero version comes out and the plugin works with it, run the workflow **Update Zotero compatibility** (Actions tab) with the new maximum version, e.g. `10.*`. This updates `updates.json` without a new release.
