# Changelog

All notable changes to Better Tabs are listed here.
The project uses [Semantic Versioning](https://semver.org/).

## Unreleased

Changes for the next release are collected here. The section is renamed to the version number when the release is published.

### New
- **Project scaffold:** plugin manifest for Zotero 10 and 11, bootstrap, settings store (`settings.json` in the Zotero data directory), English and German translations, Fluent file for menus, build and release scripts.
- **Settings page** in the style of Better Annotations with the tabs Tabs, Groups, Vertical Tabs, Organize, Advanced and About. All functions of the roadmap have their cards and defaults already; cards of functions that have no effect yet are marked “Planned” with their roadmap ID.
- **Live preview** of the tab bar on the tabs Tabs, Groups and Vertical Tabs: labels, widths, text size, library tab, icon, two lines, alignment, separators, pinned tabs and groups, group styles collapsed and expanded, member tabs, counts, palettes and the vertical list of a collapsed group.
- **Labels:** formatting of tab labels from parts (authors, year, title, short title, publication) or as an APA 7 citation; used by the preview now.
- **Design tokens** (`content/design-tokens.js`) generated from the family design system “Better for Zotero” by `scripts/sync-design-tokens.mjs`; signature color Tab Teal.
- **Conflict notice** for Ethereal Style and Zotero Tab Groups, recognized by ID or name; the IDs of all active plugins are written to the debug output.
- **Tab bar of Better Tabs:** its own tab bar in Zotero's look replaces Zotero's tab bar in the main window. Selecting, closing (also with the middle button), Zotero's context menu, scrolling with arrows and wheel, moving tabs by dragging with a drop line, keyboard navigation and the read-aloud button work as in Zotero. Zotero's own tab bar stays hidden and returns at once with the button with the power symbol at the right edge. The choice is kept after a restart; the tab bar of Better Tabs is turned on again under Advanced. After repeated errors the plugin switches back to Zotero's tab bar by itself.
- **Tab settings now in effect:** labels (as in Zotero, parts with a bold “·” separator, or a narrative APA 7 citation, short with “et al.” from three authors or long with all authors), minimum and maximum width, icon of the document type, two lines with slightly smaller text, alignment to the right, line after the library tab.
- **Smoother scrolling** of the tab bar with the wheel and the arrows.
- **Groups:** “New Group with This Tab”, “Add to Group ▸” and “Remove from Group” in the context menu of a tab (Zotero 8 and later). A group appears as a group tab with name, color and number of tabs; a click collapses or expands it, a right-click opens a menu with Collapse/Expand, Rename…, Color, Ungroup, Close Group and Undo. The tabs of a group always stand together. Group tab and member tabs follow the style settings (surface, marker, member style, count). Selecting a tab in a collapsed group expands it; collapsing the group of the selected tab selects a neighbor.
- **Groups are kept** in `groups.json` in the Zotero data directory, bound to the items of the tabs, so that tab bar and groups are the same after a restart. Every change to groups can be undone (30 steps by default); undoing “Close Group” reopens its tabs.
- **Dragging and groups:** a tab dropped between two tabs of a group joins it; a tab dragged out of its group leaves it.
- **Library tab:** width as in Zotero, fixed or fitting the label; optional path of the collection (library › collection › subcollection); or a square button that briefly expands on hover and shows the label.
- **Text size** of the tabs (small, normal, large), which also sets the height of the tab bar.
- **Full title at once on hover** (default on), with authors, year and publication, instead of the browser tooltip.
- **Reset to defaults** per card (↺ in the card head, shown when a value differs) and per settings tab.
- **One slider with two handles** for the minimum and maximum width of the tabs; the numbers can still be typed.
- **Encapsulation of Zotero's tab interfaces** (`content/tabs-api.js`) with detection of the functions of Zotero 10 and 11.
