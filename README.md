# Better Tabs for Zotero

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
```

Several files are adapted from [Better Annotations](https://github.com/CorsiQa/zotero-better-annotations); their headers name the source and the commit.

## Design

Better Tabs follows the family design system “Better for Zotero”, shared with Better Annotations. Its signature color is Tab Teal (`#027B6F`, dark `#39C5B3`). Inside Zotero, buttons, focus and selection follow Zotero's accent color.

## License

[AGPL-3.0-or-later](LICENSE) © CorsiQa.
