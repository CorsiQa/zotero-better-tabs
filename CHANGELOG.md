# Changelog

All notable changes to Better Tabs are listed here.
The project uses [Semantic Versioning](https://semver.org/).

## Unreleased

Changes for the next release are collected here. The section is renamed to the version number when the release is published.

### New
- **Project scaffold:** plugin manifest for Zotero 10 and 11, bootstrap, settings store (`settings.json` in the Zotero data directory), English and German translations, Fluent file for menus, build and release scripts.
- **Settings page** in the style of Better Annotations with the tabs Tabs, Groups, Vertical Tabs, Organize, Advanced and About. All functions of the roadmap have their cards and defaults already; cards of functions that have no effect yet are marked “Planned” with their roadmap ID.
- **Live preview** of the tab bar on the tabs Tabs, Groups and Vertical Tabs: labels, widths, icon, two lines, running text, alignment, separators, pinned tabs and groups, group styles collapsed and expanded, member tabs, counts, palettes and the vertical list of a collapsed group.
- **Labels:** formatting of tab labels from parts (authors, year, title, short title, publication) or as an APA 7 citation; used by the preview now.
- **Design tokens** (`content/design-tokens.js`) generated from the family design system “Better for Zotero” by `scripts/sync-design-tokens.mjs`; signature color Tab Teal.
- **Conflict notice** for Ethereal Style and Zotero Tab Groups, recognized by ID or name; the IDs of all active plugins are written to the debug output.
- **Tab bar of Better Tabs:** its own tab bar in Zotero's look replaces Zotero's tab bar in the main window. Selecting, closing (also with the middle button), Zotero's context menu, scrolling with arrows and wheel, moving tabs by dragging with a drop line, keyboard navigation and the read-aloud button work as in Zotero. Zotero's own tab bar stays hidden and returns at once with the new button with the power symbol at the right edge, or under Advanced. The choice is kept after a restart; while Zotero's tab bar is active, the same button next to “List all tabs” switches back. After repeated errors the plugin switches back to Zotero's tab bar by itself.
- **Tab settings now in effect:** labels (as in Zotero, parts or APA 7 citation), minimum and maximum width, icon, two lines, running text on hover or always, alignment to the right, line after the library tab.
- **Encapsulation of Zotero's tab interfaces** (`content/tabs-api.js`) with detection of the functions of Zotero 10 and 11.
