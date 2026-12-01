# Better Tabs for Zotero

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/lockup-dark.png">
  <img src="docs/images/lockup-light.png" width="420" alt="Better Tabs for Zotero">
</picture>

Groups, pinned tabs and a better tab bar for Zotero.

> [!NOTE]
> **In development.** This repository is private and the plugin is not released yet. The current builds contain the settings page with a live preview and the tab bar of Better Tabs with the basic tab settings; groups and the other functions follow step by step, see [ROADMAP.md](ROADMAP.md).

Better Tabs changes the basic settings of Zotero's tabs and adds functions that you can turn on one by one:

- **Groups** of tabs with a name and a color, created from the context menu, by dragging one tab onto another or from a collection. Collapse and expand a group with a click; hover a collapsed group to see its tabs in a vertical list.
- **Pinned tabs and groups** at the edge of the tab bar.
- **Labels** made of authors, year and title, or an in-text citation after APA 7.
- **A button with the number of open tabs** to select, group, sort and filter tabs (also by annotations, by reading time from Ethereal Style and by rankings from Publication Rankings) and to reopen saved groups.
- **Automatic grouping** by collection, tags, or profiles and labels of Better Annotations.
- **A preview** of a document when you hover its tab.
- **Keyboard shortcuts** for groups and the tab search, and export and import of the settings.

## Compatibility

Zotero 10 and 11 on Windows, macOS and Linux.

## Installation for testing

1. Download `better-tabs-<version>.xpi`.
2. In Zotero, open **Tools → Plugins** and drag the file into the window, or use the gear menu → **Install Plugin From File…**.
3. Use a separate Zotero profile for testing, not the profile with your research data.

## Development

The code runs directly in Zotero without a build step.

| File | Purpose |
|---|---|
| `bootstrap.js` | Entry point called by Zotero; loads the other files |
| `content/core.js` | Constants, settings schema and defaults, strings, store (`settings.json`), update check, icons |
| `content/tabs-api.js` | The only file that touches Zotero's internal tab interfaces (`Zotero_Tabs`) |
| `content/design-tokens.js` | Design tokens; the shared block is generated from the design system “Better for Zotero” |
| `content/titles.js` | Labels of tabs (parts, APA 7) |
| `content/tabbar.js` | The tab bar of Better Tabs in the main window; switches back to Zotero's tab bar on request or after errors |
| `content/windows.js` | Tabs dragged into windows and back, the tab bar of document windows and window groups (Zotero 10) |
| `content/conflicts.js` | Notice about other plugins that change the tabs |
| `content/prefs-ui.js`, `content/prefs-pages.js`, `content/prefs-style.js` | Settings page: frame and controls, content of the tabs, styles |
| `content/preview.js` | Live preview of the tab bar in the settings |
| `content/locale/*.js`, `locale/*/better-tabs.ftl` | Translations |

```
node scripts/build.mjs                 # dist/better-tabs-<version>.xpi and dist/updates.json
node scripts/check-locales.mjs         # all languages complete?
node scripts/sync-design-tokens.mjs    # regenerate the token blocks from design/tokens.json
node scripts/sync-family.mjs           # regenerate content/family.js and the logos from design/family.json
```

### Tests

The tests need Node.js 20 or later. Node and the test tools are development tools only: they are not part of the `.xpi`, and `scripts/build.mjs` does not use them.

```
npm ci                 # install the test tools (once, and after changes to package-lock.json)
npm run test:node      # fast tests without Zotero (a few seconds)
npm run test:zotero    # tests in a real Zotero (needs ZOTERO_PLUGIN_ZOTERO_BIN_PATH, see below)
npm test               # both
```

There are two kinds of tests:

- `test/node/*.test.mjs` load the logic files (`core.js`, `groups.js`, `titles.js`, `search.js`, `shortcuts.js`) into a Node sandbox with a small stand-in for Zotero. They cover the settings store (validation, migration, only changed values in `settings.json`), the data model of the groups (`groups.json`), undo, labels, search and shortcuts.
- `test/zotero/*.spec.js` run with [zotero-plugin-scaffold](https://github.com/northword/zotero-plugin-scaffold), Mocha and Chai in a real Zotero with a temporary profile (`.scaffold/`). They open PDFs in the main window and check the tab bar (groups, collapsing, pinning, closing, labels, search, shortcuts, dragging) and the document windows (Zotero 10: reader windows and window groups; Zotero 11: several main windows) in the DOM and in the files on disk. Dragging is tested with the drag events that the mouse produces, so the code of Better Tabs runs as with a real drag; the drag of the operating system itself is not part of it. Tests for one Zotero version only are marked pending on the other. `test/zotero/helpers.js` has the shared helpers.

For `npm run test:zotero` on your own computer, point the variable `ZOTERO_PLUGIN_ZOTERO_BIN_PATH` to a Zotero program that is not your everyday one (the run opens its own window and quits at the end):

```
# Windows (PowerShell), portable Zotero unpacked to C:\zotero-test
$env:ZOTERO_PLUGIN_ZOTERO_BIN_PATH = "C:\zotero-test\zotero.exe"; npm run test:zotero
# macOS
ZOTERO_PLUGIN_ZOTERO_BIN_PATH=/Applications/Zotero.app/Contents/MacOS/zotero npm run test:zotero
# Linux
ZOTERO_PLUGIN_ZOTERO_BIN_PATH=~/zotero-test/zotero npm run test:zotero
```

On GitHub the workflow `Test` (`.github/workflows/test.yml`) runs both kinds on every push to `main` with Zotero's release and beta channel on Linux, and once a week also on Windows. **Actions → Test → Run workflow** starts it by hand for Linux, Windows or both. The summary of each run names the Zotero version; the log of a failed run is kept for a week.

Several files are adapted from [Better Annotations](https://github.com/CorsiQa/zotero-better-annotations); their headers name the source and the commit.

## Design

Better Tabs follows the family design system “Better for Zotero”, shared with Better Annotations. Its signature color is Tab Teal (`#027B6F`, dark `#39C5B3`). Inside Zotero, buttons, focus and selection follow Zotero's accent color.

## License

[AGPL-3.0-or-later](LICENSE) © CorsiQa.
