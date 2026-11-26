# Changelog

All notable changes to Better Tabs are listed here.
The project uses [Semantic Versioning](https://semver.org/).

## Unreleased

Changes for the next release are collected here. The section is renamed to the version number when the release is published.

### New
- **Project scaffold:** plugin manifest for Zotero 10 and 11, bootstrap, settings store (`settings.json` in the Zotero data directory), English and German translations, Fluent file for menus, build and release scripts.
- **Settings page** in the style of Better Annotations with the tabs Tabs, Groups, Pop-ups, General and About. All functions of the roadmap have their cards and defaults already; cards of functions that have no effect yet are marked “Planned” with their roadmap ID.
- **Live preview** of the tab bar on the tabs Tabs, Groups and Vertical Tabs: labels, widths, text size, library tab, icon, two lines, alignment, separators, pinned tabs and groups, group styles collapsed and expanded, member tabs, counts, palettes and the vertical list of a collapsed group.
- **Labels:** formatting of tab labels from parts (authors, year, title, short title, publication) or as an APA 7 citation (“Authors and Year”); used by the preview now.
- **Design tokens** (`content/design-tokens.js`) generated from the family design system “Better for Zotero” by `scripts/sync-design-tokens.mjs`; signature color Tab Teal.
- **Conflict notice** for Ethereal Style and Zotero Tab Groups, recognized by ID or name; the IDs of all active plugins are written to the debug output.
- **Tab bar of Better Tabs:** its own tab bar in Zotero's look replaces Zotero's tab bar in the main window. Selecting, closing (also with the middle button), Zotero's context menu, scrolling with arrows and wheel, moving tabs by dragging with a drop line, keyboard navigation and the read-aloud button work as in Zotero. Zotero's own tab bar stays hidden and returns at once with the button with the power symbol at the right edge. The choice is kept after a restart; the tab bar of Better Tabs is turned on again under General. After repeated errors the plugin switches back to Zotero's tab bar by itself.
- **Tab settings now in effect:** labels (as in Zotero, parts with a bold “·” separator, or a narrative APA 7 citation, short with “et al.” from three authors or long with all authors), minimum and maximum width, icon of the document type, two lines with slightly smaller text, alignment to the right, line after the library tab.
- **Smoother scrolling** of the tab bar with the wheel and the arrows.
- **Groups:** “New Group with This Tab”, “Add to Group ▸” and “Remove from Group” in the context menu of a tab (Zotero 8 and later). A group appears as a group tab with name, color and number of tabs; a click collapses or expands it, a right-click opens a menu with Collapse/Expand, Rename…, Color, Ungroup, Close Group and Undo. The tabs of a group always stand together. Group tab and member tabs follow the style settings (surface, marker, member style, count). Selecting a tab in a collapsed group expands it; collapsing the group of the selected tab selects a neighbor.
- **Groups are kept** in `groups.json` in the Zotero data directory, bound to the items of the tabs, so that tab bar and groups are the same after a restart. Every change to groups can be undone (30 steps by default); undoing “Close Group” reopens its tabs.
- **Dragging and groups:** a tab dropped between two tabs of a group joins it; a tab dragged out of its group leaves it.
- **Library tab:** flexible width that follows its content within fixed limits, also when the tab bar is full (larger while the path is shown), a fixed width, or fitting the label; Zotero's icon of the selected library or collection; optional path of the collection (library › collection › subcollection); or a square button that briefly expands on hover and shows the label.
- **Text size** of the tabs (small, normal, large), which also sets the height of the tab bar.
- **Full title at once on hover** (default on), with authors, year and publication, instead of the browser tooltip.
- **Reset to defaults** per card (↺ in the card head, shown when a value differs) and per settings tab.
- **One slider with two handles** for the minimum and maximum width of the tabs (60–300 px); the number fields allow 40–600 px.
- **Button with the open tabs:** shows the number of open documents at the right edge (or left, before the library tab) and opens a list of all tabs in their order, with the groups as headings and a search field. Tabs can be marked in the list and put into a new or existing group or closed together. It replaces Zotero's “List All Tabs” by default; Zotero's shortcut for that list opens it; Zotero's button can take its place instead.
- **Group panel:** a right-click on a group tab makes its name editable in the tab and opens a panel in the style of Zotero's menus, like Chrome's group editor: the eight colors of the palette as rounded squares with a check mark, a gradient square with “+” for a custom color (with palette choice and recently used colors below the picker), then Collapse/Expand, Ungroup, Close Group, Save as Collection and Undo. The panel also opens for a new group.
- **Save a group as a collection** with the items of its open tabs.
- **Dragging with a visible target:** a line shows where a tab lands, an outline in the group color which group it joins; the middle of a tab lights up with a “+” after the waiting time and groups both tabs. The edge belongs to the tab under the pointer, so a tab can go to the start or end of a group or out of it. Whole groups can be dragged.
- **Marking several tabs** with Ctrl/Cmd+click and Shift+click; marked tabs are dragged, grouped and closed together.
- **Keyboard shortcuts** under General: all actions are listed, shortcuts can be recorded, removed and reset, and shortcuts already used by Zotero or Better Tabs are pointed out. Defaults: search tabs Ctrl/Cmd+Shift+E, collapse/expand the group Ctrl/Cmd+Shift+U.
- **Export and import of the settings** under General.
- **Tooltip settings:** Better Tabs' tooltip or Zotero's, each with two lines of freely chosen parts and short or long author lists.
- **Preview in the settings:** hovering over an element shows which cards change it; a click goes there.
- **Encapsulation of Zotero's tab interfaces** (`content/tabs-api.js`) with detection of the functions of Zotero 10 and 11.
- **Pinning:** tabs and whole groups can be pinned from the context menu, the group panel, a shortcut or by dragging them into the pinned area; dragging them out unpins them. Pinned items are rounded squares in the order of pinning and can be reordered by dragging. A pinned group shows its initial and its name on hover, or its name; a click opens its tabs as a list. Pinned items stay at the start (or the end) of the tab bar, optionally behind a line, and Zotero's own tab order follows them.
- **Vertical list of a group:** hovering over a collapsed group opens its tabs as a vertical list below it (delay, width and size can be set; many tabs scroll or form columns). Tabs in the list can be selected, closed, opened in Zotero's context menu and dragged within the list, into the tab bar or into other groups.
- **Accent color** for highlights outside groups (marked tabs, drop line, drop target): Tab Teal by default, Zotero blue or a custom color.
- **Groups set apart:** space between groups (default on).
- **Shortcuts:** one shortcut collapses or expands all groups (Ctrl/Cmd+Shift+J); new action “Pin/unpin tab”.
- **Group markings rebuilt:** one choice for the group tab and one for the tabs of a group, instead of surface and marker. New styles: bar below inside the tab, continuous border, continuous fill, outer glow, folder icon in the group color, and three styles to try out (text in the group color, selected tab in the group color, joined tabs). The collapsed group tab looks like the expanded one unless a different look is switched on.
- **Strength and opacity:** strength from 1 to 10 (bars and borders always equally thick, 0.5 px per step), opacity from 10 to 100 % for all markings.
- **Pinned tabs:** unfold to their normal size on hover (with the tooltip); pinned groups unfold to their group tab and show their tabs at the same time. Pinned group squares show a folder icon (default), the initial or nothing. Without document icons, pinned tabs show a gray square.
- **Duration of animations** in the card Groups; collapsing and expanding groups is animated more clearly.
- The accent color can be chosen with the plugin's color picker.
- **Preview on hover** (PDF): a part of the first real page with title and authors, below the tab (inside Better Tabs' tooltip) and beside the rows of the vertical list. Publisher cover pages are skipped. Width with a slider; previews are made ahead of time and kept on disk.
- **Set Preview…** in the context menu of a PDF tab: draw a frame over the document to choose the part yourself; **Reset Preview** goes back to the automatic one.
- **Sorting** beside the search field of the tab list: title, author, year, recently used, order of opening, ascending or descending. Groups keep their place and are sorted inside; the sorting can be undone.
- **Filtering** beside the search field: hides tabs in the tab bar by type, group, collection, tag or the search text; a dot on the button shows an active filter.
- **Saved groups:** save a group from its menu (and, by default, when closing it), open it again from the top of the tab list, update, rename or delete it there.
- Pinned tabs: unfolding pushes the other tabs aside or covers them (setting); the number of tabs can be hidden when a group unfolds; the square of a pinned group can show its number of tabs.
- Line between the library tab and the pinned tabs (off by default); without pinned tabs only the line after the library tab applies.
- “Animate anyway”, shown when the system asks for reduced motion (on Windows: animation effects off), which until now switched off all animations of Better Tabs.

- **Open collections:** “Open All” and “Open as Group” in the context menu of a collection (best attachment of each item, subcollections optional, a question above a limit); a new group takes the collection's name, ready to be changed.
- **Automatic grouping** by collection, subcollection, chosen tags, or the profile or label of Better Annotations, for tabs opened after the start that are not in a group yet.
- Tooltip: delay of its own; the preview can appear together with it; tooltip beside the rows of the vertical list (switchable).
- Preview on hover: whole page by default, or a part from the title down in a width and height of one's own.
- **Tabs into windows:** a tab dragged out of the tab bar and dropped outside the window or well below the tab bar opens in a window of its own at that place, at the same reading position (switch under Tabs → Windows, off by default). Marked tabs and whole groups go together; pinned tabs stay. Zotero 10 opens a document window per document, Zotero 11 one new main window.
- **Tab bar in document windows** (Zotero 10, off by default): document windows get a tab bar in the look of the main one. Dragging a tab onto it couples windows into a window group: its windows share place and size, only the selected one is visible and the others are hidden. A click on a tab switches, Ctrl+Tab and Ctrl+PageDown/PageUp go through the documents, Ctrl/Cmd+W closes one document, the close button of the window closes the group. Tabs of the main window can be dragged onto it as well. Window groups are kept after a restart. In Zotero 11 tabs move between main windows by dragging.
- **Back to the main window:** a tab dragged from a document window onto the tab bar of the main window opens there, at the drop point and in the group it lands in, and its window closes; also “Move to Main Window” in the context menu of a tab in a document window.
- **Library tab snaps:** dragged narrower than its smallest width, the library tab snaps to a square; a square dragged wider snaps back to a tab with a fixed width.
- **Actions for all tabs:** a click on the button with the open tabs opens a menu: collapse or expand all groups, group tabs by collection, subcollection, most shared tag or item type, dissolve all groups, sort, unload inactive tabs, move all document windows to the main window, close all tabs. The list of open tabs now opens on hover and closes when the pointer leaves it, unless it is in use.
- **Icons:** one setting for the icon of the tabs (item type, document, none). New setting for the color of the library icon and of the new stack on the button: Zotero blue, Tab Teal or gray.
- **Unfold on hover** of the square library tab moved to “Pop-ups”, next to pinned tabs; the square always shows the whole path.
- **Tooltip and preview together by default:** the tooltip appears at once with a frame in the size of the preview; the picture fades in when it is ready.
- **Search field pulled out of the button** (advanced, off by default): the button with the open tabs gets a search field in the tab bar. Its free edge snaps the field out, changes its width (140–300 px) or snaps it back in. Without focus it has the color of the tab bar, with the cursor in it the color of the selected library tab and a blue ring. Typing, or hovering the button, opens the list out of the field (animated, at least wide enough for the smallest field and the buttons), with the number of tabs beside the filter; closing shrinks it back. Snapping out and in is animated and needs a third of the smallest width.
- Filter by item type (journal article, preprint, report, conference paper, book/book section); groups hidden by a filter are grayed out in the list.
- Width of the library tab and of the list of open tabs by dragging their edge; width of the list as a setting.
- The square library tab pushes the other tabs aside or covers them (setting).
- Tabs show the icon of their item type instead of the file type (switchable).

- Sort the tabs by number of annotations, by reading time (from the plugin Ethereal Style) and by ranking (from the plugin Publication Rankings, one entry per ranking database); filter by the same. Without the plugins these entries are grayed out with a note.
- Group icon (stack, tabs, layers, grid or folder) before the name of a group tab, in the square of a pinned group and in its unfolded tab; the group tab can show it or not.
- Group marking “Border outside”, thinner than the border inside (now “Border inside”).
- Palette “Custom”: up to eight colors of one's own from the color picker; free places show as gray fields with “+” in the settings and in the group menu.
- Preview on hover: the whole page also has a width of its own.
- Choice between Better Tabs' button with the open tabs and Zotero's “List All Tabs”.
- Outline of the pinned group that holds the selected tab, as an option (off by default).
- “Remove Sorting” in the sort menu returns to the order before the first sorting.
- Sorting and filtering by reading time and by ranking are switched on in the card “Button with open tabs” (off by default).
- Tags and rankings in the filter menu take one line each until opened; tags open with a search field and the eight most frequent tags.
- A bin after the last place deletes the custom palette; the default palette is chosen again.
- Width of the vertical list: “Fit” (the longest tab with its close button, up to 480 px, default) or “Fixed”; dragging the right edge of the list sets a fixed width.
- **Search scope** of the list of open tabs, chosen like in Zotero's search field by clicking the magnifier: tab label (default), title/creator/year, all fields and tags, annotations and notes with their tags, full-text content (Zotero's index), or everything. Matches in the label are highlighted in the accent color; a match only in the item's fields highlights the whole tab; tabs without a match are hidden.
- **Filter by tags of annotations and notes:** the “Tag” row of the filter menu opens a side menu with item tags, annotation tags and note tags.
- **Workspaces:** save all open tabs with their groups, order and pins under a name, and open, update, rename or delete them from their own section in the list of open tabs or from the action menu.
- **Recently closed:** the last 20 closed tabs and groups can be reopened from the action menu or with a shortcut, at the same reading position; groups keep name and color.
- **Reading progress** (advanced, off by default) in its own card: a bar, a dot, the visible part of the document on the line, or a tint of the whole tab (progress or visible part); top or bottom, gray track optional, accent or custom color, opacity, smallest size of the visible part. Also in the vertical list and in the preview of the settings.
- **Close button after resting** on a group tab, a pinned tab or a pinned group: after 3 s (adjustable) Zotero's close button of tabs appears at the place of the icon, centered in pinned squares. A question before closing points to undo, “Recently closed” and the settings and offers “Don't ask again”. Settings in the new subsection of the card Groups.
- **Ctrl/Cmd+Z** undoes the last change to groups and pins, outside text fields.
- The list opened from the search field in the tab bar can be resized at its free edge.
- **Action menu:** entries for recently closed items, saved groups and workspaces; shortcuts are shown on the right as in Zotero's menus.
- **New shortcuts** for collapsing all, expanding all, ungrouping all, reopening, saving a workspace, unloading inactive tabs, moving all to the main window and closing all tabs. Switching between groups and collapsing or expanding all have defaults (Ctrl/Cmd+Alt+arrows, or the first alternative not used by Zotero).
- **Dragging a tab out of the window** shows a normal pointer and a hint “Open in new window” instead of a forbidden sign.
- **Button with the open tabs in two parts:** a click on the number with the arrow opens the list, a click on the stack opens the actions; hovering no longer opens the list. Button and pulled-out search field have the color of Zotero's buttons (see “Changed” for the details), and clicking, the cursor in the field or an open list does not change it. The magnifier shows a gray box on hover again, with the same distance to all edges. The list opened from the search field shows both parts of the button beside the filter (the number closes the list), and its smallest width includes them.
- **Undo in Zotero 11:** the steps of Better Tabs join Zotero's undo history (Edit → Undo names them, e.g. “Undo Close Group”), in order with Zotero's own steps.
- **Recently closed** entries look and are named as their tabs were (label format and icon of the item type) and show the tooltip, with the preview if it is on; entries with several tabs list them in the tooltip.

- **Gray frame around the tabs** (optional): in Zotero's hover color of a tab; width and strength are advanced settings. Group markings that use the edge of a tab replace it.
- **Show advanced settings:** a switch in the header of the settings page. Without it, only the basic settings are shown; a hidden setting that differs from its default stays visible and is marked, and each card links to its further settings.
- **Scroll through the document in the preview** (optional): the pointer can move onto the preview, and the wheel scrolls through all pages, one below the other as in the reader, with the page number below left.
- **Menus:** the action menu ends with “Settings…”; Zotero's menu View has “Better Tabs Actions ▸” and “Better Tabs Settings…” below “Show Tabs Menu”.
- Zotero's settings window opens wide enough for the whole page of Better Tabs and at least two thirds of the screen high.
### Changed
- Saved groups and workspaces are listed below the open tabs in the list.
- “Tab label” stands first in the menu of the search scope, set apart by a separator.
- **Settings page reorganized:** the tabs are now Tabs, Groups, Pop-ups, General and About. Library tab and button with open tabs moved to Tabs; the new tab Pop-ups gathers the tooltip, the preview on hover, the vertical tabs and unfolding pinned tabs on hover (now a card of its own). Advanced is now General and holds only settings that belong to no single function. Every setting has one place: delays, durations, limits and widths moved from Advanced into the card of their function, at its end in a block “Advanced” with fine values and rare variants. All separators and the alignment of pinned tabs are under Layout; the card Behavior under Groups is now called Groups; the number of undo steps has its own card Undo.
- Every setting has a level (basic or advanced) in the schema; a later version hides advanced settings until “Show advanced settings” is turned on. `scripts/options-table.mjs` prints all settings with default and level for the roadmap.
- The settings page “Organize” is now “Buttons” (library tab, button with the open tabs and its list); saved groups and automatic grouping moved to “Groups”.
- Collapsing and expanding a group runs evenly from right to left without the group tab growing; default 160 ms, from 50 ms.
- Menus of the plugin (group menu, sort, filter, saved groups) follow Zotero's context menus: spacing, check marks and dots in the text color, separators.
- Collapsing and expanding a group works like a drawer: the tabs slide out of the group tab, the rightmost first, and the tabs after the group move along.
- The button with the open tabs is flat like a tab that is not selected and is raised on hover and while its list is open.
- The search field of the tab list shows the focus ring around the whole field again.
- The card that the preview leads to lights up once and fades slowly.
- Pinned tabs and groups push the other tabs aside when they unfold on hover, instead of covering them.
- The button with the open tabs, the library tab and the power button have the height of the tabs at every text size.
- Search field of the tab list: magnifier and text inside one frame with Zotero's focus ring; the text field has no look of its own.
- Settings: the card “List of a Collapsed Group” is now “Vertical Tabs”; the card “Library Tab” moved to the page “Organize”, which now has the preview; no “ms” after the duration of animations.
- The preview moves like the tab bar: a click on a group tab collapses or expands it with the same animation, a pinned group unfolds and shows its list on hover.
- Eight group colors instead of nine: gray is gone because a gray group is hard to tell from an ungrouped tab. Existing gray groups become blue.
- Marked tabs have a 1.5 px outline at their outer edge.
- The drop line is thinner and joins its wedge; the outline of a target group is finer; indicators are drawn at most once per frame.
- Button with the open tabs: flat like the power button, number centered in regular weight, “xD” above 50 tabs; its list and search field look like Zotero's.
- Group panel: menu items and colors as in Zotero's menus; the name is edited directly in the group tab without a text field look. Badge with the number of tabs centered, smaller, in muted text, scaling with the text size.
- Icon size follows the text size.
- Settings: compacter card heads and rows, reset icon without layout shift, explanations moved into info tooltips, shortcut rows with one button and ×, the preview uses Zotero's icons and is no longer true to size.
- Settings: cards ordered by relevance; the page “Vertical Tabs” is merged into “Groups”; accent color and animation duration moved to “Advanced”. The preview is built from the real tab bar and looks exactly like it, including its gray background; it shows the vertical list when you hover the collapsed group. A click in the preview lets the target card light up.
- Pinned tabs are set apart by a line by default.
- Group menu: opaque like Zotero's context menus, palette chosen from a list that shows the colors, gray button with “+” for a custom color. The palette menu in the settings has no explanatory text any more.
- The search field of the tab list and the name field of a group tab no longer look like a text field laid over the element.
- The button with the open tabs looks like a tab again (raised, white), with the number centered.
- Group markings never change the size of a tab; dots and squares keep their shape.

- Settings, Groups: the cards “Behavior” and “Look”; colors and number of tabs are parts of “Look”. Times have sliders; the animation lasts at most 300 ms, the other delays at most 500 ms. The preview on hover shows the part from the title down by default (300 × 150 px).
- `settings.json` only keeps values that differ from the default, so that new defaults reach everyone who has not changed the value. Older files are rewritten once (the old one stays as `settings.json.bak`).
- Tooltip and preview appear together in their final size when “Show the preview together with the tooltip” is on.
- The selected tab of a group with “Filled (continuous)” or “Joined tabs” is tinted in the group color instead of white. The styles marked “(test)” are regular styles now.
- Automatic grouping by most shared tags (A5) is dropped.
- Own menus match Zotero's context menus on Windows 11 more closely: gray background, 21 px rows, a thin check mark, lighter separators.
- The explanation of the sort menu is a tooltip of the sort button and the directions.
- Library tab “Flexible” shows as much of its label as fits without making the document tabs scroll; “Fit” always shows the whole label.
- The count badge is larger (it grows inwards and downwards), becomes a pill for two digits and stays above an unfolding pinned group.
- The card “Button with Open Tabs” is now called **Tab Overview**.
- Tab overview: the button is flat in the color of Zotero's buttons and gets its shadow only on hover; the gray box of each part has the size of the tools in the list (26 px); the line between the parts runs from top to bottom; in the list opened from the search field the two parts stand without a line.
- The gray box of the magnifier appears only while the pointer is over the magnifier, not over the whole field (also in the list).
- The search fields are never narrower than their placeholder “Tab label” (smallest width of the field in the tab bar 170 px).
- New defaults: the close button appears after 1000 ms (was 3000 ms), animations take 120 ms (was 160 ms), the number of tabs is not shown when a group unfolds.
- Settings preview: drawn smaller (down to 70 %) when the bar does not fit, so that no element covers another; hovering an element names every card that changes it, with the tab of the settings and the part of the card.
### Fixed
- Window groups (Zotero 10): switching to another document of a group, closing the visible one and turning off the tab bar of document windows showed no window again, because Zotero always reports a window as visible. Better Tabs now keeps track of the windows it hides itself.

- The icon of a group tab now has the same distance to the edge as the icon of a tab; the icon of an unfolding pinned tab stays where it is in the square.
- “Recently closed” showed empty entries: the titles now come from the items.
- A click on the magnifier of the search field in the tab bar opens only the menu of the search scope, not the list; the magnifier has no gray hover background.
- Menus and lists of Better Tabs scrolled although there was room up to the edge of the window.
- The list of open tabs closed after a moment when a tooltip appeared over it.
- The list opened from the search field showed a scrollbar, and its search box was narrower than the field in the tab bar.
- The group menu now closes when you click elsewhere after clicking into the name field, also in the reader.
- Settings preview: hovering a pinned group unfolds it again; more space before the library tab.
- The update status in the settings (e.g. “Check failed”) sat in the top right corner of the header and was cut off; the preview of the tab bar was shifted down. Rules of the tab bar no longer reach elements of the settings page.
- Grouping by dragging a tab onto another one no longer stutters: the waiting time also runs while the pointer rests, small movements near the middle keep the grouping, and dropping draws the tab bar once, with the tabs sliding to their new places.
- The only remaining tab in the tab bar could not be closed (no close button).
- The area behind the leftmost group was cut off on the left.
- In the settings preview, hovering the library tab laid its text over the other tabs.
- “Open All” and “Open as Group” were missing in the context menu of collections: Zotero refused the menu because of its own separator.
- Collapsing a group could expand another one when the next tab belonged to a collapsed group.
- The search field of the tab list showed no focus ring on Windows (Zotero's focus color is white there); it now uses the accent color.
- Dragging the edge of the tab list or of the library tab no longer flickers, and the list stays open afterwards.
- The group menu and the list of open tabs did not close on a click into the tab bar or the menu bar; they now close on any action outside.
- A click into the list of open tabs left the focus in its search field.
- An unfolded pinned group showed its number twice when the count was set to the badge.
- Rankings of FT50 were missing in the filter.
- **Ctrl/Cmd+Z** works with the focus in a document (reader, note editor), e.g. to reopen a closed group; in a reader, the newer change wins between Better Tabs' steps and the reader's own undo of annotations.
### Development
- **Automatic tests:** fast Node tests of the settings store (validation, migration, only changed values), the data model of the groups, undo, labels, search and shortcuts, and tests in a real Zotero with zotero-plugin-scaffold, Mocha and Chai that open PDFs and check the tab bar (groups, collapsing, pinning, closing, undo, shortcuts, labels, search) in the DOM, in `groups.json` and in `settings.json`. GitHub Actions runs them on every push on Linux with Zotero's release and beta channel, and weekly or by hand on Windows. Node and the test tools are development tools only; the `.xpi` is unchanged.
- **Automatic tests, second stage:** dragging in the tab bar (reorder, into and out of groups, grouping by resting on a tab, whole groups, marked tabs, pin and unpin) and document windows (Zotero 10: tab bar in reader windows, window groups by dragging, switching, closing, dragging back onto the main tab bar; Zotero 11: a second main window). The test runner collects garbage between tests and keeps the last log lines of Better Tabs for failed tests.
