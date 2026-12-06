/* Better Tabs – core: constants, settings, strings, store, helpers
 *
 * Loaded into the plugin scope by bootstrap.js. All modules attach
 * themselves to the object `BetterTabs`.
 *
 * Parts of this file are adapted from Better Annotations
 * (https://github.com/CorsiQa/zotero-better-annotations, content/core.js,
 * commit 775e8db): language handling, S(), Store, Updates, helpers.
 */

/* global Zotero, ChromeUtils */

var BetterTabs = {
  id: null,
  version: null,
  rootURI: null,
  PREFIX: "btabs",
  PANE_ID: "better-tabs-prefpane",
  DATA_DIR: "better-tabs",

  /**
   * Settings: default value and rule per key. The Store keeps only keys
   * listed here and replaces invalid values with the default.
   *   bool | int [min, max] | enum [values] | string max | list of strings | colors
   * advanced: true marks fine values and rare variants. The settings page
   * shows them in the block “Advanced” at the end of their card; a later
   * version shows that block only with “Show advanced settings”. Every
   * function has its default after the installation; ROADMAP.md lists each
   * key with its default and its level.
   * Order: as on the settings page (tabs Tabs, Groups, Pop-ups, General).
   */
  // Order of the values of a choice (agreed on 2026-12-01, design system “Better for Zotero”, “Order of choices”):
  // a scale (sizes, lengths, sides) in its natural order (small to large, short to long, left to right, top to
  // bottom), the default wherever it falls; any other choice with the default first, then the variants in a sensible
  // order, “Off”/“None” last (first only when it is the default) and “Custom” after the colors. The settings page
  // shows the values in this order; test/node/project.test.mjs checks it.
  SCHEMA: {
    // General
    language: { def: "auto", type: "string", max: 10 },
    uiTab: { def: "tabs", type: "string", max: 20 },
    // Settings page: show the advanced settings (only visibility, local like uiTab)
    uiAdvanced: { def: false, type: "bool" },

    // Tab “Tabs”, card “Labels”
    // Authors and year by default since 2026-12-06 (before Zotero's label), first in the choice
    titleFormat: { def: "citation", type: "enum", values: ["citation", "zotero", "parts"] },
    titleParts: { def: ["year", "title"], type: "list", values: ["author", "year", "title", "shortTitle", "publication"] },
    titleSeparator: { def: "dot", type: "enum", values: ["dot", "dash", "comma", "space"], advanced: true },
    citationLength: { def: "short", type: "enum", values: ["short", "long"] },
    // Icon of the tabs: the item type (journal article, report, …), the file type (PDF, EPUB) or none
    // (until the fifteenth iteration two switches: showIcon and itemTypeIcon)
    tabIcon: { def: "itemType", type: "enum", values: ["itemType", "document", "none"] },
    // T11: a thin line at the top of a document tab shows how far it is read
    // T14: reading progress in the tab (an advanced function, off by default)
    readingProgress: { def: false, type: "bool", advanced: true },
    // bar: progress from the start; dot: a dot at the position; segment: the visible part of the document; fill: the tab is tinted
    progressStyle: { def: "bar", type: "enum", values: ["bar", "dot", "segment", "fill"], advanced: true },
    // Tinted tab: progress from the start, or the visible part
    progressFill: { def: "progress", type: "enum", values: ["progress", "window"], advanced: true },
    progressPosition: { def: "top", type: "enum", values: ["top", "bottom"], advanced: true },
    // Thickness of the line in px (the dot is 2 px larger)
    progressThickness: { def: 2, type: "int", min: 1, max: 3, advanced: true },
    // The gray line under bar, dot and segment
    progressTrack: { def: true, type: "bool", advanced: true },
    // gray: Zotero's hover gray of a tab (the display disappears on a tab under the pointer)
    progressColorMode: { def: "accent", type: "enum", values: ["accent", "gray", "custom"], advanced: true },
    progressColor: { def: "#027b6f", type: "color", advanced: true },
    progressOpacity: { def: 100, type: "int", min: 10, max: 100, advanced: true },
    // Smallest size of the visible part (segment, tinted part), so long documents still show it
    progressMinSize: { def: 6, type: "int", min: 2, max: 40, advanced: true },
    // Card “Size and Shape”: size of the whole tab bar (text, tabs, buttons; until the twenty-fourth iteration “Text size”)
    tabTextSize: { def: "normal", type: "enum", values: ["small", "normal", "large"] },
    // Width of the tabs: flexible (limits of Better Tabs per size of the tab bar; when the tabs do not fit any more they
    // scroll at a more comfortable width) or a range of one's own (twenty-eighth iteration)
    tabWidthMode: { def: "flex", type: "enum", values: ["flex", "range"] },
    tabMinWidth: { def: 100, type: "int", min: 40, max: 600 },
    tabMaxWidth: { def: 200, type: "int", min: 40, max: 600 },
    twoLines: { def: false, type: "bool" },
    // Gray frame around every tab in the color of Zotero's hover; width and strength (100 % = the hover color) are advanced
    tabFrame: { def: false, type: "bool" },
    tabFrameWidth: { def: 1, type: "int", min: 1, max: 3, advanced: true },
    // Opacity of Zotero's secondary gray; 10 % is about the gray of the hover of a tab
    tabFrameStrength: { def: 10, type: "int", min: 5, max: 100, advanced: true },
    // Zotero's shadow under the selected tab (off: the selected tab is white without a shadow)
    selectedShadow: { def: true, type: "bool" },
    // Card “Layout”: alignment and all separators
    tabAlign: { def: "start", type: "enum", values: ["start", "end"] },
    pinAlign: { def: "start", type: "enum", values: ["start", "end"], advanced: true },
    separatorLibrary: { def: false, type: "bool", advanced: true },
    // Line between the library tab and the pinned tabs (only while there are pinned tabs at the start)
    separatorLibPinned: { def: false, type: "bool", advanced: true },
    // Basic: on by default and visible in the tab bar
    separatorPinned: { def: true, type: "bool" },
    // Card “Pinned Tabs” (tab Tabs): the function; card “Pinned Groups” (tab Groups): how a pinned group looks
    pinEnabled: { def: true, type: "bool" },
    // Unfolding on hover, one choice per kind of element (until the twenty-seventh iteration a card “Unfold on Hover”
    // with switches): off, push the other tabs aside, or lie over them
    pinUnfold: { def: "push", type: "enum", values: ["push", "overlay", "off"] },
    // square: a square with an icon (“Icon”), named: the group tab with its name (“Name”)
    pinnedGroupShape: { def: "square", type: "enum", values: ["square", "named"] },
    // In the square: the group icon (key "folder" from the time of the folder icon), the initial, the number or nothing
    pinGroupIcon: { def: "folder", type: "enum", values: ["folder", "initial", "count", "none"], advanced: true },
    // Outline around the pinned group that holds the selected tab
    // Highlight of the pinned group whose tab is open: none, a ring, a stronger fill or a bar below (until the twenty-fifth iteration a switch)
    pinActiveMark: { def: "ring", type: "enum", values: ["ring", "fill", "bar", "off"] },
    pinGroupUnfold: { def: "push", type: "enum", values: ["push", "overlay", "off"] },
    // The unfolded group shows its number of tabs
    pinUnfoldCount: { def: false, type: "bool" },
    // Card “Library Tab”
    libMode: { def: "tab", type: "enum", values: ["tab", "square"] },
    libWidthMode: { def: "flexible", type: "enum", values: ["flexible", "fixed", "fit"], advanced: true },
    libWidth: { def: 180, type: "int", min: 40, max: 600, advanced: true },
    // The path of the collection (Library › Collection › Subcollection) instead of the name of the collection
    libPath: { def: true, type: "bool" },
    // Unfolding on hover: the whole label, also for a library tab that is not a square
    libUnfold: { def: "push", type: "enum", values: ["push", "overlay", "off"] },
    // Card “Tab Overview” (until the twenty-second iteration “Button with Open Tabs”)
    overviewEnabled: { def: true, type: "bool" },
    overviewPosition: { def: "end", type: "enum", values: ["start", "end"] },
    // Width of the list of open tabs; also changed by dragging its edge
    overviewWidth: { def: 380, type: "int", min: 300, max: 720, advanced: true },
    // O6: a search field pulled out of the button (drag its free edge); typing opens the list from the field
    overviewSearch: { def: false, type: "bool" },
    // The field is pulled out (true) or pushed back into the button (false); set by dragging
    overviewSearchOpen: { def: true, type: "bool", advanced: true },
    // Smallest width 170 px: room for the placeholder “Tab label” (“Beschriftung der Tabs”); a larger font widens it further
    overviewSearchWidth: { def: 180, type: "int", min: 170, max: 300, advanced: true },
    // Width of the list opened from the search field, set by dragging its free edge (0: as small as possible)
    overviewInlineWidth: { def: 0, type: "int", min: 0, max: 720, advanced: true },
    // O8: where the search of the list looks (chosen with the magnifier, as in Zotero's search field)
    searchScope: { def: "label", type: "enum", values: ["label", "titleCreator", "fields", "notes", "fulltext", "all"] },
    // O5: sorting and filtering by data of other plugins, only when switched on
    sortReading: { def: false, type: "bool", advanced: true },
    sortRanking: { def: false, type: "bool", advanced: true },
    // Card “Windows” (W1–W3): the function and its two parts
    windowsEnabled: { def: false, type: "bool" },
    windowTearOff: { def: true, type: "bool" },
    windowTabBar: { def: true, type: "bool" },

    // Tab “Groups”, card “Groups”
    groupsEnabled: { def: true, type: "bool" },
    // Close button after dwelling on a group tab or a pinned element, with a question before closing
    dwellClose: { def: true, type: "bool" },
    dwellCloseConfirm: { def: true, type: "bool" },
    dragToGroup: { def: true, type: "bool" },
    // Card “Look”: one style for the group tab (optionally another one while collapsed) and one for its member tabs
    // "border": border inside, "borderOuter": thinner border outside
    // basic: the variants shown while the advanced settings are hidden (the profile of the basic version)
    // Default (twenty-fifth iteration): a light fill and a continuous line, close to the groups of Chrome and Firefox
    headStyle: { def: "lightFill", type: "enum", values: ["none", "dot", "square", "barLeft", "barBottom", "border", "borderOuter", "lightFill", "fill", "glow", "icon", "tintText"],
      basic: ["none", "dot", "barLeft", "barBottom", "border", "lightFill", "fill"] },
    memberStyle: { def: "line", type: "enum", values: ["none", "dot", "square", "barLeft", "barBottom", "line", "border", "borderOuter", "borderGroup",
      "lightFill", "fill", "area", "glow", "icon", "tintText", "selected", "joined"],
      basic: ["none", "dot", "barLeft", "barBottom", "line", "border", "lightFill"] },
    // Style of a collapsed group tab: “same” as expanded (default) or a style of its own; until version 9 a checkbox
    // headCollapsedDiffers plus this choice
    headStyleCollapsed: { def: "same", type: "enum", values: ["same", "none", "dot", "square", "barLeft", "barBottom", "border", "borderOuter", "lightFill", "fill", "glow", "icon", "tintText"], advanced: true },
    // Strength of all markings (1–10: width of bars and borders, size of dots, glow) and their opacity (10–100 %)
    // Strength of the markings in five steps of half a pixel: 1 to 3 px (default 2 px), the same for borders, bars and lines;
    // until the twenty-sixth iteration ten steps from 0.5 px, of which several looked alike
    markSize: { def: 3, type: "int", min: 1, max: 5, advanced: true },
    markOpacity: { def: 100, type: "int", min: 10, max: 100, advanced: true },
    groupSpacing: { def: false, type: "bool", advanced: true },
    // Icon of groups (group tab, pinned square, vertical list), shown in the group tab before the name; “off” hides it in
    // the group tab (until version 9 the checkbox groupHeadIcon). Basic: what is visible can be switched off without
    // advanced settings (design system); six segments with icons are an exception of Better Tabs (design audit)
    groupIcon: { def: "stack", type: "enum", values: ["stack", "tabs", "layers", "grid", "folder", "off"] },
    groupPalette: { def: "palTabs", type: "string", max: 30 },
    // Palette “Custom”: up to eight colors, without gaps
    customPalette: { def: [], type: "colors" },
    // Number of tabs in the group tab: none, after the name or as a badge (until the twenty-fourth iteration a switch and a position)
    groupCount: { def: "off", type: "enum", values: ["off", "after", "badge"] },
    // The selected tab of a collapsed group appears beside its group tab, without unfolding the group (off: the group unfolds)
    guestTab: { def: true, type: "bool" },
    // How a tab shown alone (beside its collapsed group tab, or of a pinned group) belongs to its group:
    // like the tabs of the group, a border (around group tab and tab), a light fill or a bar below
    guestStyle: { def: "member", type: "enum", values: ["member", "border", "lightFill", "barBottom"] },
    // Card “Group Automatically”
    // The function and what it groups by (until the twenty-third iteration one setting with the value "off")
    autoGroupEnabled: { def: false, type: "bool" },
    autoGroup: { def: "collection", type: "enum", values: ["collection", "subcollection", "tags", "baProfile", "baLabel"], basic: ["collection", "subcollection", "tags"] },
    autoGroupTags: { def: [], type: "list" },
    // Card “Saved Groups”
    savedGroupsEnabled: { def: false, type: "bool" },
    // “Close Group” keeps the group as a saved group
    saveOnClose: { def: true, type: "bool" },

    // Tab “Pop-ups” (“Einblendungen”), card “Tooltip”: on or off; Better Tabs' own (at once) or Zotero's; two lines of parts
    tooltipEnabled: { def: true, type: "bool" },
    instantTooltip: { def: true, type: "bool" },
    tooltipLine1: { def: ["title"], type: "list", values: ["author", "year", "title", "shortTitle", "publication", "citation"] },
    tooltipLine2: { def: ["author", "year", "publication"], type: "list", values: ["author", "year", "title", "shortTitle", "publication", "citation"] },
    // The preview on hover appears together with the tooltip (after the tooltip's delay)
    previewWithTooltip: { def: true, type: "bool", advanced: true },
    tooltipAuthors: { def: "long", type: "enum", values: ["short", "long"], advanced: true },
    // Card “Preview on Hover”: a part from the title down (width and height) or a whole page (width; the height follows the page)
    hoverPreview: { def: true, type: "bool" },
    hoverPreviewSize: { def: "custom", type: "enum", values: ["custom", "page"] },
    hoverPreviewWidth: { def: 360, type: "int", min: 160, max: 560, advanced: true },
    hoverPreviewHeight: { def: 180, type: "int", min: 80, max: 600, advanced: true },
    hoverPreviewPageWidth: { def: 260, type: "int", min: 160, max: 560, advanced: true },
    // H3: the preview can be scrolled through the document (pages below each other); the page number below left
    hoverPreviewScroll: { def: true, type: "bool" },
    hoverPreviewPageNumber: { def: true, type: "bool", advanced: true },
    // The preview that can be scrolled grows by this factor after a few lines of scrolling (the tooltip widens to the
    // right, its text keeps its size) and shrinks again at the top of the first page; not if it would not fit
    hoverPreviewGrow: { def: "off", type: "enum", values: ["off", "1.5", "2", "3"], advanced: true },
    // Card “Vertical Tabs”
    popoutEnabled: { def: true, type: "bool" },
    popoutSize: { def: "normal", type: "enum", values: ["small", "normal"] },
    // Width of the vertical list: fixed (also set by dragging its right edge) or fitting the longest tab (up to 480 px)
    popoutWidthMode: { def: "fit", type: "enum", values: ["fit", "fixed"], advanced: true },
    popoutWidth: { def: 280, type: "int", min: 160, max: 600, advanced: true },
    popoutOverflow: { def: "scroll", type: "enum", values: ["scroll", "matrix"], advanced: true },
    popoutTooltip: { def: true, type: "bool", advanced: true },

    // Tab “General”
    // Accent color of Better Tabs (marked tabs, drop line, drop target, reading progress and, by default, the library
    // icon and the stack): Zotero Blue by default and first, the card is advanced (design system 1.6, decision of
    // 2026-12-06; Tab Teal from 2026-12-04 to 2026-12-06). A saved choice stays.
    accentMode: { def: "zotero", type: "enum", values: ["zotero", "teal", "gray", "custom"], advanced: true },
    accentColor: { def: "#027b6f", type: "color", advanced: true },
    // Color of the library icon and of the stack in the tab overview: the accent color or one of its own
    iconColor: { def: "accent", type: "enum", values: ["accent", "zotero", "teal", "gray", "custom"], advanced: true },
    iconColorCustom: { def: "#027b6f", type: "color", advanced: true },
    // Card “Menus” (General, twenty-ninth iteration): every entry Better Tabs adds to Zotero's menus can be removed.
    // Context menu of a tab
    menuTabPin: { def: true, type: "bool" },
    menuTabNewGroup: { def: true, type: "bool" },
    menuTabAddToGroup: { def: true, type: "bool" },
    menuTabRemoveFromGroup: { def: true, type: "bool" },
    menuTabCloseMarked: { def: true, type: "bool" },
    menuTabUndo: { def: true, type: "bool" },
    menuTabPreview: { def: true, type: "bool" },
    // Context menu of a collection (until the twenty-eighth iteration the card “Open Collections” with one switch)
    menuCollectionOpenAll: { def: true, type: "bool" },
    menuCollectionOpenGroup: { def: true, type: "bool" },
    collectionSubcollections: { def: false, type: "bool", advanced: true },
    collectionOpenLimit: { def: 20, type: "int", min: 2, max: 200, advanced: true },
    // Zotero's menu “View”
    menuViewActions: { def: true, type: "bool" },
    menuViewSettings: { def: true, type: "bool" },
    // Card “Timing and Animations” (twenty-eighth iteration): all delays in one place. One delay for everything that
    // appears on hover (tooltip, preview, list of a group, unfolding), or one per element (advanced)
    hoverDelay: { def: 250, type: "int", min: 0, max: 1000 },
    delaysSeparate: { def: false, type: "bool", advanced: true },
    tooltipDelay: { def: 250, type: "int", min: 0, max: 1000, advanced: true },
    hoverPreviewDelay: { def: 250, type: "int", min: 0, max: 1000, advanced: true },
    popoutDelay: { def: 250, type: "int", min: 0, max: 1000, advanced: true },
    pinnedNameDelay: { def: 250, type: "int", min: 0, max: 1000, advanced: true },
    // How long a tooltip, a preview or a list waits for the pointer before it disappears
    hideDelay: { def: 250, type: "int", min: 0, max: 1000, advanced: true },
    // Close button after dwelling on a group tab or a pinned element (the function is in the card “Groups”)
    dwellCloseDelay: { def: 1000, type: "int", min: 500, max: 10000 },
    // Waiting time before a dragged tab groups with the tab under it
    dragDwell: { def: 300, type: "int", min: 100, max: 1000, advanced: true },
    animations: { def: true, type: "bool" },
    // Duration of animations (collapsing and expanding groups, unfolding)
    animationDuration: { def: 160, type: "int", min: 50, max: 400, advanced: true },
    // Animate even if the system asks for reduced motion (on by default since the twenty-eighth iteration; a notice
    // after the installation says so once)
    ignoreReducedMotion: { def: true, type: "bool" },
    // Keyboard shortcuts: action → "accel+shift+E" or "" (none)
    // Cards “Shortcuts” and “Undo”: switches of the functions
    shortcutsEnabled: { def: true, type: "bool" },
    undoEnabled: { def: true, type: "bool" },
    shortcuts: { def: {}, type: "shortcuts" },
    undoSteps: { def: 30, type: "int", min: 5, max: 200, advanced: true },
    customTabBar: { def: true, type: "bool" },
    // The button with the power symbol at the right edge of the tab bar (back to Zotero's tab bar at once)
    emergencyButton: { def: false, type: "bool" },

    // Internal
    recentColors: { def: [], type: "colors" },
    conflictDismissed: { def: [], type: "list" },
    conflictWarned: { def: [], type: "list" },
    motionNoticeShown: { def: false, type: "bool" },
  },

  /**
   * Color of the library icon and of the stack: the accent color or one of
   * its own. mode: zotero | teal | gray | custom; color: for custom.
   */
  iconLook(get = k => this.setting(k)) {
    let mode = get("iconColor");
    let color = get("iconColorCustom");
    if (mode === "accent") {
      mode = get("accentMode");
      color = get("accentColor");
    }
    return { mode, color: this.normalize(color) || "#027b6f" };
  },

  get DEFAULT_SETTINGS() {
    const out = {};
    for (const [key, rule] of Object.entries(this.SCHEMA)) {
      out[key] = Array.isArray(rule.def) ? rule.def.slice()
        : rule.def && typeof rule.def === "object" ? Object.assign({}, rule.def) : rule.def;
    }
    return out;
  },

  /** Zotero's eight annotation colors and the four extra colors of Zotero+ (design system “Better for Zotero”). */
  STOCK_COLORS: ["#ffd400", "#ff6666", "#5fb236", "#2ea8e5", "#a28ae5", "#e56eee", "#f19837", "#aaaaaa"],
  PLUS_COLORS: ["#2bc4a9", "#ff85b8", "#6b7ff0", "#b4d334"],

  /**
   * Group colors: eight slots in the order of Chrome's tab groups without
   * gray (blue, red, yellow, green, pink, purple, teal, orange). The
   * palettes of Better Annotations are mapped onto these slots by their
   * position in the Zotero+ order (see design system).
   */
  GROUP_SLOTS: [3, 1, 0, 2, 9, 4, 8, 6],

  /** Palettes of Better Annotations in the Zotero+ order (12 colors each). */
  BA_PALETTES: [
    ["palZoteroPlus", ["#ffd400", "#ff6666", "#5fb236", "#2ea8e5", "#a28ae5", "#e56eee", "#f19837", "#aaaaaa", "#2bc4a9", "#ff85b8", "#6b7ff0", "#b4d334"]],
    ["palPastel", ["#ffe9a3", "#ffb8b8", "#bfe8b5", "#aedaf2", "#cfc2f5", "#f3bdf2", "#ffd0a6", "#d9d9d9", "#aeeadb", "#ffc6de", "#bcc6f7", "#dcefa6"]],
    ["palPastelBold", ["#ffd966", "#ff8f8f", "#93d67f", "#7dc4ee", "#b29df2", "#eb8fe8", "#ffb26b", "#bdbdbd", "#73d9c1", "#ff9fc8", "#98a6f4", "#c8e36a"]],
    ["palNeon", ["#ffff33", "#ff4d4d", "#39ff14", "#00e5ff", "#bf5fff", "#ff3fd2", "#ff9f1c", "#c8c8c8", "#00ffc6", "#ff6ec7", "#6e7bff", "#c6ff00"]],
    ["palStrong", ["#fad51e", "#fa1e1e", "#1efa1e", "#1e9efa", "#6f1efa", "#dd1efa", "#fa851e", "#8c8c8c", "#1eface", "#fa1e8c", "#1e43fa", "#b8fa1e"]],
    ["palMuted", ["#b8ae7d", "#b87d7d", "#7db87d", "#7d9fb8", "#927db8", "#b07db8", "#b8987d", "#a8a8a8", "#7db8ac", "#b87d9a", "#7d87b8", "#a6b87d"]],
    ["palEarth", ["#d4a62a", "#c0613f", "#7a9a52", "#4f8a96", "#8d74a8", "#a35c8a", "#d9935f", "#a39b86", "#5f9e8f", "#c98a8a", "#5e6b9e", "#a3ad5a"]],
  ],

  /** Group palettes with eight colors each; “Better Tabs” is the default. */
  get PALETTES() {
    const pick = colors => this.GROUP_SLOTS.map(i => colors[i]);
    return [
      { key: "palTabs", colors: pick(this.BA_PALETTES[0][1]) },
      ...this.BA_PALETTES.slice(1).map(([key, colors]) => ({ key, colors: pick(colors) })),
      // “Custom”: the colors chosen in the settings (fewer than eight: the rest are free places)
      { key: "palCustom", colors: (this.setting("customPalette") || []).slice(0, 8), custom: true },
    ];
  },

  palette(key) {
    return this.PALETTES.find(p => p.key === key) || this.PALETTES[0];
  },

  // ---------------------------------------------------------------------
  // Project and strings
  // ---------------------------------------------------------------------

  /** Links for “Help and Links”. repo, zoteroMin and zoteroMax are read from manifest.json at startup. */
  PROJECT: {
    repo: "https://github.com/CorsiQa/zotero-better-tabs",
    get docs() {
      return this.repo + "#readme";
    },
    get releases() {
      return this.repo + "/releases";
    },
    get issues() {
      return this.repo + "/issues";
    },
    get featureRequest() {
      return this.repo + "/issues/new?template=feature_request.yml";
    },
    get bugReport() {
      return this.repo + "/issues/new?template=bug_report.yml";
    },
    license: "AGPL-3.0-or-later",
    zoteroMin: "10",
    zoteroMax: "11",
    // Projects of others only; the plugins of the family are not credited (design system, kit 1.2.0)
    credits: [],
  },

  /** Strings per language, loaded from content/locale/*.js. */
  STRINGS: {},

  /** Language code, display name, locale for dates. */
  LANGUAGES: [
    ["auto", null],
    ["en", "English", "en-US"],
    ["de", "Deutsch", "de-DE"],
    ["es", "Español", "es-ES"],
    ["fr", "Français", "fr-FR"],
    ["it", "Italiano", "it-IT"],
    ["ja", "日本語", "ja-JP"],
    ["pl", "Polski", "pl-PL"],
    ["pt", "Português", "pt-BR"],
    ["ru", "Русский", "ru-RU"],
    ["zh", "简体中文", "zh-CN"],
    ["zh-TW", "繁體中文", "zh-TW"],
  ],

  /** Map a Zotero locale (e.g. "de-AT") to a plugin language (as in Better Annotations). */
  mapLocale(locale) {
    const l = String(locale || "en").replace("_", "-").toLowerCase();
    if (/^zh-(tw|hk|mo|hant)/.test(l)) {
      return "zh-TW";
    }
    return l.split("-")[0];
  },

  /** A list in the language of the plugin: “A, B und C”. */
  listText(items) {
    try {
      return new Intl.ListFormat(this.lang, { style: "long", type: "conjunction" }).format(items.map(String));
    }
    catch (e) {
      return items.join(", ");
    }
  },

  get lang() {
    let l = this.Store && this.Store.data && this.Store.data.settings.language;
    if (!l || l === "auto") {
      try {
        l = this.mapLocale(Zotero.locale);
      }
      catch (e) {
        l = "en";
      }
    }
    return this.STRINGS[l] ? l : "en";
  },

  /** Get a translated string; {placeholders} are replaced. */
  S(key, args) {
    const table = this.STRINGS[this.lang] || this.STRINGS.en;
    let text = key in table ? table[key] : this.STRINGS.en[key];
    // Texts shared by the family (content/family-strings.js) come from the family UI kit
    if (text === undefined) {
      text = this.Kit ? this.Kit.text(this.lang, key, table.pluginName || this.STRINGS.en.pluginName) : undefined;
    }
    text ??= key;
    if (args && typeof text === "string") {
      for (const [k, v] of Object.entries(args)) {
        text = text.split("{" + k + "}").join(String(v));
      }
    }
    return text;
  },

  /**
   * Settings that belong to a function with a switch of its own: while the
   * function is off they act as this value (the stored value stays and
   * comes back when the function is switched on).
   */
  GATES: {
    windowTearOff: ["windowsEnabled", false],
    windowTabBar: ["windowsEnabled", false],
    autoGroup: ["autoGroupEnabled", "off"],
  },

  /** The value a setting acts with (see GATES); rawSetting: the stored one. */
  setting(key) {
    const gate = this.GATES[key];
    if (gate && !this.rawSetting(gate[0])) {
      return gate[1];
    }
    return this.rawSetting(key);
  },

  rawSetting(key) {
    // While the preview of the settings draws a value under the pointer in a list (it is not chosen yet)
    if (this.previewValues && key in this.previewValues) {
      return this.previewValues[key];
    }
    const s = this.Store && this.Store.data ? this.Store.data.settings : {};
    if (key in s) {
      return s[key];
    }
    const rule = this.SCHEMA[key];
    return rule ? (Array.isArray(rule.def) ? rule.def.slice() : rule.def) : undefined;
  },

  // ---------------------------------------------------------------------
  // Lifecycle
  // ---------------------------------------------------------------------
  async startup({ id, version, rootURI }) {
    this.id = id;
    this.version = version;
    this.rootURI = rootURI;
    Zotero.BetterTabs = this;

    await this.readManifest();
    await this.Store.init();
    try {
      await this.Groups.init();
    }
    catch (e) {
      this.logError(e);
    }
    try {
      this.TabsAPI.init();
    }
    catch (e) {
      this.logError(e);
    }
    try {
      this.UndoBridge.init();
    }
    catch (e) {
      this.logError(e);
    }
    for (const part of [this.Menus, this.CollectionOpen, this.AutoGroup]) {
      try {
        part.init();
      }
      catch (e) {
        this.logError(e);
      }
    }

    try {
      await Zotero.PreferencePanes.register({
        pluginID: id,
        id: this.PANE_ID,
        src: rootURI + "content/preferences.xhtml",
        label: this.S("pluginName"),
        // The small version of the logo: the pane list shows it at 16 to 20 px
        image: rootURI + "content/icons/icon-16.svg",
      });
    }
    catch (e) {
      this.logError(e);
    }

    this.Conflicts.init().catch(e => this.logError(e));
    this.logAddons().catch(e => this.logError(e));
    this.log("started, version " + version + ", " + this.TabsAPI.describe());

    // Main windows that are already open (plugin installed or updated while Zotero runs)
    this.TabBars.init();
    for (const win of this.TabBars.windows()) {
      this.onMainWindowLoad(win);
    }
    // W1–W3: tabs dragged into windows and back; tab bars of reader windows (Zotero 10)
    // S3: recently closed tabs and groups; T11: reading progress
    for (const part of [this.Windows, this.Closed, this.Progress]) {
      try {
        part.init();
      }
      catch (e) {
        this.logError(e);
      }
    }
  },

  /**
   * manifest.json is the single source for the repository URL and the
   * supported Zotero versions shown on the About tab.
   */
  async readManifest() {
    try {
      const m = JSON.parse(await Zotero.File.getContentsFromURLAsync(this.rootURI + "manifest.json"));
      const z = m.applications && m.applications.zotero;
      if (m.author) {
        this.PROJECT.author = m.author;
      }
      if (m.homepage_url) {
        this.PROJECT.repo = m.homepage_url.replace(/\/$/, "");
      }
      if (z) {
        this.PROJECT.zoteroMin = String(z.strict_min_version || "").replace(/(\.0)+$/, "");
        this.PROJECT.zoteroMax = String(z.strict_max_version || "").replace(/\.\*$/, "");
      }
    }
    catch (e) {
      this.logError(e);
    }
  },

  /**
   * Debug output: ID, name and version of every active plugin. Helps to
   * confirm the IDs of plugins in the conflict list (e.g. Ethereal Style,
   * whose current versions are only available as builds).
   */
  async logAddons() {
    const AM = this.Updates.addonManager();
    const addons = await AM.getAllAddons();
    const list = addons.filter(a => a && a.isActive && a.type === "extension")
      .map(a => a.id + " (" + a.name + " " + a.version + ")");
    this.log("active plugins: " + list.join("; "));
  },

  onMainWindowLoad(win) {
    this.log("main window loaded" + (win && win.Zotero_Tabs ? "" : " (no Zotero_Tabs)"));
    this.TabBars.attach(win);
    try {
      this.Menus.attachView(win);
    }
    catch (e) {
      this.logError(e);
    }
    this.motionNotice(win);
  },

  /**
   * Once after the installation: Better Tabs animates although the system
   * asks for reduced motion (on Windows: animation effects off). Say so and
   * where to change it. Checked once; the card “Timing and Animations” shows
   * the same notice whenever it applies.
   */
  motionNotice(win) {
    try {
      if (this.setting("motionNoticeShown")) {
        return;
      }
      const show = this.setting("animations") && this.setting("ignoreReducedMotion") && this.systemReducesMotion(win);
      this.Store.setSetting("motionNoticeShown", true).catch(e => this.logError(e));
      if (show) {
        // After the window has settled, so that the notice is not lost in the start of Zotero
        win.setTimeout(() => this.notify(this.S("motionNotice")), 2500);
      }
    }
    catch (e) {
      this.logError(e);
    }
  },

  onMainWindowUnload(win) {
    this.TabBars.detach(win);
    try {
      this.Menus.detachView(win);
    }
    catch (e) {
      this.logError(e);
    }
  },

  shutdown() {
    for (const part of [this.AutoGroup, this.CollectionOpen, this.Menus, this.Shortcuts, this.Progress, this.Closed, this.Windows, this.TabBars, this.UndoBridge, this.Groups, this.Conflicts, this.TabsAPI, this.Previews]) {
      try {
        part && part.shutdown && part.shutdown();
      }
      catch (e) {
        this.logError(e);
      }
    }
    if (Zotero.BetterTabs === this) {
      delete Zotero.BetterTabs;
    }
  },

  // ---------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------
  log(msg) {
    Zotero.debug("[BetterTabs] " + msg);
  },

  logError(e) {
    Zotero.debug("[BetterTabs] Error: " + (e && e.stack ? e.stack : e));
    try {
      Zotero.logError(e);
    }
    catch (_) {}
  },

  /**
   * Closing an open panel (group menu, list of open tabs) on any action
   * outside of it. A mousedown in the document is not enough on Windows:
   * the free parts of the tab bar and the title bar belong to the window
   * frame there (“window dragging”) and send no mouse events, and opening a
   * menu of the menu bar does not reach the document either. So while a
   * panel is open the window is not draggable (as with Zotero's own menus),
   * a popup that opens elsewhere closes the panel, and so does the focus
   * moving into another document (reader, item pane) or another window.
   * inside(target) says whether an element belongs to the panel; returns the
   * function that ends the watching.
   */
  watchOutside(win, { inside, close, focusRoot = null }) {
    const doc = win.document;
    const root = doc.documentElement;
    // A click inside that opens a system dialog (color picker “System…”) blurs the window: not a reason to close
    let lastInside = 0;
    const recent = () => Date.now() - lastInside < 400;
    const onDown = (e) => {
      if (!inside(e.target)) {
        close();
      }
      else {
        lastInside = Date.now();
      }
    };
    const onBlur = () => {
      if (!recent()) {
        close();
      }
    };
    const onPopup = (e) => {
      const t = e.target;
      // Popups of the plugin itself, submenus inside the panel and tooltips do not count
      if (t && t.localName !== "tooltip" && !inside(t) && !(t.closest && t.closest("[id^='btabs-']"))) {
        close();
      }
    };
    const onFocus = () => {
      win.setTimeout(() => {
        if (recent()) {
          return;
        }
        const a = doc.activeElement;
        if (!doc.hasFocus() || (a && a !== doc.body && a !== root && !inside(a))) {
          close();
        }
      }, 0);
    };
    root.classList.add("btabs-nodrag");
    doc.addEventListener("mousedown", onDown, true);
    doc.addEventListener("popupshowing", onPopup, true);
    focusRoot && focusRoot.addEventListener("focusout", onFocus);
    win.addEventListener("blur", onBlur);
    return () => {
      root.classList.remove("btabs-nodrag");
      doc.removeEventListener("mousedown", onDown, true);
      doc.removeEventListener("popupshowing", onPopup, true);
      focusRoot && focusRoot.removeEventListener("focusout", onFocus);
      win.removeEventListener("blur", onBlur);
    };
  },

  /**
   * Drag an edge to change a width. A transparent layer covers the window
   * while dragging: it keeps the cursor, stops hover effects (tooltips,
   * previews, unfolding) under the pointer and keeps the title bar of the
   * window from reacting; the width changes at most once per frame.
   * onMove(dx) gets the distance from the start, onEnd(moved) the end.
   */
  dragEdge(e, host, { onMove, onEnd }) {
    const doc = host.ownerDocument;
    const win = doc.defaultView;
    const layer = doc.createElementNS("http://www.w3.org/1999/xhtml", "div");
    layer.className = "btabs-drag-layer";
    layer.setAttribute("style", "position:fixed;inset:0;z-index:2147483647;cursor:ew-resize;background:transparent;-moz-window-dragging:no-drag");
    host.append(layer);
    const startX = e.clientX;
    let x = startX;
    let frame = null;
    const move = (ev) => {
      x = ev.clientX;
      ev.preventDefault();
      ev.stopPropagation();
      if (frame === null) {
        frame = win.requestAnimationFrame(() => {
          frame = null;
          onMove(x - startX);
        });
      }
    };
    const up = (ev) => {
      ev.stopPropagation();
      doc.removeEventListener("mousemove", move, true);
      doc.removeEventListener("mouseup", up, true);
      if (frame !== null) {
        win.cancelAnimationFrame(frame);
        frame = null;
        onMove(x - startX);
      }
      layer.remove();
      onEnd(x !== startX);
    };
    doc.addEventListener("mousemove", move, true);
    doc.addEventListener("mouseup", up, true);
  },

  /**
   * Delay before an element appears on hover, in ms: the one delay of the
   * card “Timing and Animations”, or the element's own (advanced).
   * kind: tooltip | preview | popout | unfold.
   */
  delay(kind, get = k => this.setting(k)) {
    const key = { tooltip: "tooltipDelay", preview: "hoverPreviewDelay", popout: "popoutDelay", unfold: "pinnedNameDelay" }[kind];
    return get("delaysSeparate") && key ? get(key) : get("hoverDelay");
  },

  /** Whether animations may run in a window: setting “Animations” and the system's “reduced motion”. */
  motionAllowed(win) {
    if (!this.setting("animations")) {
      return false;
    }
    return !this.systemReducesMotion(win) || this.setting("ignoreReducedMotion");
  },

  systemReducesMotion(win) {
    try {
      return !!(win || Zotero.getMainWindow()).matchMedia("(prefers-reduced-motion: reduce)").matches;
    }
    catch (e) {
      return false;
    }
  },

  /** setTimeout via the main window (not guaranteed to exist in the plugin scope). */
  setTimeout(fn, ms) {
    const win = Zotero.getMainWindow && Zotero.getMainWindow();
    if (win) {
      return win.setTimeout(fn, ms || 0);
    }
    Zotero.Promise.delay(ms || 0).then(fn);
    return 0;
  },

  /** Normalize a color to "#rrggbb" (lower case); null if invalid. */
  normalize(color) {
    if (typeof color !== "string") {
      return null;
    }
    const c = color.trim().toLowerCase();
    if (/^#[0-9a-f]{6}$/.test(c)) {
      return c;
    }
    if (/^#[0-9a-f]{3}$/.test(c)) {
      return "#" + c[1] + c[1] + c[2] + c[2] + c[3] + c[3];
    }
    if (/^[0-9a-f]{6}$/.test(c)) {
      return "#" + c;
    }
    const m = c.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
    if (m) {
      return "#" + [m[1], m[2], m[3]].map(v => Math.max(0, Math.min(255, +v)).toString(16).padStart(2, "0")).join("");
    }
    return null;
  },

  /** "#rrggbb" → { h: 0–360, s: 0–1, v: 0–1 }. */
  hexToHsv(hex) {
    const n = parseInt(hex.slice(1), 16);
    const r = (n >> 16 & 255) / 255;
    const g = (n >> 8 & 255) / 255;
    const b = (n & 255) / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const d = max - min;
    let h = 0;
    if (d) {
      if (max === r) {
        h = ((g - b) / d) % 6;
      }
      else if (max === g) {
        h = (b - r) / d + 2;
      }
      else {
        h = (r - g) / d + 4;
      }
      h *= 60;
      if (h < 0) {
        h += 360;
      }
    }
    return { h, s: max ? d / max : 0, v: max };
  },

  hsvToHex({ h, s, v }) {
    const f = (n) => {
      const k = (n + h / 60) % 6;
      return v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
    };
    return "#" + [f(5), f(3), f(1)].map(x => Math.round(x * 255).toString(16).padStart(2, "0")).join("");
  },

  /** Relative luminance (WCAG) of "#rrggbb". */
  luminance(hex) {
    const n = parseInt(hex.slice(1), 16);
    const lin = (c) => {
      const x = c / 255;
      return x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * lin(n >> 16 & 255) + 0.7152 * lin(n >> 8 & 255) + 0.0722 * lin(n & 255);
  },

  /** Text color on a filled color: ink or white, whichever has more contrast. */
  textOn(hex) {
    const c = this.normalize(hex);
    if (!c) {
      return "#1f2330";
    }
    const L = this.luminance(c);
    const onInk = (L + 0.05) / (this.luminance("#1f2330") + 0.05);
    const onWhite = 1.05 / (L + 0.05);
    return onInk >= onWhite ? "#1f2330" : "#ffffff";
  },

  uid(prefix) {
    return (prefix || "id") + "_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  },

  /** Open the settings; delayed so that a menu can close first. */
  openPrefs() {
    this.setTimeout(() => {
      try {
        if (Zotero.Utilities?.Internal?.openPreferences) {
          Zotero.Utilities.Internal.openPreferences(this.PANE_ID);
          return;
        }
        Zotero.getMainWindow().openDialog("chrome://zotero/content/preferences/preferences.xhtml", "zotero-prefs",
          "chrome,titlebar,toolbar,centerscreen,resizable=yes", { pane: this.PANE_ID });
      }
      catch (e) {
        this.logError(e);
      }
    }, 120);
  },

  /** Remember a color chosen in the picker (at most 12, newest first). */
  async addRecentColor(color) {
    const c = this.normalize(color);
    if (!c) {
      return;
    }
    const list = [c, ...(this.setting("recentColors") || []).filter(x => x !== c)].slice(0, 12);
    await this.Store.setSetting("recentColors", list);
  },

  notify(text) {
    try {
      const pw = new Zotero.ProgressWindow();
      pw.changeHeadline(this.S("pluginName"));
      pw.addDescription(text);
      pw.show();
      pw.startCloseTimer(Math.min(12000, Math.max(5000, String(text).length * 60)));
    }
    catch (e) {
      this.log(text);
    }
  },
};

// -------------------------------------------------------------------------
// Icons: line icons drawn like Zotero's own 16 px icons
// (adapted from Better Annotations, content/core.js, commit 775e8db)
// -------------------------------------------------------------------------
BetterTabs.Icons = {
  /** Icon kind of the group icon chosen in the settings. */
  GROUP: { stack: "gStack", tabs: "tabs", layers: "gLayers", grid: "gGrid", folder: "folder" },

  group(doc, size, choice) {
    return this.make(doc, this.GROUP[choice || BetterTabs.setting("groupIcon")] || "gStack", size);
  },

  /**
   * Line icon in the current text color. kind: globe, close, chevron,
   * tabs, power. size: displayed size in px (the grid is 16 units, chevron 8).
   */
  make(doc, kind, size) {
    const NS = "http://www.w3.org/2000/svg";
    const svg = doc.createElementNS(NS, "svg");
    const grid = kind === "chevron" ? 8 : 16;
    const px = size || grid;
    svg.setAttribute("width", String(px));
    svg.setAttribute("height", String(px));
    svg.setAttribute("viewBox", "0 0 " + grid + " " + grid);
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("data-btabs-icon", kind);
    const stroke = Math.round((grid / px) * 1000) / 1000;
    const line = (d) => {
      const el = doc.createElementNS(NS, "path");
      el.setAttribute("d", d);
      el.setAttribute("style", "fill:none;stroke:currentColor;stroke-width:" + stroke + ";stroke-linecap:round;stroke-linejoin:round");
      svg.append(el);
    };
    switch (kind) {
      case "globe":
        line("M8 1.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM1.5 8h13M8 1.5c1.8 1.8 2.6 4 2.6 6.5S9.8 12.7 8 14.5M8 1.5C6.2 3.3 5.4 5.5 5.4 8s.8 4.7 2.6 6.5");
        break;
      case "close":
        line("M4.5 4.5l7 7M11.5 4.5l-7 7");
        break;
      case "chevron":
        line("M1 2.75 4 5.75 7 2.75");
        break;
      case "tabs":
        // A tab row: two tabs on a baseline
        line("M1.5 13.5V5.5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v8M7.5 13.5V7.5a1 1 0 0 1 1-1h5a1 1 0 0 1 1 1v6M.5 13.5h15");
        break;
      case "power":
        // Back to Zotero's tab bar
        line("M8 1.5v6M4.8 3.6a5.5 5.5 0 1 0 6.4 0");
        break;
      case "document":
        line("M3.5 1.5h6l3 3v10h-9zM9.5 1.5v3h3");
        break;
      case "library":
        line("M2.5 2.5v11M5.5 2.5v11M8.5 3l3.2 10.5M1.5 13.5h13");
        break;
      case "folder":
        // Zotero's collection icon
        line("M1.5 4.5v8a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V6.5a1 1 0 0 0-1-1H7.6L6.1 3.5H2.5a1 1 0 0 0-1 1zM1.5 7.5h13");
        break;
      // Icons of groups (setting “Group icon”)
      case "gStack":
        // Two sheets, one behind the other
        line("M3.5 5.5h6a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1h-6a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1zM5.5 5.5v-2a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1h-2");
        break;
      case "gLayers":
        line("M8 1.75l6.5 3.25L8 8.25 1.5 5zM1.5 8.1l6.5 3.25 6.5-3.25M1.5 11.1l6.5 3.25 6.5-3.25");
        break;
      case "gGrid":
        line("M3 2.5h3a.5.5 0 0 1 .5.5v3a.5.5 0 0 1-.5.5H3a.5.5 0 0 1-.5-.5V3a.5.5 0 0 1 .5-.5zM10 2.5h3a.5.5 0 0 1 .5.5v3a.5.5 0 0 1-.5.5h-3a.5.5 0 0 1-.5-.5V3a.5.5 0 0 1 .5-.5zM3 9.5h3a.5.5 0 0 1 .5.5v3a.5.5 0 0 1-.5.5H3a.5.5 0 0 1-.5-.5v-3a.5.5 0 0 1 .5-.5zM10 9.5h3a.5.5 0 0 1 .5.5v3a.5.5 0 0 1-.5.5h-3a.5.5 0 0 1-.5-.5v-3a.5.5 0 0 1 .5-.5z");
        break;
      case "trash":
        // Bin with lid: deleting a list (custom palette)
        line("M2.5 4.5h11M6 4.5V3a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v1.5M4 4.5l.7 8.6a1 1 0 0 0 1 .9h4.6a1 1 0 0 0 1-.9l.7-8.6M6.75 7v4.5M9.25 7v4.5");
        break;
      case "search":
        line("M7 2.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zM10.3 10.3l3.7 3.7");
        break;
      case "sort":
        // Arrow down and arrow up side by side
        line("M4.5 2.5v11M2 11l2.5 2.5L7 11M11.5 13.5v-11M9 5l2.5-2.5L14 5");
        break;
      case "filter":
        // Funnel
        line("M1.5 2.5h13l-5 6v4.5l-3 1.5v-6z");
        break;
      case "bookmark":
        line("M4 1.5h8a.5.5 0 0 1 .5.5v12.5L8 11.5l-4.5 3V2a.5.5 0 0 1 .5-.5z");
        break;
      case "newWindow":
        // A window with an arrow out of it
        line("M9.5 2.5h-6a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1v-6M2.5 5.5h5M10.5 1.5h4v4M14.5 1.5l-6 6");
        break;
      case "documentFilled": {
        // Document in the color of its group (currentColor), with a lighter fold
        const body = doc.createElementNS(NS, "path");
        body.setAttribute("d", "M3 1.5a1 1 0 0 1 1-1h5.6L13 3.9V14.5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z");
        body.setAttribute("style", "fill:currentColor");
        const fold = doc.createElementNS(NS, "path");
        fold.setAttribute("d", "M9.5 .5v3.4H13");
        fold.setAttribute("style", "fill:none;stroke:#fff;stroke-opacity:.55;stroke-width:1");
        svg.append(body, fold);
        break;
      }
    }
    return svg;
  },
};

// -------------------------------------------------------------------------
// Store: settings in a JSON file in the Zotero data directory
// (adapted from Better Annotations, content/core.js, commit 775e8db).
// Groups and pins follow in groups.json (roadmap F4).
// -------------------------------------------------------------------------
BetterTabs.Store = {
  dir: null,
  path: null,
  data: null,
  _lastRaw: null,
  _listeners: new Set(),

  get SB() {
    return BetterTabs;
  },

  join(...parts) {
    return parts.join(Zotero.isWin ? "\\" : "/");
  },

  /** Observers for changes (“settings”). */
  onChange(fn) {
    this._listeners.add(fn);
    return () => this._listeners.delete(fn);
  },

  emit(what, key) {
    for (const fn of [...this._listeners]) {
      try {
        fn(what, key);
      }
      catch (e) {
        this.SB.logError(e);
      }
    }
  },

  async readJSON(path) {
    let raw;
    try {
      raw = await Zotero.File.getContentsAsync(path);
    }
    catch (e) {
      return { raw: null, data: null }; // file missing
    }
    try {
      return { raw, data: JSON.parse(raw) };
    }
    catch (e) {
      this.SB.logError(e);
      try {
        await Zotero.File.putContentsAsync(path + ".broken-" + Date.now(), raw);
      }
      catch (_) {}
      return { raw: null, data: null };
    }
  },

  async init() {
    this.dir = this.join(Zotero.DataDirectory.dir, this.SB.DATA_DIR);
    this.path = this.join(this.dir, "settings.json");
    const { raw, data } = await this.readJSON(this.path);
    this.data = this.sanitize(data);
    if (data) {
      this._lastRaw = raw;
      // Older file: write it again in the new form (the old one stays as settings.json.bak)
      if ((Number(data.version) || 1) < this.data.version) {
        await this.persist();
      }
      return;
    }
    await this.persist();
  },

  clampInt(v, min, max, fallback) {
    const n = parseInt(v, 10);
    if (!Number.isFinite(n)) {
      return fallback;
    }
    return Math.max(min, Math.min(max, n));
  },

  /** One value checked against its rule; undefined if invalid. */
  cleanValue(rule, v) {
    switch (rule.type) {
      case "bool":
        return typeof v === "boolean" ? v : undefined;
      case "int":
        return v === undefined || v === null || v === "" ? undefined : this.clampInt(v, rule.min, rule.max, rule.def);
      case "enum":
        return rule.values.includes(v) ? v : undefined;
      case "string":
        return typeof v === "string" ? v.slice(0, rule.max || 200) : undefined;
      case "list": {
        if (!Array.isArray(v)) {
          return undefined;
        }
        let list = v.filter(x => typeof x === "string").map(x => x.slice(0, 200));
        if (rule.values) {
          list = list.filter(x => rule.values.includes(x));
        }
        return list.filter((x, i, a) => a.indexOf(x) === i).slice(0, 200);
      }
      case "shortcuts": {
        if (!v || typeof v !== "object" || Array.isArray(v)) {
          return undefined;
        }
        const out = {};
        for (const [action, combo] of Object.entries(v)) {
          if (this.SB.Shortcuts && this.SB.Shortcuts.ACTIONS[action] && typeof combo === "string") {
            out[action] = this.SB.Shortcuts.normalize(combo);
          }
        }
        return out;
      }
      case "color": {
        const c = this.SB.normalize(v);
        return c || undefined;
      }
      case "colors":
        return Array.isArray(v)
          ? v.map(c => this.SB.normalize(c)).filter(Boolean).filter((c, i, a) => a.indexOf(c) === i).slice(0, 12)
          : undefined;
    }
    return undefined;
  },

  /**
   * Version 1 → 2 (fifth iteration): the group tab had a surface and a marker for
   * each state, the member tabs could add an area and a tinted icon. Now there
   * is one style for the group tab (optionally another while collapsed) and one
   * for the member tabs; pinned tabs stand behind a line by default.
   */
  migrateMarks(s) {
    const head = (surface, marker) => {
      if (surface === "border" || surface === "fill") {
        return surface;
      }
      return { dot: "dot", square: "square", chip: "square", edge: "barLeft" }[marker] || (surface === "none" ? "none" : undefined);
    };
    if (s.headExpandedSurface !== undefined || s.headExpandedMarker !== undefined) {
      const exp = head(s.headExpandedSurface, s.headExpandedMarker);
      const col = head(s.headCollapsedSurface, s.headCollapsedMarker);
      if (exp) {
        s.headStyle = exp;
      }
      if (col && col !== exp) {
        s.headCollapsedDiffers = true;
        s.headStyleCollapsed = col;
      }
    }
    const member = { bar: "barBottom", edge: "barLeft", fill: "lightFill" }[s.memberStyle];
    if (member) {
      s.memberStyle = member;
    }
    if (s.groupArea && (s.memberStyle === "none" || s.memberStyle === undefined)) {
      s.memberStyle = "area";
    }
    else if (s.tintIcon && (s.memberStyle === "none" || s.memberStyle === undefined)) {
      s.memberStyle = "icon";
    }
    if (s.separatorPinned === false) {
      delete s.separatorPinned;
    }
  },

  /** Turn unknown or broken content into a valid data object. */
  sanitize(input) {
    const SB = this.SB;
    const out = { version: 11, settings: SB.DEFAULT_SETTINGS };
    const s = Object.assign({}, input && typeof input === "object" && input.settings && typeof input.settings === "object" ? input.settings : {});
    // Values renamed in 1.0.0-beta.1 during development
    for (const k of ["headCollapsedMarker", "headExpandedMarker"]) {
      if (s[k] === "chip") {
        s[k] = "square";
      }
    }
    if (s.libWidthMode === "zotero" || s.libWidthMode === "range") {
      s.libWidthMode = "flexible";
    }
    const from = Number(input && input.version) || 1;
    // Version 3 (ninth iteration): shorter animations by default; the old default 240 ms becomes the new one
    if (from < 3 && s.animationDuration === 240) {
      delete s.animationDuration;
    }
    // Version 4 (tenth iteration): up to version 3 every value was stored, so new defaults never reached anyone.
    // Values equal to an old default become the new default; from now on only changed values are stored (persist).
    if (from < 4) {
      const old = { hoverPreviewSize: "page", hoverPreviewHeight: 160, hoverPreviewDelay: 700 };
      for (const [k, v] of Object.entries(old)) {
        if (s[k] === v) {
          delete s[k];
        }
      }
    }
    // Twenty-third iteration: functions got switches of their own
    if (s.autoGroup === "off") {
      delete s.autoGroup;
      s.autoGroupEnabled = false;
    }
    else if (typeof s.autoGroup === "string" && !("autoGroupEnabled" in s)) {
      s.autoGroupEnabled = true;
    }
    if (!("windowsEnabled" in s) && (s.windowTearOff === true || s.windowTabBar === true)) {
      s.windowsEnabled = true;
      // The parts are on by default now: a part that was off stays off
      s.windowTearOff = s.windowTearOff === true;
      s.windowTabBar = s.windowTabBar === true;
    }
    if (from < 5) {
      // The frame got a slider and another scale
      delete s.tabFrameWidth;
      delete s.tabFrameStrength;
      // A shortcut map saved while an action had no default yet holds "" for it: the default applies now
      if (s.shortcuts && typeof s.shortcuts === "object") {
        s.shortcuts = Object.assign({}, s.shortcuts);
        for (const a of ["undo", "nextGroup", "previousGroup", "collapseAllGroups", "expandAllGroups", "toggleAllGroups"]) {
          if (s.shortcuts[a] === "") {
            delete s.shortcuts[a];
          }
        }
      }
    }
    // Twenty-sixth iteration: the highlight of the open pinned group is a choice
    if (typeof s.pinActiveMark === "boolean") {
      s.pinActiveMark = s.pinActiveMark ? "ring" : "off";
    }
    // Twenty-fifth iteration: the number of tabs is one choice; “gray” icons got the name of the accent color
    if (typeof s.groupCount === "boolean") {
      s.groupCount = s.groupCount ? (s.groupCountPosition === "badge" ? "badge" : "after") : "off";
    }
    delete s.groupCountPosition;
    if (s.iconColor === "none") {
      s.iconColor = "gray";
    }
    // Fifteenth iteration: one setting with three values for the icon of the tabs
    if (s.tabIcon === undefined && ("showIcon" in s || "itemTypeIcon" in s)) {
      if (s.showIcon === false) {
        s.tabIcon = "none";
      }
      else if (s.itemTypeIcon === false) {
        s.tabIcon = "document";
      }
    }
    // Data from before the fifth iteration still has the old keys of the markings
    if (["headExpandedSurface", "headExpandedMarker", "markStrength", "fillStrength", "groupArea", "tintIcon"].some(k => k in s)) {
      this.migrateMarks(s);
    }
    // Version 7 (twenty-sixth iteration): strength of the markings in five steps of half a pixel (1–3 px) instead of ten from 0.5 px
    if (from < 7 && Number.isFinite(Number(s.markSize))) {
      s.markSize = Math.max(1, Math.min(5, Math.round(Number(s.markSize)) - 1));
    }
    // Version 8 (twenty-eighth iteration): unfolding is one choice per element (off, push, overlay) instead of the
    // card “Unfold on Hover” with switches; pinned groups have a choice of their own. The library tab unfolds in
    // every width now, so its old switch counts only where it took effect (the square).
    if (from < 8) {
      const cardOff = s.unfoldEnabled === false;
      const libOff = cardOff || s.libHoverExpand === false;
      const pinOff = cardOff || s.pinHoverExpand === false;
      const mode = v => (v === "overlay" ? "overlay" : "push");
      if (libOff) {
        s.libUnfold = "off";
      }
      else if ("libUnfold" in s) {
        s.libUnfold = mode(s.libUnfold);
      }
      if (pinOff) {
        s.pinUnfold = "off";
        s.pinGroupUnfold = "off";
      }
      else if ("pinUnfold" in s) {
        s.pinUnfold = mode(s.pinUnfold);
        s.pinGroupUnfold = s.pinUnfold;
      }
      delete s.unfoldEnabled;
      delete s.libHoverExpand;
      delete s.pinHoverExpand;
      // A delay changed by hand stays as it was: the delays are then set one by one
      if (["tooltipDelay", "hoverPreviewDelay", "popoutDelay", "pinnedNameDelay"].some(k => k in s)) {
        s.delaysSeparate = true;
      }
      // Reading progress is off by default; values saved while testing it go back to the default once
      if (!(input && input.imported)) {
        delete s.readingProgress;
      }
    }
    // Version 9 (twenty-ninth iteration): the card “Open Collections” with its switch became two entries of the card “Menus”
    if (from < 9) {
      if (s.collectionMenu === false) {
        s.menuCollectionOpenAll = false;
        s.menuCollectionOpenGroup = false;
      }
      delete s.collectionMenu;
    }
    // Version 10 (thirtieth iteration, design system “Better for Zotero”): a part that can be off and has variants is one
    // choice with “Off”, not a checkbox plus a second choice. The icon in the group tab: groupHeadIcon → groupIcon “off”;
    // the collapsed group tab: headCollapsedDiffers → headStyleCollapsed “same” (the old default of the style was “fill”)
    if (from < 10) {
      if (s.groupHeadIcon === false) {
        s.groupIcon = "off";
      }
      delete s.groupHeadIcon;
      if (s.headCollapsedDiffers === true) {
        s.headStyleCollapsed = s.headStyleCollapsed || "fill";
      }
      else if (s.headCollapsedDiffers !== undefined || s.headStyleCollapsed !== undefined) {
        delete s.headStyleCollapsed;
      }
      delete s.headCollapsedDiffers;
    }
    // Version 11 (2026-12-06): animations last 160 ms in all plugins (design system 1.8). A stored duration that was a
    // default before (120 ms until 2026-12-04, 200 ms in the test versions of 2026-12-04 to 2026-12-06) follows the new
    // default; any other chosen duration stays.
    if (from < 11 && (s.animationDuration === 120 || s.animationDuration === 200)) {
      delete s.animationDuration;
    }
    for (const [key, rule] of Object.entries(SB.SCHEMA)) {
      const v = this.cleanValue(rule, s[key]);
      if (v !== undefined) {
        out.settings[key] = v;
      }
    }
    if (out.settings.language !== "auto" && !SB.LANGUAGES.some(([code]) => code === out.settings.language)) {
      out.settings.language = "auto";
    }
    for (const [a, b] of [["tabMinWidth", "tabMaxWidth"]]) {
      if (out.settings[b] < out.settings[a]) {
        out.settings[b] = out.settings[a];
      }
    }
    return out;
  },

  /**
   * Only values that differ from the default are written: a default that
   * changes in a later version reaches everyone who has not changed it.
   */
  stored() {
    const defs = this.SB.DEFAULT_SETTINGS;
    const settings = {};
    for (const [key, value] of Object.entries(this.data.settings)) {
      if (JSON.stringify(value) !== JSON.stringify(defs[key])) {
        settings[key] = value;
      }
    }
    return Object.assign({}, this.data, { settings });
  },

  async persist() {
    const json = JSON.stringify(this.stored(), null, 2);
    await Zotero.File.createDirectoryIfMissingAsync(this.dir);
    if (this._lastRaw && this._lastRaw !== json) {
      try {
        await Zotero.File.putContentsAsync(this.path + ".bak", this._lastRaw);
      }
      catch (e) {
        this.SB.logError(e);
      }
    }
    await Zotero.File.putContentsAsync(this.path, json);
    this._lastRaw = json;
  },

  /** Several settings at once, stored once; listeners hear about each key. */
  async setSettings(values) {
    for (const [key, value] of Object.entries(values)) {
      const rule = this.SB.SCHEMA[key];
      if (!rule) {
        throw new Error("unknown setting " + key);
      }
      const v = this.cleanValue(rule, value);
      this.data.settings[key] = v === undefined ? rule.def : v;
    }
    await this.persist();
    for (const key of Object.keys(values)) {
      this.emit("settings", key);
    }
  },

  async setSetting(key, value) {
    const rule = this.SB.SCHEMA[key];
    if (!rule) {
      throw new Error("unknown setting " + key);
    }
    const v = this.cleanValue(rule, value);
    this.data.settings[key] = v === undefined ? rule.def : v;
    await this.persist();
    this.emit("settings", key);
  },

  /** Reset some settings to their defaults (a card or a tab of the settings). */
  async resetKeys(keys) {
    const defs = this.SB.DEFAULT_SETTINGS;
    for (const key of keys) {
      if (key in defs) {
        this.data.settings[key] = defs[key];
      }
    }
    await this.persist();
    this.emit("settings", null);
  },

  /** Reset all settings except language, the open tab and internal lists. */
  async resetSettings() {
    const keep = ["language", "uiTab", "uiAdvanced", "recentColors", "conflictDismissed", "conflictWarned", "motionNoticeShown"];
    const next = this.SB.DEFAULT_SETTINGS;
    for (const key of keep) {
      next[key] = this.data.settings[key];
    }
    this.data.settings = next;
    await this.persist();
    this.emit("settings", null);
  },

  /** Settings that stay on this computer and are not exported. */
  LOCAL: ["uiTab", "uiAdvanced", "conflictDismissed", "conflictWarned", "motionNoticeShown"],

  /** Content of an export file (E1); the format has a version for later additions (saved groups). */
  exportSettings() {
    const settings = {};
    for (const [key, value] of Object.entries(this.data.settings)) {
      if (!this.LOCAL.includes(key)) {
        settings[key] = value;
      }
    }
    return {
      format: "better-tabs-settings",
      version: 1,
      plugin: this.SB.version || null,
      exported: new Date().toISOString(),
      settings,
    };
  },

  /** Take over the settings of an export file; unknown or broken values are dropped. Returns the number of settings. */
  async importSettings(obj) {
    if (!obj || typeof obj !== "object" || obj.format !== "better-tabs-settings" || !obj.settings || typeof obj.settings !== "object") {
      throw new Error(this.SB.S("importNotSettings"));
    }
    // An export holds the values of its time as they are: no migration of old defaults. An export from before the
    // twenty-eighth iteration has the old switches of unfolding; they become the new choices.
    const old = ["unfoldEnabled", "libHoverExpand", "pinHoverExpand"].some(k => k in obj.settings);
    const old8 = "collectionMenu" in obj.settings;
    const clean = this.sanitize({ version: old ? 7 : old8 ? 8 : 9, settings: obj.settings, imported: true }).settings;
    const keys = new Set(Object.keys(obj.settings));
    old && ["libUnfold", "pinUnfold", "pinGroupUnfold", "delaysSeparate"].forEach(k => keys.add(k));
    (old || old8) && ["menuCollectionOpenAll", "menuCollectionOpenGroup"].forEach(k => keys.add(k));
    let n = 0;
    for (const key of keys) {
      if (key in this.SB.SCHEMA && !this.LOCAL.includes(key)) {
        this.data.settings[key] = clean[key];
        n++;
      }
    }
    await this.persist();
    this.emit("settings", null);
    return n;
  },
};

// -------------------------------------------------------------------------
// Updates: uses Zotero's add-on manager and therefore the same
// update_url from manifest.json as the automatic update check.
// (taken over from Better Annotations, content/core.js, commit 775e8db)
// -------------------------------------------------------------------------
BetterTabs.Updates = {
  state: { status: "idle", version: null, install: null, checked: null },
  _listeners: new Set(),

  get SB() {
    return BetterTabs;
  },

  onChange(fn) {
    this._listeners.add(fn);
    return () => this._listeners.delete(fn);
  },

  set(state) {
    this.state = Object.assign({ version: null, install: null, checked: this.state.checked, autoUpdate: this.state.autoUpdate }, state);
    for (const fn of [...this._listeners]) {
      try {
        fn(this.state);
      }
      catch (e) {
        this.SB.logError(e);
      }
    }
  },

  addonManager() {
    try {
      return ChromeUtils.importESModule("resource://gre/modules/AddonManager.sys.mjs").AddonManager;
    }
    catch (e) {
      return ChromeUtils.import("resource://gre/modules/AddonManager.jsm").AddonManager;
    }
  },

  /** Does Zotero install updates of this plugin by itself? */
  autoUpdateEnabled(AM, addon) {
    try {
      const v = addon.applyBackgroundUpdates;
      if (v === AM.AUTOUPDATE_DISABLE) {
        return false;
      }
      if (v === AM.AUTOUPDATE_ENABLE) {
        return true;
      }
      return AM.autoUpdateDefault !== false;
    }
    catch (e) {
      return null;
    }
  },

  async enableAutoUpdates() {
    const AM = this.addonManager();
    const addon = await AM.getAddonByID(this.SB.id);
    if (!addon) {
      return;
    }
    addon.applyBackgroundUpdates = AM.autoUpdateDefault ? AM.AUTOUPDATE_DEFAULT : AM.AUTOUPDATE_ENABLE;
    this.set(Object.assign({}, this.state, { autoUpdate: true }));
  },

  /** Ask Zotero's add-on manager for a newer version; the result goes to this.state. */
  async check() {
    if (this.state.status === "checking" || this.state.status === "installing") {
      return this.state;
    }
    this.set({ status: "checking" });
    try {
      const AM = this.addonManager();
      const addon = await AM.getAddonByID(this.SB.id);
      if (!addon) {
        throw new Error("add-on not found");
      }
      this.state.autoUpdate = this.autoUpdateEnabled(AM, addon);
      const result = await new Promise((resolve) => {
        let available = null;
        let settled = false;
        const finish = (r) => {
          if (!settled) {
            settled = true;
            resolve(r);
          }
        };
        addon.findUpdates({
          onUpdateAvailable: (a, install) => {
            available = install;
          },
          onNoUpdateAvailable: () => {},
          onUpdateFinished: (a, error) => {
            if (error) {
              finish({ status: "error" });
            }
            else if (available) {
              finish({ status: "available", version: available.version, install: available });
            }
            else {
              finish({ status: "current" });
            }
          },
        }, AM.UPDATE_WHEN_USER_REQUESTED);
        this.SB.setTimeout(() => finish({ status: "error" }), 30000);
      });
      this.set(Object.assign(result, { checked: new Date().toISOString() }));
    }
    catch (e) {
      this.SB.logError(e);
      this.set({ status: "error" });
    }
    return this.state;
  },

  install() {
    const install = this.state.install;
    if (!install) {
      return;
    }
    const version = this.state.version;
    this.set({ status: "installing", version, install });
    try {
      install.addListener({
        onInstallEnded: () => this.set({ status: "installed", version }),
        onInstallFailed: () => this.set({ status: "error" }),
        onDownloadFailed: () => this.set({ status: "error" }),
        onInstallCancelled: () => this.set({ status: "available", version, install }),
      });
      install.install();
    }
    catch (e) {
      this.SB.logError(e);
      this.set({ status: "error" });
    }
  },
};

// Namespace of the family UI kit (content/family-ui.js, shared by all plugins of “Better for Zotero”)
var FamilyHost = BetterTabs;
BetterTabs.KIT_PREFIX = "btabs";
