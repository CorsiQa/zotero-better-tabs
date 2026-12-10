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

<p><img src="docs/images/overview.png" width="100%" alt="Draft picture of Zotero on Windows 11 with the article Inclusive digital finance: the industry of equity crowdfunding open in the reader. The tab bar of Better Tabs starts with the library tab, which shows the path My Library › Crowdfunding, and a pinned paper as a small square. The blue group Crowdfunding holds the tabs Block et al. (2021), Butticè and Vismara (2022), which is open, and Hornuf et al. (2018), joined by a blue line below them. The green group Venture capital is collapsed to its group tab. At the right end, a button shows the number 6 of open tabs. Below the tab Block et al. (2021), a tooltip shows the title The entrepreneurial finance markets of the future: a comparison of crowdfunding and initial coin offerings, the authors, the year and the journal, and a preview of the first page of the article."><br>
<sub>Labels with authors and year, a pinned paper, two groups and the preview of a paper in another tab.</sub></p>

</div>

<a name="at-a-glance"></a>

## <img src="docs/images/icons/glance.svg" width="26" height="26" align="top" alt="">&nbsp;At a glance

- 🗂️ **Tab groups** with a name and a color, which collapse with a click and keep their place after a restart.
- 🏷️ **Tabs you can read:** authors and year instead of cut-off titles, in a tab bar that makes room for all of them.
- 🧭 **Find any tab** in an overview with search, sorting and filters, or in a tooltip with a preview of the paper.
- 📌 **Pinned tabs and groups** for the papers you always need, and **groups straight from your collections**.
- 🪟 **Documents in windows**, to read two papers side by side.
- 🎛️ **Adapt it to your way of working:** what a tab shows (authors and year, parts of your choice or Zotero's title), how groups are marked (a line, bars, a frame or a fill) and how quickly tooltips and previews appear.
- 🧩 **Runs in Zotero 10 and 11**, in 11 languages. ⏱️ [Install in a minute](#installation).

> [!NOTE]
> **Beta.** Better Tabs works in daily use, but has not yet been tested widely. Please back up your Zotero data directory before you try it and [report problems](https://github.com/CorsiQa/zotero-better-tabs/issues/new?template=bug_report.yml).

With ten papers open, Zotero's tabs shrink until their titles are cut off, and finding the right one takes several clicks. Better Tabs replaces Zotero's tab bar with one of its own in Zotero's look. Tabs show authors and year, gather in groups and can be pinned. An overview finds any open tab by its title, its authors or its content, and a tooltip previews each paper. Every function can be turned on and off on its own, and Zotero's tab bar is one switch away.

<a name="features"></a>

## <img src="docs/images/icons/features.svg" width="26" height="26" align="top" alt="">&nbsp;Features

<table><tr><td>

## 🗂️ Tab groups

<p align="center"><img src="docs/images/feature-groups.png" width="80%" alt="Draft picture of the tab bar: the blue group Crowdfunding is collapsed to its group tab, and its open tab Butticè and Vismara (2022) stands beside it on a blue line; the green group Venture capital follows. Below the group tab Crowdfunding, a list headed Crowdfunding shows its three tabs Block et al. (2021), Butticè and Vismara (2022) and Hornuf et al. (2018), each with a blue bar; Butticè and Vismara (2022) is the open one. Below the tab bar, the toolbar of the reader and the top of a page."></p>

<img src="docs/images/mark.svg" width="4" height="21" align="top" alt="">&nbsp;&nbsp;*Gather the tabs of one topic under a name and a color, and fold them away while you work on something else.*

**Group by dragging.** Drop a tab onto another one, and both form a group. The context menu of a tab and the tab overview do the same.<br>
**Collapse with a click.** A collapsed group takes the room of one tab. Point at it to see its tabs in a list, and open one of them: it appears beside the group, which stays collapsed.<br>
**Name and color.** A right-click on the group tab lets you rename the group, choose its color and collapse, pin, ungroup or close it.<br>
**Kept after a restart.** Groups belong to the papers, not to the tabs, so they are the same after Zotero starts again.<br>
**Saved groups.** If you turn them on, close a group and open it again later, with all its papers.

</td></tr></table>

<table><tr><td>

## 🏷️ Labels and a tab bar that fits

<p align="center"><img src="docs/images/feature-labels.png" width="80%" alt="Draft picture of Zotero's library with the collection Crowdfunding selected and its four articles in the list. Above, the library tab shows the path My Library › Crowdfunding. The pinned paper follows as a small square, then the blue group Crowdfunding with the tabs Block et al. (2021) and Butticè and Vismara (2022). A thin blue line at the top of each tab shows how far the paper has been read."></p>

<img src="docs/images/mark.svg" width="4" height="21" align="top" alt="">&nbsp;&nbsp;*Tabs that say which paper they hold, and a tab bar that makes room for all of them.*

**Authors and year.** Tabs show a short citation such as Block et al. (2021), parts of your choice such as year and title, or the label of Zotero. An icon shows the item type or the kind of document.<br>
**Tabs share the room.** Tabs grow and shrink with the room in the window. When there are too many, the tab bar scrolls instead of cutting every label short.<br>
**Library tab with its path.** The first tab shows where you are in your library, for example My Library › Crowdfunding.<br>
**Reading progress.** If you turn it on, a thin line in each tab shows how far you have read.<br>
**Your look.** Choose the size of the tab bar, two lines of text and an outline around the tabs, and align the tabs left or right.

</td></tr></table>

<table><tr><td>

## 🧭 Tab overview

<p align="center"><img src="docs/images/feature-overview.png" width="80%" alt="Draft picture of the right end of the tab bar with the green group Venture capital and its tabs Capizzi et al. (2022) and Moritz et al. (2022), and the button of the tab overview with the number 6, which is pressed. Below it, the tab overview is open. Its search field holds the word finance and counts 3 of 6. Below the library path My Library › Crowdfunding, the list shows the pinned paper New players in entrepreneurial finance and why they are there, then the group Crowdfunding with The entrepreneurial finance markets of the future and Inclusive digital finance: the industry of equity crowdfunding, the open tab, in bold; the word finance is highlighted in each title. Beside the search field are the buttons for sorting and filtering."></p>

<img src="docs/images/mark.svg" width="4" height="21" align="top" alt="">&nbsp;&nbsp;*A button at the end of the tab bar shows how many tabs are open and finds any of them.*

**Search.** Find a tab by its label, by title, author and year, by any field and tag, by its annotations and notes or by the text that Zotero has indexed. If you like, the search field stays in the tab bar.<br>
**Sort and filter.** Order the tabs by title, author, year, annotations or when you last used them. Hide tabs by group, collection, tag, item type or number of annotations.<br>
**Act on many tabs.** Mark several tabs to group or close them together. One menu collapses or dissolves all groups, unloads the tabs you are not reading and closes all tabs except the pinned ones.<br>
**Workspaces.** Save all open tabs with their groups under a name and open them again later.<br>
**Recently closed.** Reopen a tab or a group you closed, at the page where you left it.

</td></tr></table>

<table><tr><td>

## 🔍 Tooltips and previews

<p align="center"><img src="docs/images/feature-preview.png" width="80%" alt="Draft picture of the blue group Crowdfunding in the tab bar. The pointer rests on the tab Block et al. (2021), and a tooltip below it shows the title The entrepreneurial finance markets of the future: a comparison of crowdfunding and initial coin offerings in bold, then Block, Groh, Hornuf, Vanacker, and Vismara, 2021 and Small Business Economics, and a preview of the first page of the article from its title on, with the authors and the beginning of the abstract. The page number 1 stands in the corner of the preview."></p>

<img src="docs/images/mark.svg" width="4" height="21" align="top" alt="">&nbsp;&nbsp;*See which paper a tab holds before you switch to it.*

**Details at a glance.** The tooltip shows the title, the authors, the year and the journal, in the order you choose.<br>
**Preview of the paper.** Below the details, a preview shows the beginning of the paper, from its title on. Cover pages of publishers are skipped.<br>
**Scroll through the paper.** Move the pointer onto the preview and scroll through all its pages, without opening the tab.<br>
**Your own preview.** Pick the part of a page that a tab should show, for example a figure.

</td></tr></table>

<table><tr><td>

## 📌 Pinned tabs and groups

<p align="center"><img src="docs/images/feature-pinned.png" width="80%" alt="Draft picture of the left end of the tab bar: the library tab with the path My Library › Crowdfunding, a pinned paper as a small square, then three pinned groups. The green group Venture capital and the orange group Reading list are closed and show only their group icon in a square of their color. The blue group Crowdfunding has unfolded from its square to its name while the pointer rests on it; a blue ring marks it because one of its tabs is open: Butticè and Vismara (2022) stands beside it with a blue bar below. Under the group, a list shows its tabs Block et al. (2021), Butticè and Vismara (2022) and Hornuf et al. (2018)."></p>

<img src="docs/images/mark.svg" width="4" height="21" align="top" alt="">&nbsp;&nbsp;*Keep the papers you return to all the time at the edge of the tab bar, small and always in the same place.*

**Pinned tabs.** A pinned tab shrinks to a square with its icon. Drag a tab into the pinned area, or use its context menu.<br>
**Pinned groups.** A whole group fits into one square in its color, with its icon, its first letter or the number of its tabs.<br>
**Unfold on hover.** Point at a pinned tab or group to see its name, and the list of its tabs for a group.<br>
**Closing with care.** The close button of a pinned tab or group appears only when the pointer rests on it, and Better Tabs asks before it closes.

</td></tr></table>

<table><tr><td>

## 📚 From collections to groups

<p align="center"><img src="docs/images/feature-collections.png" width="80%" alt="Draft picture of Zotero's library. The collection Venture capital is selected in the collection tree, and its context menu is open: below Zotero's own entries such as New Subcollection, Rename Collection and Export Collection, the entries Open All and Open as Group of Better Tabs follow; the pointer rests on Open as Group. Above, the library tab shows the path My Library › Venture capital, followed by the blue group Crowdfunding."></p>

<img src="docs/images/mark.svg" width="4" height="21" align="top" alt="">&nbsp;&nbsp;*Turn the order of your library into groups of tabs.*

**Open a collection.** Open all papers of a collection at once, or as a group named after the collection, from its context menu.<br>
**Group all tabs at once.** One command in the tab overview puts the tabs that are neither grouped nor pinned into groups, by collection, subcollection, the tag they share most or item type.<br>
**Group by itself.** Papers you open join a group of their collection or of one of your tags, if you turn this on.<br>
**With Better Annotations.** If you use Better Annotations, papers can also be grouped by their color profile or by the label used most.<br>
**Back into the library.** Save a group as a new collection with one click.

</td></tr></table>

<table><tr><td>

## 🪟 Documents in windows

<p align="center"><img src="docs/images/feature-windows.png" width="80%" alt="Draft picture of two windows of Zotero 10 on the desktop. Behind, the main window with the library and the collapsed group Venture capital in its tab bar. In front, a document window with its own tab bar of Better Tabs, which holds the tabs Butticè and Vismara (2022) and Hornuf et al. (2018); the reader shows the first page of Inclusive digital finance: the industry of equity crowdfunding."></p>

<img src="docs/images/mark.svg" width="4" height="21" align="top" alt="">&nbsp;&nbsp;*Read two papers side by side, on one screen or two, if you turn this on.*

**Drag a tab out.** Drop a tab outside the window, and its paper opens in a window of its own, at the same page.<br>
**Tab bar in document windows.** In Zotero 10, document windows get the tab bar of Better Tabs. Drag a tab onto it, and both papers share one window, as tabs.<br>
**In Zotero 11.** A tab dragged out opens a new main window with the tab bar of Better Tabs, and tabs move between the windows by dragging.<br>
**Back to the main window.** Drag a tab back onto the main tab bar, or bring all windows back with one command.

</td></tr></table>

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

The pictures show these articles, all licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/):

- Block, J. H., Colombo, M. G., Cumming, D. J., & Vismara, S. (2018). New players in entrepreneurial finance and why they are there. *Small Business Economics, 50*(2), 239–250. [https://doi.org/10.1007/s11187-016-9826-6](https://doi.org/10.1007/s11187-016-9826-6)
- Block, J. H., Groh, A., Hornuf, L., Vanacker, T., & Vismara, S. (2021). The entrepreneurial finance markets of the future: A comparison of crowdfunding and initial coin offerings. *Small Business Economics, 57*(2), 865–882. [https://doi.org/10.1007/s11187-020-00330-2](https://doi.org/10.1007/s11187-020-00330-2)
- Butticè, V., & Vismara, S. (2022). Inclusive digital finance: The industry of equity crowdfunding. *The Journal of Technology Transfer, 47*(4), 1224–1241. [https://doi.org/10.1007/s10961-021-09875-0](https://doi.org/10.1007/s10961-021-09875-0)
- Capizzi, V., Croce, A., & Tenca, F. (2022). Do business angels' investments make it easier to raise follow-on venture capital financing? An analysis of the relevance of business angels' investment practices. *British Journal of Management, 33*(1), 306–326. [https://doi.org/10.1111/1467-8551.12526](https://doi.org/10.1111/1467-8551.12526)
- Hornuf, L., Schmitt, M., & Stenzhorn, E. (2018). Equity crowdfunding in Germany and the United Kingdom: Follow-up funding and firm failure. *Corporate Governance: An International Review, 26*(5), 331–354. [https://doi.org/10.1111/corg.12260](https://doi.org/10.1111/corg.12260)
- Moritz, A., Diegel, W., Block, J., & Fisch, C. (2022). VC investors' venture screening: The role of the decision maker's education and experience. *Journal of Business Economics, 92*(1), 27–63. [https://doi.org/10.1007/s11573-021-01042-z](https://doi.org/10.1007/s11573-021-01042-z)

Copyright © 2026 CorsiQa.
