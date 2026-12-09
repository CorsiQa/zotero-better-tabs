<div align="center">

<p><img src="docs/images/banner.png" width="100%" alt="Better Tabs for Zotero: Open everything, lose nothing. The logo and the name stand above the headline, in which the words lose nothing are drawn like a tab group: lose with a light blue fill like a group tab, and a blue line below both words. Below: Tab groups, pinned tabs, previews and a searchable tab overview for Zotero."></p>

<p>
<a href="https://github.com/CorsiQa/zotero-better-tabs/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/CorsiQa/zotero-better-tabs?include_prereleases&style=flat&label=release&color=027B6F"></a>
<a href="https://github.com/CorsiQa/zotero-better-tabs/releases"><img alt="Downloads" src="https://img.shields.io/github/downloads/CorsiQa/zotero-better-tabs/total?style=flat&label=downloads&color=2EA8E5"></a>
<a href="#compatibility"><img alt="Zotero 10 and 11" src="https://img.shields.io/badge/Zotero-10%E2%80%9311-CC2936?style=flat"></a>
<a href="#compatibility"><img alt="Tested on Zotero 10" src="https://img.shields.io/badge/tested%20on-Zotero%2010-5FB236?style=flat"></a>
<a href="#more-features"><img alt="11 languages" src="https://img.shields.io/badge/languages-11-F19837?style=flat"></a>
<a href="#license-and-credits"><img alt="License AGPL-3.0" src="https://img.shields.io/badge/license-AGPL--3.0-A28AE5?style=flat"></a>
</p>

<p>
<a href="https://github.com/CorsiQa/zotero-better-tabs/releases/latest"><img src="docs/images/buttons/download.svg" height="34" alt="Download"></a>&nbsp;
<a href="#features"><img src="docs/images/buttons/features.svg" height="34" alt="Features"></a>&nbsp;
<a href="#installation"><img src="docs/images/buttons/installation.svg" height="34" alt="Installation"></a>&nbsp;
<a href="#faq"><img src="docs/images/buttons/faq.svg" height="34" alt="FAQ"></a>&nbsp;
<a href="docs/README.md"><img src="docs/images/buttons/documentation.svg" height="34" alt="Documentation"></a>&nbsp;
<a href="docs/README.de.md"><img src="docs/images/buttons/dokumentation.svg" height="34" alt="Dokumentation (DE)"></a>
</p>

<p><img src="docs/images/overview.png" width="100%" alt="Zotero with the article Inclusive digital finance: the industry of equity crowdfunding open in the reader. The tab bar of Better Tabs starts with the library tab, which shows the path My Library › Crowdfunding, and a pinned paper as a small square. The blue group Crowdfunding holds three tabs labeled Block et al. (2021), Butticè and Vismara (2022) and Hornuf et al. (2018), joined by a blue line below them. The green group Venture capital is collapsed to its group tab. At the right end, a button shows the number of open tabs. Below the tab Block et al. (2021), a tooltip shows the title, the authors, the year and the journal, and a preview of the first page of the article."><br>
<sub>Labels with authors and year, a pinned paper, two groups and the preview of a paper that is not open yet.</sub></p>

</div>

<a name="at-a-glance"></a>

## <img src="docs/images/icons/glance.svg" width="26" height="26" align="top" alt="">&nbsp;At a glance

- 🗂️ **Tab groups** with a name and a color, which collapse with a click and keep their place after a restart.
- 📌 **Pinned tabs and groups** at the edge of the tab bar, for the papers you always need.
- 🏷️ **Labels you can read:** authors and year instead of long titles, and tabs that share the room.
- 🔍 **Tooltips and previews** of every tab, so you find a paper before you switch to it.
- 🧭 **A tab overview** to search, sort and filter all open tabs, with workspaces and recently closed tabs.
- 🆓 Free and open source, Zotero 10 and 11, 11 languages. ⏱️ [Install in a minute](#installation).

> [!NOTE]
> **Beta.** Better Tabs works in daily use, but has not yet been tested widely. Please back up your Zotero data directory before you try it and [report problems](https://github.com/CorsiQa/zotero-better-tabs/issues/new?template=bug_report.yml).

With ten papers open, Zotero's tabs shrink until their titles are cut off, and finding the right one takes several clicks. Better Tabs replaces Zotero's tab bar with one of its own in Zotero's look. Tabs show authors and year, gather in groups and can be pinned. A tooltip previews each paper, and an overview finds any open tab by its title, its authors or its content. Every function can be turned on and off on its own, and Zotero's tab bar is one switch away.

<a name="features"></a>

## <img src="docs/images/icons/features.svg" width="26" height="26" align="top" alt="">&nbsp;Features

<table>
<tr>
<td width="54%" valign="middle">

### 🗂️ Tab groups

Gather the tabs of one topic under a name and a color, and fold them away while you work on something else.

**Group by dragging.** Drop a tab onto another one, and both form a group. The context menu of a tab does the same.

**Collapse with a click.** A collapsed group takes the room of one tab. Point at it to see its tabs in a list and open one of them.

**Name and color.** A right-click on the group tab opens a menu with its name, eight colors and actions such as saving the group as a collection.

**Kept after a restart.** Groups belong to the papers, not to the tabs, so they are the same after Zotero starts again.

**Saved groups.** If you turn them on, close a group and open it again later, with all its papers.

</td>
<td width="46%" valign="middle"><img src="docs/images/feature-groups.png" width="380" alt="End of the blue group Crowdfunding with the tab Hornuf et al. (2018) on a blue line, and the green group Venture capital, collapsed to its group tab. Below the collapsed group, a list headed Venture capital shows its two tabs Capizzi et al. (2022) and Moritz et al. (2022), each with a green bar."><br>
<sub>The collapsed group Venture capital shows its tabs in a list when you point at it.</sub></td>
</tr>
</table>

<table>
<tr>
<td width="46%" valign="middle"><img src="docs/images/feature-pinned.png" width="380" alt="Left end of the tab bar: the library tab with the path My Library › Crowdfunding, a pinned paper as a small square with its document icon and the pinned group Venture capital, which has unfolded from a green square to its name while the pointer rests on it. Below it, the list of its tabs Capizzi et al. (2022) and Moritz et al. (2022). The group Crowdfunding follows."><br>
<sub>A pinned group unfolds to its name and lists its tabs when you point at it.</sub></td>
<td width="54%" valign="middle">

### 📌 Pinned tabs and groups

Keep the papers you return to all the time at the edge of the tab bar, small and always in the same place.

**Pinned tabs.** A pinned tab shrinks to a square with its icon. Drag a tab into the pinned area, or use its context menu.

**Pinned groups.** A whole group fits into one square, with its icon, its first letter or the number of its tabs.

**Unfold on hover.** Point at a pinned tab or group to see its name, and the list of its tabs for a group.

**Closing with care.** The close button of a pinned tab or group appears only when the pointer rests on it, and Better Tabs asks before it closes.

</td>
</tr>
</table>

<table>
<tr>
<td width="54%" valign="middle">

### 🔍 Tooltips and previews

See which paper a tab holds before you switch to it.

**Details at a glance.** The tooltip shows the title, the authors, the year and the journal, in the order you choose.

**Preview of the paper.** Below the details, a preview shows the beginning of the paper, from its title on. Cover pages of publishers are skipped.

**Scroll through the paper.** Move the pointer onto the preview and scroll through all its pages, without opening the tab.

**Your own preview.** Pick the part of a page that a tab should show, for example a figure.

</td>
<td width="46%" valign="middle"><img src="docs/images/feature-preview.png" width="380" alt="Tooltip below the tab Butticè and Vismara (2022): the title Inclusive digital finance: the industry of equity crowdfunding in bold, the authors, the year and The Journal of Technology Transfer, and a preview of the first page of the article from its title on."><br>
<sub>The tooltip of a tab with the beginning of its paper.</sub></td>
</tr>
</table>

<table>
<tr>
<td width="46%" valign="middle"><img src="docs/images/feature-overview.png" width="380" alt="Tab overview opened from the button with the number 6 at the end of the tab bar. The search field holds the word crowd and counts 3 of 6. Below the library path, the group Crowdfunding lists its three papers by title and author; crowd is highlighted in Equity crowdfunding in Germany. Next to the search field are the buttons for sorting and filtering."><br>
<sub>Searching for crowd finds the group Crowdfunding and its three papers.</sub></td>
<td width="54%" valign="middle">

### 🧭 Tab overview

A button at the end of the tab bar shows how many tabs are open and lists them all.

**Search.** Find a tab by its label, by title, author and year, by any field and tag, by its annotations and notes or by the text that Zotero has indexed. If you like, the search field stays in the tab bar.

**Sort and filter.** Order the tabs by title, author, year, annotations or when you last used them. Hide tabs by collection, tag, item type or number of annotations.

**Act on many tabs.** Mark several tabs to group or close them together. One menu collapses or ungroups all groups, unloads the tabs you are not reading, gives documents back from their windows and closes all tabs except the pinned ones.

**Workspaces.** Save all open tabs with their groups under a name and open them again later.

**Recently closed.** Reopen a tab or a group you closed, at the page where you left it.

</td>
</tr>
</table>

<table>
<tr>
<td width="54%" valign="middle">

### 🏷️ Labels and a tab bar that fits

Tabs that say what they hold, and a tab bar that makes room for them.

**Authors and year.** Tabs show a short citation such as Block et al. (2021), parts of your choice such as year and title, or the label of Zotero. An icon shows the item type or the kind of document.

**Tabs share the room.** Tabs grow and shrink with the room in the window. When there are too many, the tab bar scrolls instead of cutting every label short.

**Library tab with its path.** The first tab shows where you are in your library, for example My Library › Crowdfunding.

**Reading progress.** If you turn it on, a thin line in each tab shows how far you have read.

**Your look.** Choose the size of the tab bar, two lines of text and a frame around the tabs, and align the tabs left or right.

</td>
<td width="46%" valign="middle"><img src="docs/images/feature-labels.png" width="380" alt="The same two tabs three times. First labeled Block et al. (2021) and Butticè and Vismara (2022), with a thin blue line at the top of each tab for the reading progress. Then labeled with year and title, such as 2021 · The entrepreneurial finance markets. Last with Zotero's own label, the title."><br>
<sub>The same tabs labeled with authors and year, with year and title, and as in Zotero.</sub></td>
</tr>
</table>

<table>
<tr>
<td width="46%" valign="middle"><img src="docs/images/feature-collections.png" width="380" alt="Zotero's library with the collections Crowdfunding, Entrepreneurial finance and Venture capital on the left; Venture capital is selected. The tab bar shows a new green group Venture capital with the two papers of the collection."><br>
<sub>The collection Venture capital opened as a group.</sub></td>
<td width="54%" valign="middle">

### 📚 From collections to groups

Turn the order of your library into groups of tabs.

**Open a collection.** Open all papers of a collection at once, or as a group named after the collection, from its context menu.

**Group by itself.** Papers you open join a group of their collection or of one of your tags, if you turn this on.

**With Better Annotations.** If you use Better Annotations, papers can also be grouped by their color profile or by the label used most.

**Back into the library.** Save a group as a new collection with one click.

</td>
</tr>
</table>

<table>
<tr>
<td width="54%" valign="middle">

### 🪟 Documents in windows

Read two papers side by side, on one screen or two, if you turn this on.

**Drag a tab out.** Drop a tab outside the window, and its paper opens in a window of its own, at the same page.

**Tab bar in document windows.** In Zotero 10, document windows get the tab bar of Better Tabs. Drag a tab onto it, and both papers share one window, as tabs. In Zotero 11, a tab dragged out opens a new main window with the tab bar of Better Tabs.

**Back to the main window.** Drag a tab back onto the main tab bar, or give all windows back with one command.

</td>
<td width="46%" valign="middle"><img src="docs/images/feature-windows.png" width="380" alt="A document window of Zotero with its own tab bar of Better Tabs above the reader. The tab bar holds two tabs, Capizzi et al. (2022) and Moritz et al. (2022), which share the window."><br>
<sub>A document window with two papers in its own tab bar.</sub></td>
</tr>
</table>

<a name="more-features"></a>

## <img src="docs/images/icons/box.svg" width="26" height="26" align="top" alt="">&nbsp;More features

Smaller functions for everyday work. The [documentation](docs/README.md) describes all of them in detail.

### 🎨 Groups you recognize at a glance

- **Marks of your choice.** Join the tabs of a group with a line, bars, a frame or a fill, and give the group tab a mark of its own. Every mark looks the same alone and together with others, and you decide how strong it is.
- **Icon and number.** Choose the icon of the group tab, or none, and show how many tabs a group holds.
- **Your colors.** Pick a palette such as Pastel, Neon or Earth, or set colors of your own.

### 💾 Safe to try

- **Undo.** Take back changes to groups and pinned tabs step by step. A tab you closed by mistake comes back in its group.
- **Zotero's tab bar with one switch.** If something does not work, switch back to Zotero's tab bar. Your groups wait until you turn Better Tabs on again, and after repeated errors it switches back by itself.
- **Your library stays as it is.** Groups and settings live in a folder of their own. Zotero's database changes only when you save a group as a collection.
- **Take your settings along.** Export your settings, with your shortcuts, to a file and import them on another computer. Groups are not part of the file.
- **Reset without loss.** Return a card, a page or all settings to their defaults. Your groups, pinned tabs and workspaces stay.

### ⚙️ Fits your Zotero

- **In your language.** English, German, Spanish, French, Italian, Japanese, Polish, Portuguese, Russian and Chinese (simplified and traditional). The plugin follows Zotero's language or the one you choose, and short citations use the words of that language.
- **Works like Zotero's tab bar.** Selecting, closing, Zotero's context menu, the keyboard and the read-aloud button work as before.
- **Your shortcuts.** Move between groups, collapse them and search your tabs with the keyboard. You can change every shortcut, and the menus show them as Zotero's menus do.
- **Zotero's blue or your color.** Dragged and marked tabs, search hits and the reading progress follow Zotero's blue or an accent color you choose.
- **Simple settings.** Fine values and rare options stay hidden until you turn on the advanced settings. A preview of the tab bar shows every change at once.
- **Alongside other plugins.** You can remove every menu entry the plugin adds. With Ethereal Style or Publication Rankings, the tab overview sorts and filters tabs by reading time or ranking.
- **At your pace.** Set how quickly tooltips, previews and lists appear when you point at them, or turn animations off.

<a name="installation"></a>

## <img src="docs/images/icons/install.svg" width="26" height="26" align="top" alt="">&nbsp;Installation and quick start

### Install

1. Download `better-tabs-<version>.xpi` from the [latest release](https://github.com/CorsiQa/zotero-better-tabs/releases/latest) (in Firefox: right-click → Save Link As).
2. In Zotero, open **Tools → Plugins**.
3. Drag the file into the window, or click the gear icon and choose **Install Plugin From File…**.

Zotero installs future versions automatically. The tab bar of Better Tabs appears at once; your open tabs stay as they are.

### First steps

1. Drag one tab onto another. Both form a group, and its name field opens. Type a name and press Enter.
2. Click the group tab to collapse the group, and point at it to see its tabs.
3. Right-click a tab and choose **Pin Tab** to keep it at the edge of the tab bar.
4. Click the number at the end of the tab bar to see and search all open tabs.

The settings are under **Edit → Settings** (macOS: **Zotero → Settings**) → **Better Tabs**. A preview at the top shows every change at once. The [documentation](docs/README.md) explains every setting.

<a name="faq"></a>

## <img src="docs/images/icons/faq.svg" width="26" height="26" align="top" alt="">&nbsp;Frequently asked questions

### 🗂️ Groups and tabs

#### How do I group tabs in Zotero?

> Drag a tab onto the middle of another tab and wait a moment until it glows: both form a group. You can also right-click a tab and choose **New Group with This Tab** or **Add to Group**. Mark several tabs with Ctrl-click (macOS: Cmd-click) to group them together.

#### Are my groups still there after a restart?

> Yes. Groups and pinned tabs belong to the papers, so they come back with the tabs when Zotero restores them. A group whose papers are all closed disappears, unless you saved it.

#### Can I see the authors and the year instead of the title?

> Yes, this is the default: tabs show a short citation such as Block et al. (2021). Under **Tabs → Labels** you can choose parts such as year and title, or Zotero's own label.

#### How do I undo a change to my groups?

> Press Ctrl+Z (macOS: Cmd+Z) outside a text field, or right-click a tab and choose **Undo**. A tab you closed by mistake also comes back this way, in its group.

### ⚙️ Settings and safety

#### Something does not work. How do I get Zotero's tab bar back?

> Open **Edit → Settings → Better Tabs → General** and turn off **Tab Bar of Better Tabs**. Zotero's tab bar returns at once and stays after a restart; your groups are kept for later. If errors repeat, Better Tabs switches back to Zotero's tab bar by itself. Please [report](https://github.com/CorsiQa/zotero-better-tabs/issues/new?template=bug_report.yml) what happened.

#### Another tab plugin is installed. What should I do?

> Zotero Tab Groups and the tab functions of Ethereal Style change the same tab bar. Better Tabs shows a notice while one of them is active. Turn off the other plugin under **Tools → Plugins**, or, for Ethereal Style, turn off its tab functions. See [Compatibility](#compatibility).

#### How do I move my settings to another computer?

> Under **General → Backup**, **Export…** saves all settings, including your keyboard shortcuts, in a file; **Import…** loads it on the other computer. Groups are not part of the file.

#### Where does Better Tabs keep its data?

> In the folder `better-tabs` of your Zotero data directory: the settings, the groups and the pinned tabs, and the pictures of the previews. Zotero's database stays unchanged. **About → Data and Storage** shows the folder; the [documentation](docs/README.md#data-and-privacy) lists the files.

#### What happens when I uninstall the plugin?

> Zotero's tab bar returns, and your tabs stay open. The folder `better-tabs` stays in your data directory, so a later installation finds your groups and settings again.

#### Does the plugin send data anywhere?

> No. The only network access is Zotero's own update check for plugins.

<a name="compatibility"></a>

## <img src="docs/images/icons/compatibility.svg" width="26" height="26" align="top" alt="">&nbsp;Compatibility

- ✅ **Zotero 10:** tested on Windows, and automatically on Windows and Linux.
- ✅ **Zotero 11:** tested in its beta version. Documents dragged out of the tab bar open in Zotero 11's own main windows.
- **Zotero 7 to 9:** not supported.
- **macOS:** supported, not yet tested by hand. Reports are welcome.

Some plugins change the same tab bar:

- ⚠️ **[Zotero Tab Groups](https://github.com/shourovj/zotero-tab-groups):** groups and colors tabs with labels of its own over the tab bar. It cannot work together with the groups of Better Tabs; disable one of them.
- ⚠️ **[Ethereal Style](https://github.com/MuiseDestiny/zotero-style):** the tab functions of its Pro version (vertical tabs, tab groups, a tab manager) collide with Better Tabs, and its custom styles can change the tab bar. Turn off its tab functions if you keep it. Better Tabs can sort and filter tabs by the reading time that Ethereal Style records.
- ✅ **Publication Rankings:** no conflict. Better Tabs can sort and filter tabs by its rankings.
- ✅ **[Better Annotations](https://github.com/CorsiQa/zotero-better-annotations):** no conflict. Better Tabs can group papers by its color profiles and labels.

<a name="development"></a>

## <img src="docs/images/icons/development.svg" width="26" height="26" align="top" alt="">&nbsp;Development

The project follows a UX-first approach: the tab bar should feel like part of Zotero, follow Zotero's conventions and stay usable by keyboard. At the same time, the plugin offers many functions and a high degree of customization, with advanced settings that stay out of the way until you turn them on. Every function is tested with automated tests in a real Zotero on Linux and Windows and by hand in Zotero itself, and refined over many rounds of feedback.

Help is welcome:

- **Testing:** try the plugin in your own workflow, on macOS or with Zotero 11, and [report](https://github.com/CorsiQa/zotero-better-tabs/issues/new?template=bug_report.yml) what works and what does not.
- **Languages:** the translations are not yet checked by native speakers. Suggestions for better wording in any language are welcome, as an issue or a pull request ([how to](CONTRIBUTING.md#translations)).
- **Ideas:** [suggest a feature](https://github.com/CorsiQa/zotero-better-tabs/issues/new?template=feature_request.yml) or join the [Discussions](https://github.com/CorsiQa/zotero-better-tabs/discussions).

Better Tabs is developed with AI: Claude (Anthropic) writes its code and its translations. The maintainer sets the goals, decides on functions and design and tests every version in Zotero.

<a name="for-developers"></a>

## <img src="docs/images/icons/developers.svg" width="26" height="26" align="top" alt="">&nbsp;For developers

The plugin is plain JavaScript and runs in Zotero without a build step. [CONTRIBUTING.md](CONTRIBUTING.md) describes the files, translations, tests, versions and the release process.

```
node scripts/build.mjs           # builds dist/better-tabs-<version>.xpi and dist/updates.json
node scripts/check-locales.mjs   # checks that all languages have the same strings
npm ci && npm test               # tests without Zotero and in a real Zotero
```

Releases are published by GitHub Actions as soon as a new version reaches `main`; the action builds the `.xpi` file and `updates.json`, from which Zotero learns about new versions. A second action raises the supported Zotero version without a new release.

<a name="better-for-zotero"></a>

## <img src="docs/images/icons/family.svg" width="26" height="26" align="top" alt="">&nbsp;Better for Zotero

Better Tabs belongs to a family of plugins that look alike and are set up the same way. Each one works on its own.

| | Plugin | What it's for | Code |
|:-:|---|---|---|
| <img src="https://raw.githubusercontent.com/CorsiQa/zotero-better-tabs/main/content/icons/family/annotations.svg" width="32" height="32" alt=""> | **Better Annotations** | Give every annotation color a meaning: name and extend colors, build a code system, switch profiles and export annotations | [GitHub](https://github.com/CorsiQa/zotero-better-annotations) |
| <img src="https://raw.githubusercontent.com/CorsiQa/zotero-better-tabs/main/content/icons/family/tabs.svg" width="32" height="32" alt=""> | **Better Tabs** | **Tab groups, pinned tabs, previews and a searchable tab overview · you are here** | [GitHub](https://github.com/CorsiQa/zotero-better-tabs) |
| <img src="https://raw.githubusercontent.com/CorsiQa/zotero-better-tabs/main/content/icons/family/reader.svg" width="32" height="32" alt=""> | **Better Reader** | Fine zoom steps for the mouse wheel and the thumb wheel in Zotero's PDF reader | Coming soon |

<a name="license-and-credits"></a>

## <img src="docs/images/icons/license.svg" width="26" height="26" align="top" alt="">&nbsp;License and credits

[GNU Affero General Public License v3.0 or later](LICENSE). You may use, share and change the plugin; changed versions that you distribute must be published under the same license. The name Better Tabs and its logo are not covered by the AGPL license. Please do not use them for other projects without permission.

Zotero is a registered trademark of the [Corporation for Digital Scholarship](https://digitalscholar.org). This plugin is an independent project and not affiliated with Zotero.

If the plugin helps your research, you can cite it with the information in [CITATION.cff](CITATION.cff) or the “Cite this repository” button on GitHub.

The automated tests build on [Weavero](https://github.com/mjthoraval/Weavero) by mjthoraval, whose test setup and PDF helper they adapt, and run with [zotero-plugin-scaffold](https://github.com/northword/zotero-plugin-scaffold) by northword. Neither is part of the plugin itself.

The screenshots show these articles, all licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/):

- Block, J. H., Colombo, M. G., Cumming, D. J., & Vismara, S. (2018). New players in entrepreneurial finance and why they are there. *Small Business Economics, 50*(2), 239–250. [https://doi.org/10.1007/s11187-016-9826-6](https://doi.org/10.1007/s11187-016-9826-6)
- Block, J. H., Groh, A., Hornuf, L., Vanacker, T., & Vismara, S. (2021). The entrepreneurial finance markets of the future: A comparison of crowdfunding and initial coin offerings. *Small Business Economics, 57*(2), 865–882. [https://doi.org/10.1007/s11187-020-00330-2](https://doi.org/10.1007/s11187-020-00330-2)
- Butticè, V., & Vismara, S. (2022). Inclusive digital finance: The industry of equity crowdfunding. *The Journal of Technology Transfer, 47*(4), 1224–1241. [https://doi.org/10.1007/s10961-021-09875-0](https://doi.org/10.1007/s10961-021-09875-0)
- Capizzi, V., Croce, A., & Tenca, F. (2022). Do business angels' investments make it easier to raise follow-on venture capital financing? An analysis of the relevance of business angels' investment practices. *British Journal of Management, 33*(1), 306–326. [https://doi.org/10.1111/1467-8551.12526](https://doi.org/10.1111/1467-8551.12526)
- Hornuf, L., Schmitt, M., & Stenzhorn, E. (2018). Equity crowdfunding in Germany and the United Kingdom: Follow-up funding and firm failure. *Corporate Governance: An International Review, 26*(5), 331–354. [https://doi.org/10.1111/corg.12260](https://doi.org/10.1111/corg.12260)
- Moritz, A., Diegel, W., Block, J., & Fisch, C. (2022). VC investors' venture screening: The role of the decision maker's education and experience. *Journal of Business Economics, 92*(1), 27–63. [https://doi.org/10.1007/s11573-021-01042-z](https://doi.org/10.1007/s11573-021-01042-z)

Copyright © 2026 CorsiQa.
