# Better Tabs – Documentation

This documentation describes Better Tabs 1.0.0-beta.1 for Zotero 10 and 11. The [README](../README.md) gives an overview; this page explains every function and setting. [Deutsche Fassung](README.de.md).

Paths in the settings are written as **Page → Card → Option**. Settings marked *advanced* appear only while **Advanced settings** is on at the top of the settings page.

## Contents

- [Installation](#installation)
- [Quick start](#quick-start)
- [The tab bar](#the-tab-bar)
- [Groups](#groups)
- [Pinned tabs and groups](#pinned-tabs-and-groups)
- [Tooltips and previews](#tooltips-and-previews)
- [Tab overview](#tab-overview)
- [Documents in windows](#documents-in-windows)
- [Collections and automatic grouping](#collections-and-automatic-grouping)
- [Undo and recently closed tabs](#undo-and-recently-closed-tabs)
- [Keyboard shortcuts](#keyboard-shortcuts)
- [The settings](#the-settings)
- [Settings: Tabs](#settings-tabs)
- [Settings: Groups](#settings-groups)
- [Settings: Pop-ups](#settings-pop-ups)
- [Settings: General](#settings-general)
- [Settings: About](#settings-about)
- [Updates](#updates)
- [Languages](#languages)
- [Data and privacy](#data-and-privacy)
- [Troubleshooting](#troubleshooting)

## Installation

1. Download `better-tabs-<version>.xpi` from the [latest release](https://github.com/CorsiQa/zotero-better-tabs/releases/latest). In Firefox, right-click the link and choose **Save Link As**, so that Firefox does not try to install the file itself.
2. In Zotero, open **Tools → Plugins**.
3. Drag the file into the window, or click the gear icon and choose **Install Plugin From File…**.

Better Tabs needs Zotero 10 or 11 and runs on Windows, macOS and Linux. Zotero installs future versions automatically.

## Quick start

1. Drag one tab onto the middle of another tab and wait until it glows. Both form a group, and its name field opens. Type a name and press Enter, or press Esc to keep the group without a name.
2. Click the group tab to collapse the group. Point at the collapsed group to see the list of its tabs.
3. Right-click a tab and choose **Pin Tab**.
4. Click the number at the right end of the tab bar to open the tab overview, and type to search.
5. Open **Edit → Settings** (macOS: **Zotero → Settings**) and choose **Better Tabs** to change labels, looks and functions. The preview at the top shows every change at once.

## The tab bar

Better Tabs draws a tab bar of its own in Zotero's main window, in Zotero's look. Zotero's own tab bar stays hidden while it is on. Everything Zotero's tab bar does works the same: selecting, closing (also with the middle mouse button), Zotero's context menu, reordering by dragging, the keyboard and the read-aloud button.

**Labels.** A tab shows a short citation by default: Block et al. (2021), Butticè and Vismara (2022). With three or more authors the label uses “et al.”; a long citation lists all authors. Instead of the citation, a tab can show parts in an order of your choice (authors, year, title, short title, publication) or Zotero's own label. The labels apply to the tab bar and to the lists of Better Tabs.

**Width.** With **Flexible** width, tabs grow and shrink with the room in the window, within limits that follow the size of the tab bar (small 80–165 px, normal 90–180 px, large 110–215 px). When the tabs would become narrower than the smallest width, the tab bar scrolls. With **Range**, you set the smallest and the largest width yourself.

**Library tab.** The first tab shows the library or collection that is selected, optionally with its path, for example My Library › Crowdfunding. Its width follows the room in the tab bar; when its label is cut off, it unfolds on hover. It can also be a square button.

**Several tabs at once.** Ctrl-click (macOS: Cmd-click) marks single tabs, Shift-click a range; a click without a key or Esc ends the marking. Marked tabs are moved, grouped and closed together.

**Reading progress.** A thin line in each tab shows how far you have read: from the scroll position in PDFs and snapshots, otherwise from the last page read. It is an advanced function, off by default (**Tabs → Reading Progress**).

**Switching back.** **General → Tab Bar of Better Tabs** turns the tab bar of Better Tabs off: Zotero's tab bar returns at once and also after a restart. Groups and pinned tabs are kept and come back when you turn it on again. If errors repeat, Better Tabs switches back to Zotero's tab bar by itself.

## Groups

A group gathers tabs under a name and a color. Its tabs always stand together, behind the group tab.

**Creating a group.**
- Drag a tab onto the middle of another tab and wait until it glows (300 ms by default); a “+” appears at the pointer.
- Right-click a tab and choose **New Group with This Tab** or **Add to Group ▸**.
- Mark several tabs and use the context menu, the shortcut or the tab overview.

A new group has no name; its name field opens at once. A group without a name is drawn as a square with the group icon, or with the number of its tabs while the icon is off. Lists call it “Unnamed group”.

**Moving tabs in and out.** Drop a tab between two tabs of a group to add it; drag it out of the group to remove it. Groups move as a whole when you drag their group tab.

**Collapsing.** A click on the group tab collapses or expands the group. Point at a collapsed group to see its tabs in a list (the vertical tabs), from which you can open, reorder or drag tabs. A tab of a collapsed group that you select, for example in the list, appears beside the group tab while the group stays collapsed.

**Group menu.** A right-click on the group tab turns its name into a text field and opens a menu below it: eight colors of the palette and a field for a color of your own, **Collapse**/**Expand**, **Pin Group**, **Ungroup**, **Close Group**, **Save Group** (with saved groups on), **Save as Collection** and, while there is something to undo, **Undo**. The menu closes when you click anywhere else.

**Close button.** When the pointer rests on a group tab (1 s by default), Zotero's close button appears at the place of the group icon. A click closes the whole group, after a question that you can turn off.

**Saved groups** (off by default, **Groups → Saved Groups**). Save a group from its menu, or let **Close Group** save it. Saved groups appear in the tab overview below the open tabs and in the action menu under **Open Saved Group ▸**. A click opens the group again, or goes to it if it is open; its context menu updates, renames or deletes it.

**Groups after a restart.** Groups and pinned tabs belong to the papers, not to the tabs. When Zotero restores its tabs after a restart, the groups are the same as before. A group whose papers are all closed disappears; save it first if you want to open it again later.

**Look.** Under **Groups → Look**, choose how the group tab and the tabs of a group are marked: a dot, a bar on the left or below, a continuous line below all tabs, a frame, a light or full fill, and more. Each mark looks the same alone and in combination. The group icon, the number of tabs, the palette and your own colors are set there too.

## Pinned tabs and groups

Pinned tabs stand at the edge of the tab bar as small squares with their icon, in the order in which you pinned them.

- **Pin a tab:** right-click it and choose **Pin Tab**, use the shortcut, or drag it into the area of pinned tabs. Drag it out to unpin it.
- **Pin a group:** choose **Pin Group** in its menu. A pinned group is a square with the group icon, its first letter, the number of its tabs or nothing (**Groups → Pinned Groups → Icon**, advanced), or a tab with its name.
- **Unfold on hover:** point at a pinned tab to see its full tab, or at a pinned group to see its name and the list of its tabs. The unfolding element pushes the other tabs aside or lies over them (**Push** or **Overlay**).
- **The open tab of a pinned group** stands next to the group and marks it with a ring, a stronger fill or a bar below.
- **Closing:** pinned tabs and groups have no close button of their own. When the pointer rests on them, Zotero's close button appears, and Better Tabs asks before it closes them.

## Tooltips and previews

**Tooltip.** Better Tabs replaces Zotero's tooltip of a tab with its own, after the delay set under **General → Timing and Animations** (250 ms by default). It has two lines with parts of your choice: by default the title in bold, then authors, year and publication. Zotero's own tooltip can be chosen instead.

**Preview.** Below the details, the tooltip shows a preview of the PDF: by default the part of the first page from the title on, or the whole page. Cover pages that publishers or repositories add are skipped. The pictures are made by Zotero's own PDF engine and kept on disk, so that they appear at once next time; they are made again when the file changes. Previews exist for PDFs only.

**Scrolling through the paper.** Move the pointer from the tab onto the preview and scroll with the mouse wheel through all pages, as in the reader. A page number stands in the lower left corner. With **Enlarge when scrolling** (advanced), the preview grows after a few lines.

**Your own preview.** Right-click the tab of an open PDF and choose **Set Preview…**. Draw a frame over the part of the page that the tab should show, for example a figure; the mouse wheel turns the pages, Esc cancels. **Reset Preview** returns to the default.

## Tab overview

The button at the right end of the tab bar (or at the left, before the library tab) has two parts: the stack opens the action menu, the number with its arrow opens the list of all tabs. Zotero's own “List all tabs” and its shortcut open the list of Better Tabs.

**The list** shows all tabs in their order, with groups as headings. Click a tab to select it. Mark several tabs (Ctrl/Cmd-click, Shift-click, Space) to group or close them together.

**Search.** Type into the search field. The magnifier opens the choice of what to search:

| Search in | Finds |
|---|---|
| Tab Labels | The label of the tab (default) |
| Title, Creator, Year | These fields of the item |
| All Fields & Tags | Every field and tag of the item |
| Annotations & Notes | The text, comments and tags of annotations and notes |
| Text of the Documents | The full text, if Zotero has indexed it |
| Everything | All of the above |

Hits in the label are highlighted; tabs whose hit lies only in their fields are marked as a whole. Tabs without a hit are hidden in the list and in the tab bar until the search is cleared.

**Sort** (next to the search field): by title, author, year, last used, the order of opening or the number of annotations, ascending or descending. Groups stay at their place and are sorted inside; pinned tabs stay. **Remove Sorting** restores the order before the first sorting. Sorting can be undone.

**Filter** (next to the search field): hide tabs by group, collection, number of annotations, item type or tag (of items, annotations and notes). Within one kind, a tab must match one of the choices; across kinds, all of them. The selected tab stays visible. A dot on the button shows an active filter, which lasts until Zotero restarts.

**Reading time and rankings** (advanced, **Pop-ups → Tab Overview**). With [Ethereal Style](https://github.com/MuiseDestiny/zotero-style), tabs can be sorted and filtered by reading time; with Publication Rankings, by the rankings of its column (for example SJR quartiles, VHB or FT50).

**Action menu** (click on the stack): collapse or expand all groups, **Group Tabs By ▸** collection, subcollection, the tag most open tabs share (**Most Shared Tag**) or item type (only tabs that are neither grouped nor pinned; a group of the same name takes them in), dissolve all groups, sort, unload inactive tabs, move all document windows to the main window, close all tabs (except pinned ones; undo reopens them with their groups), **Recently Closed ▸**, **Open Saved Group ▸**, **Open Workspace ▸**, **Save Workspace…** and **Settings…**.

**Workspaces** keep all open tabs with their groups, order and pins under a name. Opening a workspace adds its tabs to the open ones; groups of the same name are merged. Workspaces appear in the list below the open tabs; their context menu opens, updates, renames or deletes them.

**Search field in the tab bar** (off by default, **Pop-ups → Tab Overview → Search field can be pulled out**). Drag the search field out of the button; it then stays in the tab bar, and typing opens the list below it.

## Documents in windows

This function is off by default (**Tabs → Windows**).

- **Drag a tab out:** drop a tab outside the window, or well below the tab bar. Its paper opens in a window of its own at the drop point, at the same page. Marked tabs and whole groups go together; pinned tabs stay.
- **Zotero 10:** document windows get the tab bar of Better Tabs, with the same labels, size and tooltips. Drag a tab onto it to join the windows into a window group: the windows share place and size, and only the selected one is visible. Ctrl+Tab and Ctrl+PageDown switch, Ctrl/Cmd+W closes one paper, the close button of the window closes the group. The context menu of a tab moves it back to the main window or into a new window. Window groups are kept after a restart.
- **Zotero 11:** a tab dragged out opens a new main window, which has the tab bar of Better Tabs. Tabs move between windows by dragging.
- **Back:** drag a tab from a document window onto the main tab bar, or choose **Move All Document Windows to the Main Window** in the action menu.

## Collections and automatic grouping

**Open a collection.** The context menu of a collection has **Open All** and **Open as Group**. For each item, Better Tabs opens the best attachment (PDF, EPUB, web page). It asks first when there are more than 20 documents; subcollections can be included (both advanced, **General → Menus**). **Open as Group** names the group after the collection.

**Automatic grouping** (off by default, **Groups → Automatic Grouping**). Tabs you open join a group of their collection (the top collection or the direct one), of the first matching tag from a list you choose, or, with Better Annotations, of their color profile or of the label used most in their annotations. Only tabs opened after Zotero started and not yet in a group are grouped; groups you made yourself stay as they are.

**Save as Collection.** The group menu saves the items of a group as a new collection.

## Undo and recently closed tabs

Every change to groups and pins can be undone: press Ctrl+Z (macOS: Cmd+Z) outside a text field, or choose **Undo** in the context menu of a tab. In the reader, Better Tabs weighs its own last change against the reader's last change to annotations and undoes the later one. In Zotero 11, the steps of Better Tabs also appear in **Edit → Undo**. Ctrl/Cmd+Z also reopens a tab you just closed, in its group. Better Tabs keeps 30 steps by default (**General → Undo**, advanced).

**Recently closed** (action menu): the last 20 closed tabs and groups, with their labels and tooltips. A click reopens them at the page where you left them, groups with their name and color. The list lasts until Zotero restarts.

## Keyboard shortcuts

All shortcuts can be changed under **General → Keyboard Shortcuts**: click a shortcut to record a new one, × removes it, ↺ returns to the default. A notice appears when Zotero or Better Tabs already uses a combination. Shortcuts follow the keyboard layout (the letter on the key, not its position). The menus of Better Tabs show them, as Zotero's menus do.

| Action | Default (Windows, Linux) | Default (macOS) |
|---|---|---|
| Search tabs | Ctrl+Shift+E | Cmd+Shift+E |
| Collapse/expand the group of the tab | Ctrl+Shift+U | Cmd+Shift+U |
| Collapse/expand all groups | Ctrl+Shift+J | Cmd+Shift+J |
| Go to the next group | Ctrl+Alt+→ | Cmd+Alt+PageDown |
| Go to the previous group | Ctrl+Alt+← | Cmd+Alt+PageUp |
| Collapse all groups | Ctrl+Alt+↑ | Cmd+Alt+↑ or Cmd+Alt+Home |
| Expand all groups | Ctrl+Alt+↓ | Cmd+Alt+↓ or Cmd+Alt+End |
| Undo the last change to groups | Ctrl+Z | Cmd+Z |
| New group, remove from group, pin or unpin, dissolve all groups, reopen the last closed tab, save a workspace, unload inactive tabs, move all windows back, close all tabs | none | none |

Where Zotero already uses a default (as with Cmd+Alt+arrows for its tabs on macOS), Better Tabs takes the next candidate in the list. Ctrl/Cmd+Z works only outside text fields and only while there is something to undo, so that undo in text fields stays as it is.

## The settings

Open **Edit → Settings** (macOS: **Zotero → Settings**) and choose **Better Tabs**, or use **View → Better Tabs Settings…** or **Settings…** in the action menu.

- **Header:** version, **Check for Updates**, the language of Better Tabs and the switch **Advanced settings**. While the switch is off, fine values and rare variants are hidden; a hidden value that differs from its default keeps working, and a dot on the switch and on the card shows it.
- **Pages:** Tabs, Groups, Pop-ups, General and About. Each card is one function; the switch in its head turns it on and off and keeps its values.
- **Preview of the tab bar:** at the top of the pages Tabs, Groups, Pop-ups and General. It shows every change at once and moves like the tab bar: group tabs collapse, pinned elements unfold. Point at an element to see which cards change it; a click leads to the first one. In lists of choices, the entry under the pointer appears in the preview.
- **Reset:** ↺ in the head of a card returns its values to their defaults; **Reset This Tab to Defaults…** at the end of a page and **Reset All Settings…** under General reset more.

## Settings: Tabs

### Labels

| Option | Default | |
|---|---|---|
| Label | Authors and Year | Authors and Year, As in Zotero, Parts |
| Parts | Year, Title | With **Parts**: authors, year, title, short title, publication, in your order |
| Separator *(advanced)* | · | ·, –, comma or space between parts |
| Authors | Short | Short: “et al.” from three authors; long: all authors |
| Icon | Item Type | Item type of the parent item, document type (PDF, EPUB, snapshot) or none |

### Size and Shape

| Option | Default | |
|---|---|---|
| Tab bar size | Normal | Small, normal, large: text, height of the tabs and size of the buttons together |
| Width | Flexible | Flexible, or Range with a smallest and a largest width (100 and 200 px by default; slider 60–300 px, fields 40–600 px) |
| Two lines | off | Two lines of text with slightly smaller letters |
| Outline tabs | off | A gray frame around each tab; width 1–3 px and opacity 5–100 % *(advanced)* |
| Shadow of the selected tab | on | |

### Layout

| Option | Default | |
|---|---|---|
| Tabs | Left | Tabs aligned left or right; the library tab stays left |
| Position of pinned tabs *(advanced)* | Left | |
| Separator after the library tab *(advanced)* | off | |
| Separator between library tab and pinned tabs *(advanced)* | off | Only while pinned tabs stand at the front |
| Separator after the pinned tabs | on | |

### Pinned Tabs

| Option | Default | |
|---|---|---|
| Card switch | on | |
| Unfold on hover | Push | Push, Overlay, Off |

### Windows

| Option | Default | |
|---|---|---|
| Card switch | off | |
| Dragging out opens a window | on | See [Documents in windows](#documents-in-windows) |
| Tab bar in document windows | on | Zotero 10 |

### Reading Progress *(advanced)*

| Option | Default | |
|---|---|---|
| Card switch | off | |
| Display | Bar | Bar from the start, dot at the reading position, the visible section, or tinting the whole tab |
| Tint | Progress | With “Tint the tab”: up to the reading position, or the visible section |
| Position | Top | Top or bottom of the tab |
| Thickness | 2 px | 1–3 px |
| Background line | on | |
| Color | Accent color | Accent color, gray or a color of your own |
| Opacity | 100 % | 10–100 % |
| Minimum size | 6 px | 2–40 px, so that long documents stay visible |

## Settings: Groups

### Groups

| Option | Default | |
|---|---|---|
| Card switch | on | Groups on or off |
| Group by dragging | on | Dropping a tab on the middle of another one forms a group |
| Show a tab of a collapsed group beside it | on | Otherwise the group expands |
| Close button when resting on a group tab | on | Also on pinned tabs and groups; delay under General |
| Ask first | on | |

### Look

| Option | Default | |
|---|---|---|
| Group tab | Light fill | None, Dot, Bar on the left, Bar below, Border inside, Light fill, Fill; *advanced:* Square, Border outside, Glow, Colored group icon, Colored text |
| Tabs of the group | Continuous line | None, Dot, Bar on the left, Bar below, Continuous line, Border inside, Light fill; *advanced:* Square, Border outside, Continuous border, Fill, Area behind the group, Glow, Colored document icon, Colored text, Colored selected tab, Joined tabs |
| Group tab, collapsed *(advanced)* | Same as expanded | Or one of the marks above |
| Strength *(advanced)* | 2 px | Five steps from 1 to 3 px |
| Opacity *(advanced)* | 100 % | 10–100 % |
| Space between groups *(advanced)* | off | |
| Icon | Stack | Stack, Tabs, Layers, Grid, Folder, Off |
| Color palette | Better Tabs | Better Tabs, Pastel, Pastel Bold, Neon, Strong, Muted, Earth, Custom (up to eight colors of your own) |
| Number of tabs | Off | Off, after the name, as a badge |
| Tab shown alone | Like the group | How a tab of a collapsed group beside its group tab shows its group: like the group, border, light fill, bar below |

### Pinned Groups

| Option | Default | |
|---|---|---|
| Shows | Icon | A square (icon) or a tab with the name |
| Icon *(advanced)* | Group icon | Group icon, initial, number of tabs, nothing |
| Highlight with an open tab | Ring | Ring, stronger fill, bar below, none |
| Unfold on hover | Push | Push, Overlay, Off |
| Number when unfolding | off | |

### Automatic Grouping

| Option | Default | |
|---|---|---|
| Card switch | off | |
| Group by | Collection | Collection, Subcollection, Chosen tags; with Better Annotations also its profile or label |
| Tags | empty | With **Chosen tags**: the tags in order; the first match wins |

### Saved Groups

| Option | Default | |
|---|---|---|
| Card switch | off | |
| Save when closing | on | **Close Group** saves the group |

## Settings: Pop-ups

### Tooltip

| Option | Default | |
|---|---|---|
| Card switch | on | |
| Show | Better Tabs | The tooltip of Better Tabs or Zotero's |
| Line 1 (bold) | Title | Parts: authors, year, title, short title, publication, citation |
| Line 2 | Authors, Year, Publication | |
| With the tooltip *(advanced)* | on | The preview appears together with the tooltip |
| Authors *(advanced)* | Long | |

### Preview

| Option | Default | |
|---|---|---|
| Card switch | on | |
| Size | Part | Part of the first page from the title on, or the whole page |
| Width and height of the part *(advanced)* | 360 × 180 px | Width 160–560 px, height 80–600 px |
| Width of the whole page *(advanced)* | 260 px | 160–560 px |
| Scroll through the document in the preview | on | |
| Page number *(advanced)* | on | |
| Enlarge when scrolling *(advanced)* | Off | Off, 1.5×, 2×, 3×; at most 90 % of the window |

### Vertical Tabs

The list of a collapsed or pinned group.

| Option | Default | |
|---|---|---|
| Card switch | on | |
| Size | Normal | Small or normal |
| Width *(advanced)* | Fit | Fit (180–480 px) or Fixed (280 px by default; also by dragging the right edge of the list) |
| Many tabs *(advanced)* | Scroll | Scroll or columns |
| Tooltips in the list *(advanced)* | on | |

### Tab Overview

| Option | Default | |
|---|---|---|
| Card switch | on | Off: Zotero's button for the list of tabs |
| Position | Right | Right, or left before the library tab |
| Width *(advanced)* | 380 px | 300–720 px; also by dragging the free edge of the list |
| Search field can be pulled out | off | |
| Search field pulled out, its width *(advanced)* | on, 180 px | 170–300 px |
| Search in | Tab Labels | See [Tab overview](#tab-overview) |
| Sort and filter by reading time *(advanced)* | off | Needs Ethereal Style |
| Sort and filter by ranking *(advanced)* | off | Needs Publication Rankings |

### Library Tab

| Option | Default | |
|---|---|---|
| Shape | Tab | Tab or square |
| Width *(advanced)* | Flexible | Flexible, Fixed (180 px by default; also by dragging its right edge), Fit |
| Path of the collection | on | |
| Unfold on hover | Push | Push, Overlay, Off |

## Settings: General

### Colors *(advanced)*

| Option | Default | |
|---|---|---|
| Accent color | Zotero Blue | Zotero Blue, Tab Teal, Gray or a color of your own: marked tabs, the line and target while dragging, hits of the search, reading progress |
| Icons | Accent color | Color of the library icon and the stack: accent color, Zotero Blue, Tab Teal, gray or your own |

### Timing and Animations

| Option | Default | |
|---|---|---|
| Show on hover after | 250 ms | For everything that appears on hover: tooltip, preview, list of a group, unfolding (0–1000 ms) |
| A delay for each element *(advanced)* | off | Separate delays for tooltip, preview, list and unfolding |
| Hide after *(advanced)* | 250 ms | |
| Close button after | 1000 ms | 500–10 000 ms |
| Grouping while dragging after *(advanced)* | 300 ms | 100–1000 ms |
| Animations | on | Collapsing and expanding, unfolding, lists |
| Duration of animations *(advanced)* | 160 ms | 50–400 ms |
| Animate anyway | on | Also when the system asks for reduced motion; after the installation a notice appears once in that case |

### Keyboard Shortcuts

Card switch on. See [Keyboard shortcuts](#keyboard-shortcuts).

### Menus

Every entry that Better Tabs adds to Zotero's menus can be switched off; all are on by default. A separator disappears with the last entry of its part.

| Menu | Entries |
|---|---|
| Context menu of a tab | Pin / unpin tab, New group with this tab, Add to group ▸, Remove from group, Close marked tabs, Undo, Set / reset preview |
| Context menu of a collection | Open all, Open as group; *advanced:* Include subcollections (off), Ask from (documents) (20) |
| Menu View | Better Tabs actions ▸, Better Tabs settings… |

### Undo

Card switch on; *advanced:* Steps (30).

### Tab Bar of Better Tabs

| Option | Default | |
|---|---|---|
| Card switch | on | Off: Zotero's tab bar, also after a restart; groups and pins are kept |
| On/off button in the tab bar | off | A button with the power symbol at the right edge of the tab bar, which switches to Zotero's tab bar at once |

### Backup

**Export…** saves all settings of Better Tabs, including the keyboard shortcuts, in a JSON file. **Import…** loads such a file and replaces the settings on this computer. Groups, pinned tabs and workspaces are not part of the file.

### Reset

**Reset All Settings…** returns every setting of Better Tabs to its default. Groups, pinned tabs, saved groups and workspaces stay.

## Settings: About

A description of Better Tabs with its version, the supported Zotero versions and the license; the other plugins of the family Better for Zotero; links to this documentation, the release notes, the bug report and feature request forms and the source code; the credits; and the folder of the data with **Show Folder**.

## Updates

Zotero checks for new versions of its plugins and installs them, if automatic updates are on (**Tools → Plugins**, gear icon). **Check for Updates** in the header of the settings starts a check at once; a badge shows when a new version is ready or a check failed.

## Languages

English, German, Spanish, French, Italian, Japanese, Polish, Portuguese (Brazil), Russian, Simplified Chinese and Traditional Chinese. Better Tabs follows Zotero's language, or the language you choose in the header of the settings. The short citations use the joining word, “et al.” and “n.d.” of the language. The translations are made by Claude and not yet checked by native speakers; corrections are welcome ([how to](../CONTRIBUTING.md#translations)).

## Data and privacy

Better Tabs keeps its data in the folder `better-tabs` in your Zotero data directory (**About → Data and Storage → Show Folder**):

| File | Content |
|---|---|
| `settings.json` | The settings that differ from their defaults |
| `groups.json` | Groups, pinned tabs, saved groups, workspaces and window groups, bound to the items by library and item key |
| `previews/` | Pictures of the previews, made again when a file changes |
| `settings.json.bak` | A copy made before a change of the data format |

Zotero's database is not changed, except when you save a group as a collection. The folder stays when you uninstall the plugin, so that a later installation finds your groups and settings again; delete it by hand if you do not need it. Groups and settings are not synced by Zotero; use **General → Backup** to move the settings.

Better Tabs sends no data anywhere. The only network access is Zotero's own update check for plugins. Reading time and rankings come from the other plugins on your computer.

## Troubleshooting

**The tab bar looks wrong or does not react.** Turn off **General → Tab Bar of Better Tabs**: Zotero's tab bar returns at once. Then [report the problem](https://github.com/CorsiQa/zotero-better-tabs/issues/new?template=bug_report.yml) with the debug output: **Help → Debug Output Logging → Enable**, repeat the problem, then **View Output** and copy the lines that start with `[BetterTabs]`.

**Another plugin changes the tabs.** Zotero Tab Groups and the tab functions of the Pro version of Ethereal Style change the same tab bar. Better Tabs shows a notice once and at the top of its settings. Disable Zotero Tab Groups under **Tools → Plugins**; in Ethereal Style, turn off its tab functions and check its custom styles.

**A preview is empty or old.** Previews exist for PDFs only. Right-click the tab and choose **Reset Preview**; the picture is made again from the file.

**A group is gone after a restart.** A group lives as long as one of its papers is open. Use **Saved Groups** or workspaces to keep groups whose tabs you close.

**Animations are missing.** If the system asks for reduced motion, Better Tabs animates only with **Animate anyway** (on by default) under **General → Timing and Animations**.
