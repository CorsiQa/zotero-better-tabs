# Changelog

All notable changes to Better Tabs are listed here.
The project uses [Semantic Versioning](https://semver.org/).

## Unreleased

Changes for the next release are collected here. The section is renamed to the version number when the release is published.

### Changed
- README after design system 1.25: the heading of a card (H2) stands above its picture; a little more room between the bar and the sentence
- README after design system 1.24: the sentence of a card in italics after a bar in Tab Teal (docs/images/mark.svg), the items of a card close together, one per line; pictures: the reader shows a calmer first page (Butticè and Vismara, 2022), the picture of pinned tabs also shows closed pinned groups
- README after design system 1.23: core functions as cards one below the other, in a new order (groups, labels, tab overview, tooltips and previews, pinned tabs, collections, windows); “At a glance” in the order of the cards, with the point on customization and the line on Zotero versions and languages; new paragraph on grouping all tabs at once from the tab overview; drafts of all pictures in the look of Zotero on Windows 11
- Documentation (English and German): names of the action menu and of the reset button of a page as the plugin shows them
- Card “More plugins”: new short description of Better Annotations (family data of better-for-zotero 695418b; only `design/family.json` taken over, the family kit stays at 1.6.0 until its own update)

## 1.0.0-beta.1 – 2026-12-07

First public release (beta). Better Tabs replaces Zotero's tab bar with one of its own in Zotero's look: tabs labeled with authors and year, tab groups, pinned tabs and groups, tooltips with a preview of the paper and a tab overview with search, sorting and filters. Please report problems in the [issue tracker](https://github.com/CorsiQa/zotero-better-tabs/issues).

- Tab bar of Better Tabs in Zotero's look, for Zotero 10 and 11 on Windows, macOS and Linux. Zotero's tab bar returns with one switch, and by itself after repeated errors
- Labels from authors and year, from parts of your choice or as in Zotero, with the icon of the item type or the document; tabs share the room of the tab bar; the library tab shows the path of the collection
- Tab groups with a name and a color: by dragging one tab onto another, from the context menu or with a shortcut; collapsing with a click, the list of a collapsed group on hover, a group menu with name, colors and actions; groups and pinned tabs are kept after a restart
- Look of the groups: lines, bars, frames and fills for the group tab and its tabs, group icon, number of tabs, palettes and your own colors
- Pinned tabs and pinned groups at the edge of the tab bar, unfolding on hover, with a close button after a short wait and a question before closing
- Tooltips with title, authors, year and publication and a preview of the paper, which you can scroll through; your own part of a page as preview
- Tab overview: all tabs with search in labels, fields, tags, annotations, notes and full text, sorting, filters, marking several tabs and an action menu; saved groups, workspaces and recently closed tabs
- Collections opened as a group; automatic grouping by collection, tags or the color profiles and labels of Better Annotations; a group saved as a collection
- Documents in windows: a tab dragged out opens in its own window; Zotero 10: tab bar in document windows and several documents in one window; Zotero 11: several main windows
- Reading progress in the tab, several tabs marked together, undo for groups and pins (also reopens closed tabs)
- Keyboard shortcuts you can change, menu entries you can switch off, a settings page with a live preview, basic and advanced settings, reset and export and import of the settings
- Notice about Zotero Tab Groups and the tab functions of Ethereal Style
- 11 languages: English, German, Spanish, French, Italian, Japanese, Polish, Portuguese, Russian, Simplified and Traditional Chinese. Translated by Claude; corrections by native speakers are welcome

The detailed log of the development up to this release is kept in the [history of this file](https://github.com/CorsiQa/zotero-better-tabs/blob/c8ff23a/CHANGELOG.md).
