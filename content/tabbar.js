/* Better Tabs – the tab bar (roadmap F3, T1–T12, G1, G3, G4, D1–D3, P1–P3, O1)
 *
 * Draws its own tab bar in Zotero's main window, in Zotero's look: it uses
 * Zotero's classes (.tab, .tab-name, .tab-icon, .tab-close, scroll arrows),
 * so Zotero's styles, its keyboard navigation (#zotero-title-bar keydown,
 * class "tab") and its focus search (#tab-bar-container .tab[data-id]) keep
 * working. Zotero_Tabs stays the single source of the tabs, their order and
 * the selection; this file only draws and forwards actions to it through
 * BetterTabs.TabsAPI. Zotero's React tab bar stays in the DOM, hidden, and
 * comes back at once when the bar is switched off (button with the power
 * symbol, or Advanced → Tab Bar of Better Tabs).
 *
 * Order in Zotero_Tabs (kept by normalize()): library tab, pinned tabs and
 * the members of pinned groups in the order of pinning, then all other tabs,
 * where the members of a group always stand together.
 *
 * Structure inside #tab-bar-container (ours comes first, so that
 * querySelector finds our tabs before the hidden React ones):
 *   div.btabs-tabbar
 *     div.tab-bar-inner-container.btabs-inner      (.scrollable as in Zotero)
 *       div.btabs-tools.btabs-tools-start  button with the open tabs (position “left”)
 *       div.btabs-fixed       library tab and the line after it
 *       div.btabs-pins        pinned tabs and groups (here, or after the strip)
 *       div.scroll-start-arrow
 *       div.btabs-wrap        div.btabs-strip (tabs, group areas) + drop indicators
 *       div.scroll-end-arrow
 *       div.btabs-tools       button with the open tabs, power button
 */

/* global Zotero, BetterTabs */

BetterTabs.TabBar = class {
  constructor(win) {
    this.win = win;
    this.doc = win.document;
    this.SB = BetterTabs;
    this.API = BetterTabs.TabsAPI;
    this.G = BetterTabs.Groups;
    this.nodes = new Map(); // tab id → element in the strip
    this.heads = new Map(); // group id → group tab
    this.pinNodes = new Map(); // "t:key" or "g:id" → element in the pinned zone
    this.areas = new Map(); // group id → area behind the group
    this.marked = new Set(); // tab ids marked with Ctrl/Cmd or Shift
    this.groupOfTab = new Map(); // tab id → group (last drawing)
    this.lockWidth = null; // widths are kept while closing several tabs
    this.errors = 0;
    this.drag = null;
    this.lastSelected = null;
    this.scrollTarget = null;
    this.normalizing = 0;
    this.editing = null; // { groupID, input } while the group panel is open
    this.animating = new Set();
    this.overview = new BetterTabs.Overview(this);
    this.popout = new BetterTabs.Popout(this);
    this.hover = new BetterTabs.HoverPreview(this);
    // O3, O4: filter of the tab bar, last use and order of opening of the tabs
    this.filter = { types: new Set(), groups: new Set(), collections: new Set(), tags: new Set(), annotationTags: new Set(), noteTags: new Set(),
      reading: new Set(), annotations: new Set(), rankings: new Set(), text: "" };
    this.usedAt = new Map();
    this.openSeq = new Map();
    this.nextSeq = 0;
    this.lastOrder = null;
  }

  get HTML() {
    return "http://www.w3.org/1999/xhtml";
  }

  h(tag, cls, attrs) {
    const el = this.doc.createElementNS(this.HTML, tag);
    if (cls) {
      el.className = cls;
    }
    for (const [k, v] of Object.entries(attrs || {})) {
      el.setAttribute(k, v);
    }
    return el;
  }

  /** Zotero's CSS icon: <span class="icon icon-css icon-NAME …">. */
  cssIcon(name, extra) {
    return this.h("span", "icon icon-css icon-" + name + (extra ? " " + extra : ""));
  }

  setting(key) {
    return this.SB.setting(key);
  }

  // -------------------------------------------------------------------
  // Mount and unmount
  // -------------------------------------------------------------------
  mount() {
    const container = this.doc.getElementById("tab-bar-container");
    if (!container || !this.win.Zotero_Tabs) {
      throw new Error("tab bar container or Zotero_Tabs not found");
    }
    this.container = container;
    this.style = this.h("style", null, { id: "btabs-tabbar-style" });
    this.doc.documentElement.append(this.style);

    this.bar = this.h("div", "btabs-tabbar");
    this.inner = this.h("div", "tab-bar-inner-container btabs-inner");
    this.startTools = this.h("div", "btabs-tools btabs-tools-start");
    this.fixed = this.h("div", "btabs-fixed");
    this.pinZone = this.h("div", "btabs-pins");
    this.pinLine = this.h("div", "btabs-drop btabs-pin-drop");
    this.pinLine.hidden = true;
    this.startArrow = this.arrow("scroll-start-arrow", "zotero-toolbar-tabs-scroll-backwards", -1);
    this.wrap = this.h("div", "btabs-wrap");
    this.strip = this.h("div", "btabs-strip", { dir: Zotero.dir || "ltr" });
    this.dropLine = this.h("div", "btabs-drop");
    this.dropLine.hidden = true;
    this.dropGroup = this.h("div", "btabs-dropgroup");
    this.dropGroup.hidden = true;
    this.dropPlus = this.h("div", "btabs-dropplus");
    this.dropPlus.append(this.plusIcon());
    this.dropPlus.hidden = true;
    this.wrap.append(this.strip, this.dropGroup, this.dropLine);
    this.endArrow = this.arrow("scroll-end-arrow", "zotero-toolbar-tabs-scroll-forwards", 1);
    this.tools = this.h("div", "btabs-tools");
    this.inner.append(this.startTools, this.fixed, this.pinZone, this.startArrow, this.wrap, this.endArrow, this.tools);
    this.bar.append(this.inner, this.dropPlus);
    // Measure an unfolding element again when the pointer reaches it (it may have been hidden before)
    this.inner.addEventListener("mouseover", (e) => {
      const el = e.target.closest && e.target.closest(".btabs-pins > *, .btabs-fixed > .tab.btabs-lib");
      if (el && el !== this._measured) {
        this._measured = el;
        BetterTabs.TabBar.measureOne(el, k => this.setting(k));
      }
    });
    container.insertBefore(this.bar, container.firstChild);
    container.classList.add("btabs-active");

    this.listen();
    this.unhook = this.API.hookUpdate(this.win, () => this.render());
    // Zotero's shortcut for “List All Tabs” opens the list of Better Tabs
    this.unhookMenu = this.API.hookTabsMenu(this.win, (visibility) => {
      if (!this.setting("overviewEnabled")) {
        return false;
      }
      if (visibility === false) {
        this.overview.close();
      }
      else {
        this.overview.toggle();
      }
      return true;
    });
    this.unlistenGroups = this.G.onChange(() => {
      this.render(true);
      this.SB.GroupPanel.current && this.SB.GroupPanel.current.bar === this && this.SB.GroupPanel.refresh();
    });
    // If something removes the bar from the container, put it back in front
    this.observer = new this.win.MutationObserver(() => {
      if (this.bar && !this.bar.isConnected && this.container.isConnected) {
        this.container.insertBefore(this.bar, this.container.firstChild);
        this.container.classList.add("btabs-active");
      }
    });
    this.observer.observe(container, { childList: true });
    this.applySettings();
    this.SB.log("tab bar mounted");
  }

  unmount() {
    for (const fn of [this.unhook, this.unhookMenu, this.unlistenGroups]) {
      try {
        fn && fn();
      }
      catch (e) {
        this.SB.logError(e);
      }
    }
    this.unhook = this.unhookMenu = this.unlistenGroups = null;
    if (this.SB.GroupPanel.current && this.SB.GroupPanel.current.bar === this) {
      this.SB.GroupPanel.close(false);
    }
    this.overview.close();
    this.popout.close(true);
    this.observer?.disconnect();
    this.observer = null;
    if (this._onResize) {
      this.win.removeEventListener("resize", this._onResize);
    }
    if (this._onKey) {
      this.doc.removeEventListener("keydown", this._onKey);
    }
    this.hideTip();
    this.unwatchAreas();
    this.bar?.remove();
    this.style?.remove();
    this.container?.classList.remove("btabs-active", ...this.heightClasses());
    this.doc?.documentElement.classList.remove("btabs-still");
    this.doc?.documentElement.style.removeProperty("--btabs-fs");
    this.nodes.clear();
    this.heads.clear();
    this.pinNodes.clear();
    this.areas.clear();
    this.strip = null;
    this.SB.log("tab bar unmounted");
  }

  arrow(cls, l10nID, direction) {
    const box = this.h("div", cls);
    const button = this.h("button", null, { "data-l10n-id": l10nID });
    button.append(this.cssIcon("chevron-tabs", "icon-20"));
    button.addEventListener("click", () => this.scrollByAnimated(222 * direction * (Zotero.rtl ? -1 : 1)));
    button.addEventListener("dblclick", e => e.preventDefault()); // do not maximize the window
    box.append(button);
    return box;
  }

  /** A drawn “+” (does not change shape when scaled). */
  plusIcon() {
    const NS = "http://www.w3.org/2000/svg";
    const svg = this.doc.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 12 12");
    svg.setAttribute("width", "10");
    svg.setAttribute("height", "10");
    const p = this.doc.createElementNS(NS, "path");
    p.setAttribute("d", "M6 1.5v9M1.5 6h9");
    p.setAttribute("style", "fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round");
    svg.append(p);
    return svg;
  }

  // -------------------------------------------------------------------
  // Settings
  // -------------------------------------------------------------------

  /** Heights of the tab bar and size of icons: text size × one or two lines. */
  get SIZES() {
    return {
      small: { font: "0.92em", tab: 24, two: 32, icon: 0.875 },
      normal: { font: null, tab: 28, two: 36, icon: 1 },
      large: { font: "1.12em", tab: 32, two: 40, icon: 1.125 },
    };
  }

  heightClasses() {
    return ["btabs-h-small", "btabs-h-normal", "btabs-h-large", "btabs-h-two"];
  }

  /**
   * One color of Better Tabs' own drawing (rule “Plugin accent” of the design system): Tab Teal, Zotero's blue,
   * gray or a chosen color, for the variable `name`. Set on the window and on the tab bar, so the panels and
   * menus the plugin draws outside the tab bar (overview, popouts, preview) follow it as well.
   */
  colorVarCSS(name, mode, custom) {
    const sel = ":root, .btabs-tabbar";
    if (mode === "zotero") {
      // The choice “Zotero Blue” of the card Colors is Zotero's blue itself, not the system's accent color
      return `${sel} { ${name}: var(--accent-blue, #4072e5); }`; // design-allow: choice “Zotero Blue” (card Colors)
    }
    if (mode === "gray") return `${sel} { ${name}: var(--fill-secondary, #8c8c8c); }`;
    const D = this.SB.Design;
    if (mode === "custom") return `${sel} { ${name}: ${this.SB.normalize(custom) || D.color("brand", "light")}; }`;
    return `${sel} { ${name}: ${D.color("brand", "light")}; }
@media (prefers-color-scheme: dark) { ${sel} { ${name}: ${D.color("brand", "dark")}; } }`;
  }

  /** Accent color of Better Tabs' own highlights and the color of the library icon and the stack. */
  accentCSS() {
    // Also called on the tab bar of a document window (windows.js) with only setting and SB
    const color = BetterTabs.TabBar.prototype.colorVarCSS.bind(this);
    const icon = this.SB.iconLook(k => this.setting(k));
    return color("--btabs-accent", this.setting("accentMode"), this.setting("accentColor")) + "\n"
      + color("--btabs-icon-color", icon.mode, icon.color);
  }

  /** Settings that change the look; called on mount and after every change. */
  applySettings() {
    const s = k => this.setting(k);
    this.style.textContent = this.css();
    const bar = this.bar;
    bar.classList.toggle("btabs-noicon", s("tabIcon") === "none");
    const icon = this.SB.iconLook(s);
    bar.dataset.iconColor = icon.mode;
    bar.classList.toggle("btabs-two", !!s("twoLines"));
    bar.classList.toggle("btabs-nosel", !s("selectedShadow"));
    bar.classList.toggle("btabs-align-end", s("tabAlign") === "end");
    bar.classList.toggle("btabs-sep-lib", !!s("separatorLibrary"));
    bar.classList.toggle("btabs-sep-pin", !!s("separatorPinned"));
    bar.classList.toggle("btabs-lib-square", s("libMode") === "square");
    bar.classList.toggle("btabs-spacing", !!s("groupSpacing") && !!s("groupsEnabled"));
    bar.classList.toggle("btabs-pins-end", s("pinAlign") === "end");
    BetterTabs.TabBar.unfoldClasses(s, (c, on) => bar.classList.toggle(c, on));
    bar.classList.toggle("btabs-sep-libpin", !!s("separatorLibPinned"));
    bar.dataset.libWidth = s("libWidthMode");
    bar.dataset.size = s("tabTextSize");
    const marks = { markSize: s("markSize"), markOpacity: s("markOpacity") };
    bar.style.cssText = this.SB.Marks.style(marks);
    bar.classList.toggle("btabs-strongfill", this.SB.Marks.values(marks).strongFill);
    this.SB.Marks.applyBar(bar, s, this.win);
    // Animations off: transitions of unfolding and the like take no time, CSS animations stop (class of the window)
    const motion = this.SB.motionAllowed(this.win);
    bar.style.setProperty("--btabs-anim", (motion ? s("animationDuration") : 0) + "ms");
    this.doc.documentElement.classList.toggle("btabs-still", !motion);
    // Text of the own pop-ups follows Zotero's font size (family kit 1.1.0)
    this.doc.documentElement.style.setProperty("--btabs-fs", String(this.SB.Kit.fontScale(this.doc.documentElement)));
    // Pinned zone before or after the strip
    if (s("pinAlign") === "end") {
      this.inner.insertBefore(this.pinZone, this.tools);
    }
    else {
      this.inner.insertBefore(this.pinZone, this.startArrow);
    }
    this.container.classList.remove(...this.heightClasses());
    this.container.classList.add("btabs-h-" + s("tabTextSize"));
    this.container.classList.toggle("btabs-h-two", !!s("twoLines"));
    this.overview.close();
    this.popout.close(true);
    this.renderTools();
    this.render(true);
  }

  css() {
    const s = k => this.setting(k);
    const { min, max, scroll } = BetterTabs.TabBar.tabWidths(s);
    const size = this.SIZES[s("tabTextSize")] || this.SIZES.normal;
    const tabH = s("twoLines") ? size.two : size.tab;
    const nameDelay = this.SB.delay("unfold", s);
    const UF = BetterTabs.TabBar.UNFOLD_SELECTORS;
    const path = s("libPath");
    // Library tab “flexible”: follows its label within these limits, also when the tab bar is full
    const [libMin, libMax] = path ? [140, 340] : [90, 240];
    // Better Tabs' button replaces Zotero's “List All Tabs”; with “Zotero's button” the plugin shows none
    const hideZoteroMenu = s("overviewEnabled");
    const Kit = this.SB.Kit;
    return `
/* Values of the design system for the elements of Better Tabs in the window (the settings page sets its own) */
:root { --btabs-shadow-float: ${this.SB.Design.shared.shadow["shadow-float"]}; --btabs-shadow-tip: ${Kit.UI.tip}; --btabs-shadow-knob: ${Kit.UI.knob};
  --btabs-on-accent: ${Kit.UI.onAccent}; --btabs-swatch-line: ${Kit.UI.swatchLine}; --btabs-swatch-line-hover: ${Kit.UI.swatchLineHover};
  --btabs-tab-shadow: ${this.SB.Marks.SEL}; }
#tab-bar-container.btabs-active > :not(.btabs-tabbar) { display: none !important; }
#tab-bar-container.btabs-active { min-height: ${tabH + 8}px; }
/* While a panel of the plugin is open the window frame takes no clicks, so a click on the tab bar or title bar closes it */
:root.btabs-nodrag, :root.btabs-nodrag * { -moz-window-dragging: no-drag !important; }
${hideZoteroMenu ? "#zotero-tb-tabs-menu { display: none !important; }" : ""}
${this.accentCSS()}
.btabs-tabbar { display: flex; flex-grow: 1; min-width: 0; --btabs-h: ${tabH}px; }
.btabs-inner { flex: 1; min-width: 0; }
.btabs-fixed { display: flex; align-items: center; gap: 4px; padding: 4px 4px 4px 0; flex: none; }
.btabs-pins { display: flex; align-items: center; gap: 4px; padding: 4px 4px; flex: none; position: relative; -moz-window-dragging: drag; }
.btabs-pins:empty { display: none; }
.btabs-pins-end .btabs-pins { padding-inline: 4px 2px; }
.btabs-wrap { position: relative; flex-grow: 1; min-width: 0; }
.btabs-strip { display: flex; align-items: center; position: absolute; inset: 0; overflow: hidden; padding: 4px 4px;
  column-gap: 4px; -moz-window-dragging: drag; scroll-padding: 2px; }
/* Tabs, group tabs, the library tab and the button with the open tabs have one height at every text size */
.btabs-tabbar .tab, .btabs-tabbar .btabs-head, .btabs-tabbar .btabs-fixed > .tab.btabs-lib { height: var(--btabs-h); min-height: var(--btabs-h); max-height: var(--btabs-h); }
/* Zotero hides the close button of the first tab (its library tab); in the strip every tab can be closed */
.btabs-tabbar .btabs-strip > .tab:first-child { padding-inline: 6px 22px; }
.btabs-tabbar .btabs-strip > .tab:first-child .tab-close { display: block; }
${size.font ? `.btabs-tabbar .tab, .btabs-tabbar .btabs-head, .btabs-ov, .btabs-ovs { font-size: ${size.font}; }` : ""}
${size.icon !== 1 ? `.btabs-tabbar .tab-icon, .btabs-tabbar .btabs-pin-icon, .btabs-ovs-field > svg { zoom: ${size.icon}; }` : ""}
.btabs-strip > .tab { min-width: ${min}px; max-width: ${max}px; flex: 1 1 ${max}px; }
/* Flexible width: once the tabs do not fit at their smallest width, the strip scrolls and the tabs get a more
   comfortable width (class set by updateFlex after each change of size) */
.btabs-flex-scroll .btabs-strip > .tab:not(.btabs-locked) { flex: none; width: ${scroll}px; min-width: ${scroll}px; max-width: ${scroll}px; }
.btabs-strip > .tab.btabs-locked { flex-grow: 0; }
.btabs-strip > .btabs-strip-spacer { flex: none; height: 1px; }
.btabs-tabbar .tab.dragging, .btabs-tabbar .btabs-head.dragging { opacity: .45; }
.btabs-tabbar .tab[hidden], .btabs-tabbar .btabs-head[hidden] { display: none !important; }
.btabs-tabbar .tab .tab-name > .btabs-tab-text { display: inline; }
.btabs-tabbar .btabs-sepchar { font-weight: 800; padding: 0 .05em; }
/* T12: tabs marked with Ctrl/Cmd or Shift – an outline at the outer edge of the tab */
.btabs-tabbar .tab.btabs-marked { outline: 1.5px solid var(--btabs-accent); outline-offset: 0;
  background-color: color-mix(in srgb, var(--btabs-accent) 10%, var(--material-tabbar)); }
.btabs-tabbar .tab.btabs-marked.selected { background-color: var(--material-button); }
/* Without the shadow of the selected tab (setting): only its white surface stays */
.btabs-tabbar.btabs-nosel { --btabs-sel: 0 0 transparent; }
.btabs-tabbar.btabs-nosel:not(.btabs-frame) .tab.selected:not([class*='btabs-st-']), .btabs-tabbar.btabs-nosel:not(.btabs-frame) .tab.btabs-pv-sel:not([class*='btabs-st-']) { box-shadow: none !important; }
/* T3: icon of the document type */
.btabs-noicon .btabs-strip > .tab .tab-icon { display: none; }
/* Icons have their width also when the width of an element follows its content (library tab “flexible”, the labels
   that unfold): Zotero gives .tab-icon only a flex basis, which counts nothing there, so the label lost 16 px */
.btabs-tabbar .tab-icon:not(.btabs-pin-ph) { width: 16px; min-width: 16px; }
.btabs-noicon .btabs-strip > .tab .tab-name { margin-inline-start: 0; }
/* T4: two lines, slightly smaller text */
.btabs-two .btabs-strip > .tab .tab-name { white-space: normal; display: -webkit-box; -webkit-box-orient: vertical;
  -webkit-line-clamp: 2; line-height: 1.2; font-size: .88em; }
.btabs-two .btabs-strip > .tab .tab-name.overflowing { mask-image: none; }
/* T6: right aligned */
.btabs-align-end .btabs-strip > .btabs-first-doc { margin-inline-start: auto; }
/* T7, P3: lines after the library tab and between pinned and other tabs */
.btabs-sep { display: none; flex: none; width: 1px; height: 16px; background: var(--fill-quarternary, rgba(0,0,0,.2)); }
/* After the library tab: the line to the pinned tabs while there are some at the start, otherwise the line to the document tabs */
.btabs-sep-lib:not(.btabs-lib-pins) .btabs-fixed > .btabs-sep, .btabs-sep-libpin.btabs-lib-pins .btabs-fixed > .btabs-sep,
.btabs-sep-pin .btabs-pins > .btabs-sep { display: block; }
.btabs-pins > .btabs-sep { order: 99; margin-inline-start: 2px; }
.btabs-pins-end .btabs-pins > .btabs-sep { order: -1; margin-inline: 0 2px; }
/* T8: library tab – flexible (follows its label within limits), fixed width, fitting the label, or a square */
.btabs-tabbar .tab.btabs-lib { position: relative; flex: none; }
/* Flexible: as wide as its label, but only as far as the document tabs still fit without scrolling (--btabs-lib-room,
   measured after each layout); fitting: always the whole label */
.btabs-tabbar[data-lib-width="flexible"] .tab.btabs-lib { width: max-content; min-width: ${libMin}px; max-width: var(--btabs-lib-room, ${libMax}px); }
.btabs-tabbar[data-lib-width="fixed"] .tab.btabs-lib { width: ${s("libWidth")}px; min-width: 0; max-width: none; }
.btabs-tabbar[data-lib-width="fit"] .tab.btabs-lib { width: max-content; min-width: 0; max-width: none; }
.btabs-tabbar[data-lib-width="flexible"] .btabs-lib .tab-name, .btabs-tabbar[data-lib-width="fit"] .btabs-lib .tab-name { flex: 0 1 auto; }
.btabs-tabbar .btabs-lib .btabs-pathsep { opacity: .55; padding: 0 .3em; }
.btabs-lib-square .tab.btabs-lib { width: var(--btabs-h) !important; min-width: 0 !important; max-width: none !important;
  padding: 0 !important; justify-content: center; }
.btabs-lib-square .tab.btabs-lib .tab-name { display: none; }
.btabs-libpop { display: none; }
.btabs-lib-expand .tab.btabs-lib .btabs-libpop { display: flex; align-items: center; gap: 4px; position: absolute; inset-inline-start: 0; top: 0; height: 100%;
  box-sizing: border-box; padding: 0 10px 0 6px; width: max-content; max-width: calc(100vw - 16px); border-radius: 5px; white-space: nowrap; overflow: hidden;
  background: var(--material-button); box-shadow: var(--btabs-tab-shadow); z-index: 5; pointer-events: none;
  opacity: 0; transform: scaleX(.85); transform-origin: left center; transition: opacity var(--btabs-anim, 160ms) ease-out 0s, transform var(--btabs-anim, 160ms) ease-out 0s;
  color: var(--fill-primary); font-weight: 600; }
.btabs-lib-expand .tab.btabs-lib:hover .btabs-libpop { opacity: 1; transform: none; transition-delay: ${nameDelay}ms; }
/* The square library tab pushes the other elements aside (setting), like pinned tabs */
.btabs-lib-push.btabs-lib-square .tab.btabs-lib .btabs-libpop { inset: 0; width: auto; max-width: none; transform: none; transition: opacity calc(var(--btabs-anim, 160ms) * .4) ease-out 0s; }
.btabs-lib-push.btabs-lib-square .btabs-fixed > .tab.btabs-lib { transition: width var(--btabs-anim, 160ms) cubic-bezier(.2, .8, .2, 1) 0s, background-color .1s ease-out; }
.btabs-lib-push.btabs-lib-square .btabs-fixed > .tab.btabs-lib:hover { width: var(--btabs-unfold, var(--btabs-h)) !important; transition-delay: ${nameDelay}ms, 0s; }
/* A library tab with its label unfolds only while the label is cut off (no class btabs-nounfold, measured after the
   layout). “Push”: the tab itself grows to its whole label (flexible: its largest width, fixed: its width);
   “overlay”: the label lies over the neighbors as with the square */
.tab.btabs-lib.btabs-nounfold > .btabs-libpop, .btabs-lib-push:not(.btabs-lib-square) .tab.btabs-lib > .btabs-libpop { display: none !important; }
.btabs-lib-push:not(.btabs-lib-square) .btabs-fixed > .tab.btabs-lib {
  transition: max-width var(--btabs-anim, 160ms) cubic-bezier(.2, .8, .2, 1) 0s, width var(--btabs-anim, 160ms) cubic-bezier(.2, .8, .2, 1) 0s,
  background-color .1s ease-out; }
.btabs-lib-push:not(.btabs-lib-square) .btabs-fixed > .tab.btabs-lib:not(.btabs-nounfold):not(:has(> .btabs-lib-grip:hover)):hover {
  max-width: var(--btabs-unfold, none) !important; transition-delay: ${nameDelay}ms, ${nameDelay}ms, 0s; }
.btabs-tabbar[data-lib-width="fixed"].btabs-lib-push:not(.btabs-lib-square) .btabs-fixed > .tab.btabs-lib:not(.btabs-nounfold):not(:has(> .btabs-lib-grip:hover)):hover {
  width: var(--btabs-unfold, auto) !important; }
.btabs-lib-push:not(.btabs-lib-square) .btabs-fixed > .tab.btabs-lib:not(.btabs-nounfold):hover .tab-name.overflowing { mask-image: none; }
/* Grip at the right edge of the library tab: drag to change its width */
/* The grip lies in the title bar: without “no-drag” Windows and macOS move the whole window instead of resizing the tab */
.btabs-lib-grip { position: absolute; top: 0; bottom: 0; inset-inline-end: -4px; width: 9px; cursor: ew-resize; z-index: 6; -moz-window-dragging: no-drag; }
.btabs-resizing .btabs-libpop { display: none; }
/* The grip of the square stays where it is: the square does not unfold while the pointer is on its grip */
.btabs-lib-push.btabs-lib-square .btabs-fixed > .tab.btabs-lib:has(> .btabs-lib-grip:hover) { width: var(--btabs-h) !important; transition-delay: 0s, 0s; }
.btabs-lib-expand .tab.btabs-lib:has(> .btabs-lib-grip:hover) .btabs-libpop { opacity: 0 !important; transition-delay: 0s !important; }
.btabs-resizing, .btabs-resizing * { cursor: ew-resize !important; }
/* A pinned tab or group unfolds on hover to the width of its label (--btabs-unfold, measured after the layout).
   Pinned tabs and pinned groups have a choice each (classes of the bar: pin-… for tabs, pg-… for groups).
   “Push”: the element itself grows and pushes the other tabs aside, the label fills it.
   “Overlay”: the label lies over the neighbors, the element keeps its size. */
.btabs-pinpop { display: none; }
${UF.all(" > .btabs-pinpop")} { display: flex; align-items: center; gap: 4px; position: absolute; box-sizing: border-box;
  padding: 0 10px 0 calc((var(--btabs-h) - 16px) / 2); border-radius: 5px; white-space: nowrap; overflow: hidden; z-index: 5; pointer-events: none;
  background-color: var(--material-tabbar, #f2f2f2); background-image: linear-gradient(var(--fill-quinary, rgba(0,0,0,.05)), var(--fill-quinary, rgba(0,0,0,.05)));
  box-shadow: 0 0 0 .5px rgba(0,0,0,.08); color: var(--fill-primary); font-weight: 400; /* design-allow: outline of Zotero's unselected tab on hover */
  opacity: 0; transition: opacity calc(var(--btabs-anim, 160ms) * .4) ease-out 0s; }
/* The unfolded label keeps the look of the element (no white surface): the color of the tab bar with the gray of hovering,
   white for the selected tab, the color of a filled group, slightly darker */
${UF.tab}.selected > .btabs-pinpop { background-color: var(--material-button); background-image: none;
  box-shadow: var(--btabs-tab-shadow); }
${UF.group}.btabs-st-lightFill > .btabs-pinpop, ${UF.group}.btabs-st-fill > .btabs-pinpop { background-color: inherit; color: inherit; }
${UF.group}.btabs-st-tintText > .btabs-pinpop { color: inherit; }
${UF.all(" > .btabs-pinpop", "push")} { inset: 0; background: transparent; box-shadow: none; color: inherit; }
/* “Push”: while the element grows and its label fades in, its own icon (centered in the square) fades out, so that
   only the icon at the start of the label is seen */
${UF.tabPush} > .tab-icon, ${UF.groupPush} > .btabs-pin-folder,
${UF.groupPush} > .btabs-pin-initial { transition: opacity calc(var(--btabs-anim, 160ms) * .3) ease-out 0s; }
${UF.tabPush}:hover > .tab-icon, ${UF.groupPush}:not(.btabs-unnamed):hover > .btabs-pin-folder,
${UF.groupPush}:not(.btabs-unnamed):hover > .btabs-pin-initial { opacity: 0; transition-delay: ${nameDelay}ms; }
${UF.tabPush}, ${UF.groupPush} {
  transition: width var(--btabs-anim, 160ms) cubic-bezier(.2, .8, .2, 1) 0s, background-color .1s ease-out; }
${UF.tabPush}:hover, ${UF.groupPush}:hover {
  width: var(--btabs-unfold, var(--btabs-h)); transition-delay: ${nameDelay}ms, 0s; }
${UF.all(" > .btabs-pinpop", "overlay")} { top: 0; height: 100%; inset-inline-start: 0; width: var(--btabs-unfold, max-content);
  transform: scaleX(.85); transform-origin: left center;
  transition: opacity var(--btabs-anim, 160ms) ease-out 0s, transform var(--btabs-anim, 160ms) ease-out 0s; }
${UF.all(" > .btabs-pinpop", "overlay", ".btabs-pins-end")} { inset-inline: auto 0; transform-origin: right center; }
${UF.all(":hover > .btabs-pinpop")} {
  opacity: 1; transform: none; transition-delay: ${nameDelay}ms; }
.btabs-pin-group .btabs-pinpop { font-weight: 600; gap: 5px; }
.btabs-pin-group .btabs-pinpop .btabs-count { font-weight: 400; }
.btabs-libpop .btabs-libpop-text { flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
/* Search (O8): the words in the accent color; a hit in the item (fields, annotations, text) marks the whole tab */
.btabs-hl { background: color-mix(in srgb, var(--btabs-accent, #027b6f) 26%, transparent); box-shadow: 0 0 0 1px color-mix(in srgb, var(--btabs-accent, #027b6f) 45%, transparent);
  border-radius: 2px; color: inherit; }
/* Close button after dwelling on a group tab or a pinned element: Zotero's close button of tabs in its hover look,
   at the place of the icon (which it hides); centered in a pinned square */
.btabs-hb-host { position: relative; }
.btabs-hclose { position: absolute; top: 50%; width: 16px; height: 16px; margin-top: -8px; z-index: 7; box-sizing: border-box;
  display: flex; align-items: center; justify-content: center; border-radius: 4px; cursor: default;
  background-color: var(--fill-quinary, rgba(0,0,0,.06)); animation: btabs-hb-in .12s ease-out; }
.btabs-hclose:hover { background-color: var(--fill-quarternary, rgba(0,0,0,.1)); }
.btabs-hclose:active { background-color: var(--fill-tertiary, rgba(0,0,0,.16)); }
.btabs-hclose .icon { -moz-context-properties: fill, fill-opacity; fill: var(--fill-secondary); }
.btabs-hclose.btabs-hclose-sq { inset-inline-start: calc(var(--btabs-h) / 2 - 8px); }
.btabs-hclose.btabs-hclose-solid { background-image: linear-gradient(var(--fill-quinary, rgba(0,0,0,.06)), var(--fill-quinary, rgba(0,0,0,.06)));
  background-color: var(--material-tabbar, #f2f2f2); }
/* Close button at the end of a group tab without icon: the name fades out below it, the number gives way */
.btabs-hb-on.btabs-hb-end > .btabs-head-name { mask-image: linear-gradient(to left, transparent 0, transparent 22px, black 34px); }
.btabs-hb-on.btabs-hb-end > .btabs-count, .btabs-hb-on.btabs-hb-end > .btabs-count-badge { visibility: hidden; }
.btabs-hb-on > .btabs-head-icon, .btabs-hb-on > .tab-icon, .btabs-hb-on > .btabs-pin-folder, .btabs-hb-on > .btabs-pin-initial,
.btabs-tabbar:not(.btabs-pins-end) .btabs-hb-on > .btabs-pinpop > .tab-icon, .btabs-tabbar:not(.btabs-pins-end) .btabs-hb-on > .btabs-pinpop > .btabs-pin-folder,
.btabs-tabbar:not(.btabs-pins-end) .btabs-hb-on > .btabs-pinpop > svg:first-child { visibility: hidden; }
@keyframes btabs-hb-in { from { opacity: 0; } to { opacity: 1; } }
/* Without animations (setting, or the system's reduced motion unless “Animate anyway”): class of the window */
:root.btabs-still .btabs-hclose { animation: none; }
/* T14: reading progress. A line (bar, dot, visible part) at the top or bottom edge with rounded ends, over a gray
   track; or a tint of the whole tab under its content. --btabs-p progress, --btabs-a/-b visible part (0–1),
   --btabs-pc color, --btabs-po opacity, --btabs-pm smallest size of the visible part. */
.btabs-tabbar .tab.btabs-hasprog, .btabs-pop-row.btabs-hasprog { position: relative; }
.btabs-hasprog.btabs-prog-tint { isolation: isolate; }
.btabs-progress { position: absolute; inset-inline: 7px; height: var(--btabs-pt, 2px); border-radius: calc(var(--btabs-pt, 2px) / 2);
  pointer-events: none; opacity: var(--btabs-po, 1); }
.btabs-tabbar .tab.btabs-pin > .btabs-progress { inset-inline: 4px; }
/* The line stays where it is for every style (the dot is centered on it) */
.btabs-progress.btabs-pp-top { top: 2px; }
.btabs-progress.btabs-pp-bottom { bottom: 2px; }
.btabs-progress.btabs-ptrack { background: color-mix(in srgb, var(--fill-primary, #000) 12%, transparent); }
/* Gray: Zotero's hover gray of a tab; the line below it a little lighter, so that both show */
.btabs-progress.btabs-ptrack.btabs-pgray { background: color-mix(in srgb, var(--fill-quinary, rgba(0,0,0,.05)) 45%, transparent); }
.btabs-pmark { position: absolute; top: 0; bottom: 0; border-radius: inherit; background: var(--btabs-pc, #027b6f); }
.btabs-ps-bar > .btabs-pmark { inset-inline-start: 0; width: max(var(--btabs-pt, 2px), calc(var(--btabs-p, 0) * 100%)); }
.btabs-ps-dot > .btabs-pmark { top: -1px; bottom: auto; width: calc(var(--btabs-pt, 2px) + 2px); height: calc(var(--btabs-pt, 2px) + 2px); border-radius: 50%;
  inset-inline-start: calc(var(--btabs-p, 0) * (100% - var(--btabs-pt, 2px) - 2px)); }
.btabs-ps-segment > .btabs-pmark, .btabs-pf-window > .btabs-pmark {
  width: max(var(--btabs-pm, 6px), calc((var(--btabs-b, 0) - var(--btabs-a, 0)) * 100%));
  inset-inline-start: min(calc(var(--btabs-a, 0) * 100%), calc(100% - max(var(--btabs-pm, 6px), calc((var(--btabs-b, 0) - var(--btabs-a, 0)) * 100%)))); }
/* Tinted tab: under the label, with the corners of the tab */
.btabs-progress.btabs-ps-fill { inset: 0; height: auto; z-index: -1; border-radius: inherit; overflow: hidden; }
.btabs-ps-fill > .btabs-pmark { border-radius: 0; background: color-mix(in srgb, var(--btabs-pc, #027b6f) 24%, transparent); }
.btabs-ps-fill.btabs-pgray > .btabs-pmark { background: var(--fill-quinary, rgba(0,0,0,.05)); }
.btabs-pf-progress > .btabs-pmark { inset-inline-start: 0; width: calc(var(--btabs-p, 0) * 100%); }
.btabs-tabbar .tab.btabs-hit { box-shadow: inset 0 0 0 1.5px var(--btabs-accent, #027b6f); background-color: color-mix(in srgb, var(--btabs-accent, #027b6f) 12%, transparent); }
/* Color of the library icon and of the stack on the button with the open tabs (--btabs-icon-color, see accentCSS):
   with “Zotero Blue” Zotero's own icon stays; otherwise the colored picture is recolored through a mask. */
${["library", "library-group", "collection", "unfiled", "duplicates", "trash", "trash-full", "publications", "search", "feed", "feed-library", "retracted", "groups"]
    .map(n => `.btabs-tabbar:not([data-icon-color="zotero"]) .tab.btabs-lib .icon-css.icon-${n} { background: var(--btabs-icon-color) !important;
  mask: url("chrome://zotero/skin/collection-tree/16/light/${n}.svg") center / contain no-repeat; }`).join("\n")}
.btabs-pinpop > svg, .btabs-pinpop > .tab-icon, .btabs-pinpop > .btabs-pin-folder, .btabs-pinpop > .btabs-count { flex: none; }
/* P1, P2: pinned tabs (squares) and pinned groups (squares with the initial, or with the name) */
.btabs-tabbar .tab.btabs-pin { position: relative; flex: none; width: var(--btabs-h); min-width: 0; max-width: none; padding: 0; justify-content: center; }
.btabs-tabbar .tab.btabs-pin .tab-name, .btabs-tabbar .tab.btabs-pin .tab-close { display: none; }
.btabs-tabbar .tab.btabs-pin .tab-icon { margin: 0; }
.btabs-pin-group.btabs-pin-square { width: var(--btabs-h); padding: 0 !important; justify-content: center; gap: 0; }
.btabs-pin-group .btabs-pin-initial { font-weight: 700; }
.btabs-pin-group .btabs-pin-initial.btabs-pin-num, .btabs-unnamed > .btabs-pin-initial.btabs-pin-num { font-weight: 600; font-variant-numeric: tabular-nums; }
.btabs-unnamed.btabs-sq-tint > .btabs-pin-initial, .btabs-unnamed.btabs-st-tintText > .btabs-pin-initial { color: var(--gc, var(--g)); }
.btabs-pin-group.btabs-pin-square > .btabs-count { display: none; }
.btabs-tabbar .btabs-pin-folder { flex: none; width: 16px; height: 16px; color: var(--fill-secondary); }
.btabs-pin-square.btabs-sq-tint > .btabs-pin-folder, .btabs-pin-square.btabs-sq-tint > .btabs-pin-initial { color: var(--gc); }
.btabs-pin-square.btabs-on-fill > .btabs-pin-folder { color: var(--g-text); }
/* The group icon of the unfolded name has the color of the icon in the square (gray as in a group tab, in the group
   color with “Group icon in the group color” and the like, the text color on a fill) */
.btabs-pinpop .btabs-pin-folder { color: var(--fill-secondary); }
.btabs-sq-tint .btabs-pinpop .btabs-pin-folder { color: var(--gc); }
.btabs-on-fill .btabs-pinpop .btabs-pin-folder, .btabs-pa-fill .btabs-pinpop .btabs-pin-folder { color: var(--g-text); }
/* Pinned tab without document icon: a darker gray square */
.btabs-tabbar .tab-icon.btabs-pin-ph { display: block; flex: 0 0 10px; width: 10px; height: 10px; border-radius: 3px; margin: 0 auto;
  background: var(--fill-tertiary, rgba(0,0,0,.4)); }
/* The pinned group whose tab is open (setting): drawn like the markings of tabs, with their strength (--mk-w) and
   color (--gc): the ring like “Border outside” (at the edge, as wide on all sides), the bar like “Bar below” */
.btabs-pin-group.btabs-pa-ring::before, .btabs-pin-group.btabs-pa-bar::before { content: ""; position: absolute; pointer-events: none; }
.btabs-pin-group.btabs-pa-ring::before { inset: calc(-1 * var(--mk-w, 2px)); z-index: 3; border-radius: calc(5px + var(--mk-w, 2px));
  box-shadow: inset 0 0 0 var(--mk-w, 2px) var(--gc, var(--g)); }
.btabs-pin-group.btabs-pa-bar::before { inset: 0; border-radius: 5px; box-shadow: 0 var(--mk-wo, 2px) 0 0 var(--gc, var(--g)); }
.btabs-pin-group.btabs-pa-fill { background-color: color-mix(in srgb, var(--g) 42%, var(--material-tabbar, #f2f2f2)) !important; }
.btabs-pin-group.btabs-pa-fill > .btabs-pin-folder, .btabs-pin-group.btabs-pa-fill > .btabs-pin-initial { color: var(--g-text) !important; }
/* A group without a name: a square like a pinned tab, with the group icon or only its marking */
.btabs-tabbar .btabs-head.btabs-unnamed { flex: none; width: var(--btabs-h); min-width: var(--btabs-h); max-width: var(--btabs-h); padding: 0 !important;
  justify-content: center; gap: 0; }
.btabs-tabbar .btabs-head.btabs-unnamed > .btabs-head-icon { margin: 0; }
${UF.groupPush}.btabs-unnamed:hover { width: var(--btabs-h); }
/* A tab shown alone beside its collapsed group tab: no space between them; the space of the group follows the tab */
.btabs-spacing .btabs-strip > .btabs-head.btabs-collapsed.btabs-has-guest { margin-inline-end: 0; }
.btabs-tabbar .tab.btabs-pin-member { flex: 0 1 ${max}px; }
/* G1, D1: group tab and its members; --g is the group color, --g-text the text on a fill */
.btabs-head { box-sizing: border-box; position: relative; flex: none; display: flex; align-items: center; gap: 5px; max-width: 16em;
  padding: 0 8px; border-radius: 5px; line-height: 16px; color: var(--fill-primary); font-weight: 600; cursor: default;
  -moz-window-dragging: no-drag; transition: background-color .1s ease-out; }
.btabs-head:hover { background-color: var(--fill-quinary); }
/* With its icon a group tab starts like a tab: the icon as far from the edge as the icon of a tab (Zotero: 6px) */
.btabs-head.btabs-head-wicon { padding-inline-start: 6px; }
.btabs-head .btabs-head-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.btabs-count { flex: none; font-weight: 400; color: var(--fill-secondary); font-variant-numeric: tabular-nums; }
/* Count as a small badge: scales with the text size. Its top and outer edge stay where they were; it grew to the
   inside and downwards so that the digits keep clear of its edge. Two digits make it longer in the middle (a pill). */
.btabs-count-badge { position: absolute; top: -.3em; inset-inline-end: -.3em; z-index: 6; display: flex; align-items: center; justify-content: center;
  min-width: 1.5em; height: 1.5em; padding: 0 .38em; box-sizing: border-box; border-radius: .75em;
  font-size: .72em; line-height: 1; font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap;
  background: var(--g); color: color-mix(in srgb, var(--g-text) 72%, var(--g)); box-shadow: 0 0 0 1.5px var(--material-tabbar); }
/* A pinned group that unfolds over the other tabs: the badge moves with its right edge */
${UF.groupOverlay} > .btabs-count-badge {
  transition: transform var(--btabs-anim, 160ms) ease-out 0s; }
${UF.sel("group", "overlay", ":not(.btabs-pins-end)")}:hover > .btabs-count-badge {
  transform: translateX(calc(var(--btabs-unfold, var(--btabs-h)) - var(--btabs-h))); transition-delay: ${nameDelay}ms; }
.btabs-st-fill .btabs-count-badge { background: var(--material-tabbar); color: var(--fill-secondary); box-shadow: 0 0 0 1px var(--g); }
${this.SB.Marks.css(".btabs-tabbar", ".tab", ".btabs-head")}
/* Groups set apart: closer tabs inside a group, more space around it */
.btabs-spacing .btabs-strip > .btabs-head:not(.btabs-first-doc) { margin-inline-start: 6px; }
.btabs-spacing .btabs-strip > .tab.btabs-mb-in { margin-inline-start: -2px; }
.btabs-spacing .btabs-strip > .tab.btabs-mb-last, .btabs-spacing .btabs-strip > .btabs-head.btabs-collapsed { margin-inline-end: 6px; }
/* Joined tabs: no gaps inside the group */
.btabs-strip > .tab.btabs-st-joined, .btabs-spacing .btabs-strip > .tab.btabs-st-joined.btabs-mb-in { margin-inline-start: -4px; }
/* Group name being edited: the tab itself shows the outline, the field has no frame */
.btabs-head.btabs-editing { box-shadow: var(--sh-a, 0 0 #0000), 0 0 0 1.5px var(--btabs-accent) !important; }
/* The name stays inside the group tab while it is edited; a long name scrolls inside the field */
.btabs-head.btabs-editing { overflow: hidden; }
/* Collapsing and expanding */
/* Drawer: the content of a tab stays at its right edge while the tab grows or shrinks */
.btabs-tabbar .tab.btabs-anim { overflow: hidden; justify-content: flex-end; padding-inline: 0 !important; }
.btabs-tabbar .tab.btabs-anim > :not(.btabs-edge):not(.tab-close) { flex-shrink: 0; }
.btabs-tabbar .tab.btabs-anim > .tab-name { margin-inline-end: 22px; }
/* G3: where a dragged tab lands – a fine line with a wedge, the outline of the group, a glow with “+” */
.btabs-drop { position: absolute; top: 3px; bottom: 5px; width: 9px; margin-inline-start: -4.5px; pointer-events: none; z-index: 6;
  display: flex; flex-direction: column; align-items: center; }
.btabs-drop::before { content: ""; flex: none; width: 0; height: 0; border-inline: 4.5px solid transparent; border-top: 5px solid var(--btabs-accent); }
.btabs-drop::after { content: ""; flex: 1; width: 1.5px; margin-top: -1px; border-radius: 0 0 1px 1px; background: var(--btabs-accent); }
.btabs-pin-drop { top: 1px; bottom: 3px; }
.btabs-drop[hidden], .btabs-dropplus[hidden], .btabs-dropgroup[hidden] { display: none !important; }
.btabs-dropgroup { position: absolute; top: 2px; bottom: 2px; border-radius: 7px; pointer-events: none; z-index: 5;
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--g) 85%, transparent); background: color-mix(in srgb, var(--g) 6%, transparent); }
.btabs-tabbar .tab.btabs-drop-into, .btabs-tabbar .btabs-head.btabs-drop-into { outline: 1.5px solid var(--btabs-accent); outline-offset: 0;
  background-image: radial-gradient(closest-side, color-mix(in srgb, var(--btabs-accent) 14%, transparent), transparent); }
.btabs-dropplus { position: fixed; z-index: 2147483647; display: flex; align-items: center; justify-content: center; width: 16px; height: 16px;
  border-radius: 50%; pointer-events: none; color: var(--btabs-on-accent); background: var(--btabs-accent); box-shadow: var(--btabs-shadow-knob); }
/* Buttons at the edge: flat, like Zotero's toolbar buttons */
.btabs-tools { display: flex; align-items: center; padding: 0 4px; gap: 2px; -moz-window-dragging: no-drag; }
.btabs-tools:empty { display: none; }
.btabs-tools-start { padding: 0 2px 0 0; }
.btabs-tool { appearance: none; -moz-appearance: none; display: flex; align-items: center; justify-content: center; width: var(--btabs-h); height: var(--btabs-h);
  margin: 0; padding: 0; border: 0; border-radius: 5px; background: transparent; color: var(--fill-secondary); }
.btabs-tool:hover { background-color: var(--fill-quinary); }
.btabs-tool:active { background-color: var(--fill-quarternary); }
.btabs-tool:focus-visible { outline: 2px solid var(--color-accent, var(--accent-blue, #4072e5)); outline-offset: -2px; }
.btabs-power:hover { color: var(--accent-red, #db2c3a); }
${BetterTabs.Overview.CSS}
${this.SB.GroupPanel.CSS}
${BetterTabs.Popout.CSS}
${BetterTabs.HoverPreview.CSS}
${BetterTabs.Kit.menuCSS()}
${BetterTabs.PreviewPicker.CSS}
/* T10: full title without delay (as in Better Annotations) */
/* W1: label beside the pointer where letting go opens a window */
.btabs-tearhint { position: fixed; z-index: 2147483647; pointer-events: none; display: flex; align-items: center; gap: 5px; padding: 3px 8px;
  border-radius: 5px; font: menu; font-size: calc(12px * var(--btabs-fs, 1)); color: var(--btabs-on-accent); background: var(--btabs-accent, #027b6f); box-shadow: var(--btabs-shadow-tip); white-space: nowrap; }
.btabs-tearhint[hidden] { display: none; }
/* The tooltip lies partly over the tab bar, which Zotero makes a place to drag the window (-moz-window-dragging: drag).
   On Windows the system then owns the pointer there: it never reached a tooltip that can be scrolled, which closed.
   So the tooltip is no place to drag, and a bridge covers the gap to its tab. */
.btabs-tip { position: fixed; z-index: 2147483647; pointer-events: none; display: flex; flex-direction: column; gap: 2px; -moz-window-dragging: no-drag;
  box-sizing: border-box; width: max-content; max-width: 440px; padding: 4px 8px; border-radius: 5px; font: calc(12px * var(--btabs-fs, 1))/1.35 system-ui, -apple-system, "Segoe UI", sans-serif;
  background-color: Canvas; background-image: linear-gradient(var(--material-menu, Canvas), var(--material-menu, Canvas)); color: var(--fill-primary, CanvasText);
  border: var(--material-border-quarternary, 1px solid rgba(127,127,127,.35)); box-shadow: var(--btabs-shadow-tip); }
.btabs-tip-line1 { font-weight: 600; }
.btabs-tip-line2 { color: var(--fill-secondary, GrayText); }
.btabs-tip-line { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.btabs-tip-headline { font-weight: 600; margin-bottom: 2px; }
`;
  }

  /** Button with the open tabs (left or right) and the power button (right). */
  renderTools() {
    this.tools.replaceChildren();
    this.startTools.replaceChildren();
    if (this.setting("overviewEnabled")) {
      const btn = this.overview.button();
      // O6: with a search field that can be pulled out of the button
      const b = this.setting("overviewSearch") ? this.overview.searchGroup(btn) : btn;
      if (!this.setting("overviewSearch")) {
        this.overview.group = this.overview.inlineField = this.overview.inlineInput = null;
      }
      if (this.setting("overviewPosition") === "start") {
        b.classList.add(b === btn ? "btabs-ov-start" : "btabs-ovs-start");
        this.startTools.append(b);
      }
      else {
        this.tools.append(b);
      }
      b !== btn && this.overview.fitField();
    }
    if (this.setting("emergencyButton")) {
      const b = this.h("button", "btabs-tool btabs-power", {
        title: this.SB.S("tbPowerTip"),
        "aria-label": this.SB.S("tbPowerTip"),
      });
      b.append(this.SB.Icons.make(this.doc, "power", 16));
      b.addEventListener("click", () => this.SB.TabBars.switchOff(true));
      this.tools.append(b);
    }
  }

  // -------------------------------------------------------------------
  // Drawing
  // -------------------------------------------------------------------
  /**
   * Run fn with drawing held back and draw once afterwards. With animations on,
   * the tabs that changed their place slide there (and new ones fade in)
   * instead of jumping.
   */
  batch(fn, { slide = true } = {}) {
    if (this._batch) {
      return fn();
    }
    const before = slide && this.animationsOn() ? this.positions() : null;
    this._batch = { dirty: false, force: false };
    try {
      return fn();
    }
    finally {
      const { dirty, force } = this._batch;
      this._batch = null;
      if (dirty) {
        this.render(force);
      }
      before && this.slide(before);
    }
  }

  /** Left edge of every tab, group tab and pinned element, by a key that survives a new drawing. */
  positions() {
    const out = new Map();
    const add = (key, el) => {
      if (key && el && el.isConnected && !el.hidden) {
        out.set(key, el.getBoundingClientRect().left);
      }
    };
    for (const el of this.strip.children) {
      add(el.dataset.id ? "t:" + el.dataset.id : el.dataset.group ? "h:" + el.dataset.group : null, el);
    }
    for (const el of this.pinZone.children) {
      add(el.dataset.id ? "t:" + el.dataset.id : el.dataset.group ? "p:" + el.dataset.group : null, el);
    }
    return out;
  }

  /** FLIP: elements start at their old place and slide to the new one. */
  slide(before) {
    const after = this.positions();
    const duration = Math.max(80, this.setting("animationDuration") * .75);
    const find = (key) => {
      const [kind, id] = [key.slice(0, 1), key.slice(2)];
      if (kind === "t") {
        return this.nodes.get(id) || [...this.pinZone.children].find(n => n.dataset.id === id);
      }
      return kind === "h" ? this.heads.get(id) : this.pinNodes.get("g:" + id);
    };
    for (const [key, left] of after) {
      const el = find(key);
      if (!el || !el.animate) {
        continue;
      }
      if (!before.has(key)) {
        el.animate([{ opacity: 0, transform: "scale(.85)" }, { opacity: 1, transform: "none" }], { duration, easing: "ease-out" });
        continue;
      }
      const dx = before.get(key) - left;
      if (Math.abs(dx) > 1) {
        el.animate([{ transform: "translateX(" + dx + "px)" }, { transform: "none" }], { duration, easing: "cubic-bezier(.2, .8, .2, 1)" });
      }
    }
  }

  /** Draw or update all tabs; keeps existing elements so that focus and hover stay. */
  render(force = false) {
    if (!this.strip) {
      return;
    }
    if (this._batch) {
      // Several changes in a row (drop: move tabs, then group them): draw once at the end
      this._batch.dirty = true;
      this._batch.force = this._batch.force || force;
      return;
    }
    try {
      this._render(force);
      this.errors = 0;
      // T11: reading progress, outside the drawing of the tabs
      this.SB.Progress.apply(this);
    }
    catch (e) {
      this.SB.logError(e);
      if (++this.errors >= 3) {
        // Keep Zotero usable: back to Zotero's own tab bar
        this.SB.TabBars.switchOff(false, "tbErrorFallback");
      }
    }
  }

  _render(force) {
    const tabs = this.API.tabsForBar(this.win);
    const scrollLeft = this.strip.scrollLeft;
    const settings = this.labelSettings();
    const groupsOn = this.setting("groupsEnabled");
    const pinsOn = this.setting("pinEnabled");
    const memberStyle = this.setting("memberStyle");
    const wanted = [];
    const seen = new Set();
    const seenHeads = new Set();
    let firstDoc = true;

    // Groups and pins of the open tabs
    const groupOf = new Map();
    const counts = new Map();
    for (const t of tabs) {
      t.key = t.library ? null : this.G.keyOf(t.itemID);
      const g = groupsOn ? this.G.groupOfKey(t.key) : null;
      if (g) {
        groupOf.set(t.id, g);
        counts.set(g.id, (counts.get(g.id) || 0) + 1);
      }
      t.pinned = pinsOn && !g && this.G.isPinnedKey(t.key);
      t.pinGroup = pinsOn && g && this.G.isPinnedGroup(g.id) ? g : null;
    }
    // Widths kept while closing tabs with the mouse end as soon as a tab opens (as in Firefox), not only when the
    // pointer leaves the tab bar: a tab opened from the keyboard or the library would otherwise keep that width
    if (this.lockWidth && this.tabKeys && tabs.some(t => !t.library && !this.tabKeys.has(t.id))) {
      this.lockWidth = null;
    }
    this.groupOfTab = groupOf;
    this.tabKeys = new Map(tabs.map(t => [t.id, t.key]));
    this.trackUse(tabs);
    this._facets = new Map();
    const filtering = this.filterActive();
    for (const id of [...this.marked]) {
      if (!tabs.some(t => t.id === id && !t.library)) {
        this.marked.delete(id);
      }
    }

    // Library tab (always outside the scrolling strip)
    const lib = tabs.find(t => t.library);
    this.libPath = lib ? this.libraryLabel(lib) : null;
    this.fixed.replaceChildren();
    if (lib) {
      seen.add(lib.id);
      const libNode = this.buildTab(lib, settings, true);
      libNode.classList.toggle("selected", lib.selected);
      this.fixed.append(libNode, this.sepNode());
    }

    // Tabs shown alone (group ID → node): of a pinned group beside it, of a collapsed group beside its group tab
    this.guests = new Map();
    // Pinned tabs and groups (P1)
    this.renderPins(tabs, groupOf, counts, settings);
    this.bar.classList.toggle("btabs-lib-pins", this.pinNodes.size > 0 && this.setting("pinAlign") !== "end");

    // Members of the visible (not pinned) groups, for first, inner and last
    const visibleMembers = new Map();
    for (const t of tabs) {
      const g = groupOf.get(t.id);
      if (g && !t.pinGroup) {
        if (!visibleMembers.has(g.id)) {
          visibleMembers.set(g.id, []);
        }
        visibleMembers.get(g.id).push(t.id);
      }
    }

    let expandGroup = null;
    const visibleHeads = new Set(); // groups with at least one tab that passes the filter
    // The selected tab of a collapsed group beside its group tab, without unfolding the group (setting)
    const guestOn = this.setting("guestTab");
    for (const t of tabs) {
      if (t.library || t.pinned) {
        continue;
      }
      const g = groupOf.get(t.id) || null;
      // A member of a pinned group never appears in the strip: while it is selected, it stands beside its group (renderPins)
      if (t.pinGroup) {
        const old = this.nodes.get(t.id);
        old && old.remove();
        this.nodes.delete(t.id);
        continue;
      }
      seen.add(t.id);
      let first = false;
      if (g && !t.pinGroup && !seenHeads.has(g.id)) {
        seenHeads.add(g.id);
        wanted.push(this.headNode(g, counts.get(g.id)));
        first = true;
      }
      let node = this.nodes.get(t.id);
      const key = this.signature(t, settings);
      if (!node || force || node.btabsKey !== key) {
        const fresh = this.buildTab(t, settings, false);
        if (node) {
          node.replaceWith(fresh);
        }
        node = fresh;
        this.nodes.set(t.id, node);
      }
      node.classList.toggle("selected", t.selected);
      node.classList.toggle("btabs-marked", this.marked.has(t.id));
      node.classList.toggle("btabs-first-doc", firstDoc && !(g && !t.pinGroup));
      node.classList.toggle("btabs-pin-member", !!t.pinGroup);
      const members = g && visibleMembers.get(g.id);
      // Shown alone: the selected tab of a collapsed group (beside its group tab) or of a pinned group
      const guest = !!g && t.selected && (!!t.pinGroup || (g.collapsed && guestOn));
      node.classList.toggle("btabs-guest", guest);
      if (guest) {
        this.guests.set(g.id, node);
        this.styleMember(node, g, { first: true, last: true, inner: false, style: this.guestLook(!!t.pinGroup).own || "none" });
      }
      else {
        this.styleMember(node, g, {
          first,
          last: !!members && members[members.length - 1] === t.id,
          inner: !!members && members[0] !== t.id,
          style: memberStyle,
        });
      }
      const filteredOut = filtering && !t.pinGroup && !this.passesFilter(t, g);
      node.hidden = (!!(g && !t.pinGroup && g.collapsed) && !guest) || filteredOut;
      node.classList.toggle("btabs-filtered-out", filteredOut);
      if (g && !t.pinGroup && !filteredOut) {
        visibleHeads.add(g.id);
      }
      if (g && !t.pinGroup && g.collapsed && t.selected && !guest) {
        expandGroup = g.id; // G4: the selected tab must be visible
      }
      firstDoc = false;
      if (this.lockWidth) {
        node.style.maxWidth = this.lockWidth + "px";
        node.classList.add("btabs-locked");
      }
      else {
        node.style.removeProperty("max-width");
        node.classList.remove("btabs-locked");
      }
      wanted.push(node);
    }
    // A filter hides group tabs whose tabs are all hidden
    for (const [id, head] of this.heads) {
      head.hidden = filtering && !visibleHeads.has(id);
    }
    this.bar.classList.toggle("btabs-filtering", filtering);
    // The first visible element gets the free space (right alignment)
    const firstEl = wanted.find(el => !el.hidden) || wanted[0];
    if (firstEl && firstEl.classList.contains("btabs-head")) {
      firstEl.classList.add("btabs-first-doc");
    }
    for (const [id, node] of this.nodes) {
      if (!seen.has(id)) {
        node.remove();
        this.nodes.delete(id);
      }
    }
    for (const [id, node] of this.heads) {
      if (!seenHeads.has(id)) {
        node.remove();
        this.heads.delete(id);
      }
      else if (node !== firstEl) {
        node.classList.remove("btabs-first-doc");
      }
    }
    if (!this.spacer) {
      this.spacer = this.h("div", "btabs-strip-spacer");
    }
    wanted.push(this.spacer);

    // Put the elements into the right order with as few moves as possible (areas stay first)
    let ref = this.strip.firstChild;
    while (ref && ref.classList.contains("btabs-area")) {
      ref = ref.nextSibling;
    }
    for (const el of wanted) {
      if (el !== ref) {
        this.strip.insertBefore(el, ref);
      }
      else {
        ref = ref.nextSibling;
      }
    }
    while (ref) {
      const next = ref.nextSibling;
      ref.remove();
      ref = next;
    }

    this.strip.scrollLeft = scrollLeft;
    const selected = tabs.find(t => t.selected);
    if (selected && selected.id !== this.lastSelected && !this.drag && !this.lockWidth) {
      const node = this.nodes.get(selected.id);
      node && !node.hidden && node.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "nearest" });
    }
    this.lastSelected = selected ? selected.id : null;
    this.win.requestAnimationFrame(() => this.afterLayout());
    if (expandGroup && !this.animating.has(expandGroup)) {
      this.SB.setTimeout(() => this.expandGroup(expandGroup), 0);
    }
    this.scheduleNormalize();
    this.overview.updateCount();
    if (this.overview.isOpen) {
      this.overview.renderList();
    }
    this.popout.refresh();
  }

  // -------------------------------------------------------------------
  // O3, O4: last use, order of opening, sorting and filtering
  // -------------------------------------------------------------------

  /** Kinds of documents for the filter: [key, item types]. */
  static get FILTER_TYPES() {
    return [
      ["journalArticle", ["journalArticle"]],
      ["preprint", ["preprint"]],
      ["report", ["report"]],
      ["conferencePaper", ["conferencePaper"]],
      ["book", ["book", "bookSection"]],
    ];
  }

  /** Name of a kind in Zotero's language (“Book / Book Section” for the pair). */
  static kindLabel(key) {
    const kind = BetterTabs.TabBar.FILTER_TYPES.find(x => x[0] === key);
    const name = (type) => {
      try {
        return Zotero.ItemTypes.getLocalizedString(type);
      }
      catch (e) {
        return type;
      }
    };
    return kind ? kind[1].map(name).join(" / ") : key;
  }

  /** Last use from Zotero (time the tab was left) and from the selection; order of opening as tabs appear. */
  trackUse(tabs) {
    const now = Date.now();
    for (const t of tabs) {
      if (!this.openSeq.has(t.id)) {
        this.openSeq.set(t.id, this.nextSeq++);
      }
      if (t.selected) {
        this.usedAt.set(t.id, now);
      }
      else if (!this.usedAt.has(t.id) && t.timeUnselected) {
        this.usedAt.set(t.id, t.timeUnselected);
      }
    }
    if (this.lastSelected && this.lastSelected !== (tabs.find(t => t.selected) || {}).id) {
      this.usedAt.set(this.lastSelected, now);
    }
    for (const id of [...this.openSeq.keys()]) {
      if (!tabs.some(t => t.id === id)) {
        this.openSeq.delete(id);
        this.usedAt.delete(id);
      }
    }
  }

  /** Type, collections and tags of the item of a tab (cached for one drawing). */
  facets(t) {
    let f = this._facets && this._facets.get(t.id);
    if (f) {
      return f;
    }
    f = { type: t.contentType === "note" ? "note" : "other", kind: null, collections: [], tags: [], annotationTags: [], noteTags: [], annotations: 0, reading: 0, rankings: [] };
    try {
      const item = t.itemID && Zotero.Items.get(t.itemID);
      if (item) {
        if (item.isPDFAttachment && item.isPDFAttachment()) {
          f.type = "pdf";
        }
        else if (item.isEPUBAttachment && item.isEPUBAttachment()) {
          f.type = "epub";
        }
        else if (item.isSnapshotAttachment && item.isSnapshotAttachment()) {
          f.type = "snapshot";
        }
        else if (item.isNote && item.isNote()) {
          f.type = "note";
        }
        const top = item.parentItem || item;
        const kind = BetterTabs.TabBar.FILTER_TYPES.find(x => x[1].includes(top.itemType));
        f.kind = kind ? kind[0] : null;
        f.collections = (top.getCollections ? top.getCollections() : []).slice();
        f.tags = (top.getTags ? top.getTags() : []).map(x => x.tag);
        // Tags of the annotations of the document and of the notes of the item (filter “Tag”)
        const tagsOf = list => [...new Set(list.flatMap(x => x.getTags().map(y => y.tag)))];
        f.annotationTags = item.isFileAttachment && item.isFileAttachment() && item.getAnnotations ? tagsOf(item.getAnnotations()) : [];
        const noteIDs = [...(top.isRegularItem && top.isRegularItem() ? top.getNotes() : []), ...(item !== top && item.getNotes ? item.getNotes() : [])];
        f.noteTags = tagsOf(Zotero.Items.get(noteIDs).filter(Boolean));
        // O5: annotations, reading time (Ethereal Style), rankings (Publication Rankings)
        const I = this.SB.Integrations;
        f.annotations = I.annotations(t.itemID);
        f.reading = I.Ethereal.seconds(t.itemID);
        f.rankings = I.Rankings.of(t.itemID);
      }
    }
    catch (e) {
      this.SB.logError(e);
    }
    this._facets && this._facets.set(t.id, f);
    return f;
  }

  filterActive() {
    const f = this.filter;
    return !!(f.types.size || f.groups.size || f.collections.size || f.tags.size || f.annotationTags.size || f.noteTags.size
      || f.reading.size || f.annotations.size || f.rankings.size || f.text);
  }

  /** Within one kind any choice matches, all kinds must match; the selected tab is always shown. */
  passesFilter(t, g) {
    if (t.selected || t.library) {
      return true;
    }
    const f = this.filter;
    const x = this.facets(t);
    if (f.types.size && !f.types.has(x.kind)) {
      return false;
    }
    if (f.groups.size && !f.groups.has(g ? g.id : "")) {
      return false;
    }
    if (f.collections.size && !x.collections.some(c => f.collections.has(c))) {
      return false;
    }
    if (f.tags.size && !x.tags.some(tag => f.tags.has(tag))) {
      return false;
    }
    if (f.annotationTags.size && !x.annotationTags.some(tag => f.annotationTags.has(tag))) {
      return false;
    }
    if (f.noteTags.size && !x.noteTags.some(tag => f.noteTags.has(tag))) {
      return false;
    }
    const I = this.SB.Integrations;
    if (f.reading.size && !f.reading.has(I.Ethereal.bucket(x.reading))) {
      return false;
    }
    if (f.annotations.size && !f.annotations.has(I.annotationBucket(x.annotations))) {
      return false;
    }
    if (f.rankings.size && !(x.rankings.length ? x.rankings.some(r => f.rankings.has(r.db + ":" + r.cls)) : f.rankings.has(""))) {
      return false;
    }
    if (f.text) {
      if (!this.SB.TabSearch.match(this, t, g, f.text)) {
        return false;
      }
    }
    return true;
  }

  /** The full-text search has answered: the list and a filtered tab bar draw again. */
  onSearchResults() {
    this.overview.panel && this.overview.renderList();
    if (this.filter.text) {
      this.render(true);
    }
  }

  setFilter(change) {
    Object.assign(this.filter, change);
    this.render();
    this.afterLayout();
  }

  clearFilter() {
    this.setFilter({ types: new Set(), groups: new Set(), collections: new Set(), tags: new Set(), annotationTags: new Set(), noteTags: new Set(),
      reading: new Set(), annotations: new Set(), rankings: new Set(), text: "" });
  }

  /**
   * Values to sort by: title, first author, year, last use, order of opening,
   * reading time, annotations, ranking of one database ("ranking:SJR").
   * Ascending puts the most recent, the longest read, the most annotated and
   * the best ranked first; tabs without a value go to the end.
   */
  sortValue(t, by) {
    if (by.startsWith("ranking:")) {
      const db = by.slice(8);
      const r = this.facets(t).rankings.find(x => x.db === db);
      return r ? -r.score : null;
    }
    const d = this.itemData(t);
    switch (by) {
      case "reading": {
        const sec = this.facets(t).reading;
        return sec > 0 ? -sec : null;
      }
      case "annotations":
        return -this.facets(t).annotations;
      case "author":
        return d && d.creators && d.creators[0] ? (d.creators[0].lastName || d.creators[0].name || "") : "\uffff" + (t.title || "");
      case "year": {
        const y = d && parseInt(d.year, 10);
        return Number.isFinite(y) ? y : null;
      }
      case "recent":
        return -(this.usedAt.get(t.id) || 0);
      case "opened":
        return this.openSeq.has(t.id) ? this.openSeq.get(t.id) : 1e9;
      default:
        return (d && d.title) || t.title || "";
    }
  }

  /**
   * Sort the tabs (changes Zotero's order). Groups keep their places and
   * their tabs are sorted inside; the other tabs are sorted among the places
   * of tabs without a group. Pinned tabs stay as they are.
   */
  sortTabs(by, dir) {
    const tabs = this.API.tabsForBar(this.win);
    this._facets = this._facets || new Map();
    const before = tabs.map(t => t.id);
    const collator = new Intl.Collator(Zotero.locale || undefined, { sensitivity: "base", numeric: true });
    const cmp = (a, b) => {
      const va = this.sortValue(a, by);
      const vb = this.sortValue(b, by);
      if (va === null || vb === null) {
        return va === vb ? 0 : va === null ? 1 : -1; // without a value (year, ranking, reading time): always at the end
      }
      const r = typeof va === "string" ? collator.compare(va, vb) : va - vb;
      return dir === "desc" ? -r : r;
    };
    const parts = new Map(); // group id or "" → [indexes]
    tabs.forEach((t, i) => {
      if (t.library) {
        return;
      }
      const key = this.G.keyOf(t.itemID);
      const g = this.groupOfTab.get(t.id);
      if ((key && this.G.isPinnedKey(key) && !g) || (g && this.G.isPinnedGroup(g.id))) {
        return;
      }
      const part = g ? g.id : "";
      parts.has(part) || parts.set(part, []);
      parts.get(part).push(i);
    });
    const order = before.slice();
    for (const idx of parts.values()) {
      const sorted = idx.map(i => tabs[i]).sort(cmp); // stable: equal values keep their order
      idx.forEach((i, k) => {
        order[i] = sorted[k].id;
      });
    }
    if (order.every((id, i) => id === before[i])) {
      return false;
    }
    // The order before the first sorting: “Remove sorting” goes back to it
    this.lastOrder = this.lastOrder || before;
    this.batch(() => this.API.setOrder(this.win, order));
    return true;
  }

  /** Back to the order before the first sorting (tabs opened since then stay at the end). */
  undoSort() {
    if (!this.lastOrder) {
      return;
    }
    const now = this.API.tabsForBar(this.win).map(t => t.id);
    const order = this.lastOrder.filter(id => now.includes(id)).concat(now.filter(id => !this.lastOrder.includes(id)));
    this.lastOrder = null;
    this.batch(() => this.API.setOrder(this.win, order));
  }

  /** S1: open a saved group; if its tabs are open, show the group instead. */
  async openSaved(id) {
    const G = this.G;
    const saved = G.getSaved(id);
    if (!saved) {
      return;
    }
    const open = G.openOf(id);
    if (open) {
      G.setCollapsed(open.id, false);
      const t = this.API.tabsForBar(this.win).find(x => open.members.includes(G.keyOf(x.itemID)));
      t && this.API.select(this.win, t.id);
      return;
    }
    const openKeys = new Set(this.API.tabsForBar(this.win).map(t => G.keyOf(t.itemID)).filter(Boolean));
    const ids = saved.keys.filter(k => !openKeys.has(k)).map(k => this.API.itemIDOfKey(k)).filter(Boolean);
    if (!ids.length && !saved.keys.some(k => openKeys.has(k))) {
      this.SB.notify(this.SB.S("savedMissing"));
      return;
    }
    await this.API.openItems(this.win, ids);
    this.batch(() => G.restoreSaved(id));
  }

  /** Pinned tabs (squares with their icon) and pinned groups (squares or with name) in the order of pinning. */
  renderPins(tabs, groupOf, counts, settings) {
    const zone = this.pinZone;
    const pins = this.setting("pinEnabled") ? this.G.data.pins : [];
    const wanted = [];
    const seen = new Set();
    const shape = this.setting("pinnedGroupShape");
    for (const p of pins) {
      if (p.kind === "tab") {
        const t = tabs.find(x => x.key === p.key && x.pinned);
        if (!t) {
          continue;
        }
        const id = "t:" + p.key;
        seen.add(id);
        let node = this.pinNodes.get(id);
        const sig = this.signature(t, settings) + "pin";
        if (!node || node.btabsKey !== sig) {
          const fresh = this.buildTab(t, settings, false, { pinned: true });
          fresh.btabsKey = sig;
          if (node) {
            node.replaceWith(fresh);
          }
          node = fresh;
          this.pinNodes.set(id, node);
        }
        node.classList.toggle("selected", t.selected);
        node.classList.toggle("btabs-marked", this.marked.has(t.id));
        wanted.push(node);
      }
      else {
        const g = this.G.get(p.id);
        const n = g && counts.get(g.id);
        if (!g || !n) {
          continue;
        }
        const id = "g:" + g.id;
        seen.add(id);
        const open = tabs.find(t => t.selected && groupOf.get(t.id) === g);
        const node = this.pinGroupNode(g, n, shape, !!open);
        this.pinNodes.set(id, node);
        wanted.push(node);
        // Its selected tab: directly beside it, like the pinned tabs outside the scrolling tabs
        if (open) {
          const mid = "m:" + g.id;
          seen.add(mid);
          let tab = this.pinNodes.get(mid);
          const sig = this.signature(open, settings) + "guest";
          if (!tab || tab.btabsKey !== sig || tab.dataset.id !== open.id) {
            const fresh = this.buildTab(open, settings, false);
            fresh.btabsKey = sig;
            tab && tab.replaceWith(fresh);
            tab = fresh;
            this.pinNodes.set(mid, tab);
          }
          tab.classList.add("selected", "btabs-pin-member", "btabs-guest");
          tab.classList.toggle("btabs-marked", this.marked.has(open.id));
          this.guests.set(g.id, tab);
          this.styleMember(tab, g, { first: true, last: true, inner: false, style: this.guestLook(true).own || "none" });
          wanted.push(tab);
        }
      }
    }
    for (const [id, node] of this.pinNodes) {
      if (!seen.has(id)) {
        node.remove();
        this.pinNodes.delete(id);
      }
    }
    if (wanted.length) {
      if (!this.pinSep) {
        this.pinSep = this.h("div", "btabs-sep", { "aria-hidden": "true" });
      }
      wanted.push(this.pinSep, this.pinLine);
    }
    let ref = zone.firstChild;
    for (const el of wanted) {
      if (el !== ref) {
        zone.insertBefore(el, ref);
      }
      else {
        ref = ref.nextSibling;
      }
    }
    while (ref) {
      const next = ref.nextSibling;
      ref.remove();
      ref = next;
    }
  }

  /** A pinned group: square with the initial (and the name on hover), or with its name. */
  pinGroupNode(g, count, shape, active) {
    const s = k => this.setting(k);
    const id = "g:" + g.id;
    let el = this.pinNodes.get(id);
    if (!el) {
      el = this.h("div", "btabs-head btabs-pin-group", { "data-group": g.id, "data-pin": "group", role: "button", tabindex: "-1", draggable: "true" });
      el.addEventListener("mousedown", (e) => {
        if (e.button === 0) {
          e.stopPropagation();
        }
      });
      el.addEventListener("click", (e) => {
        if (e.button === 0 && !(this.editing && this.editing.groupID === g.id)) {
          this.popout.toggle(g.id, el);
        }
      });
      el.addEventListener("dblclick", e => e.preventDefault());
      el.addEventListener("contextmenu", (e) => {
        e.preventDefault();
        this.popout.close(true);
        this.win.setTimeout(() => this.SB.GroupPanel.open(this, g.id, { anchor: el }), 0);
      });
      el.addEventListener("mouseenter", () => this.popout.hover(g.id, el, true));
      el.addEventListener("mouseleave", () => this.popout.leave());
      el.addEventListener("dragstart", e => this.onDragStart(e, null, el, g.id, { kind: "group", id: g.id }));
      el.addEventListener("dragend", e => this.onDragEnd(e));
    }
    const group = this.G.get(g.id) || g;
    const color = this.G.colorOf(group);
    // A group without a name stays a square (it has no name to show) and does not unfold on hover;
    // an initial becomes the group icon
    const unnamed = this.G.unnamed(group);
    const square = shape === "square" || unnamed;
    let iconKind = s("pinGroupIcon");
    if (unnamed && iconKind === "initial") {
      iconKind = "folder";
    }
    // Group icon “Off”: the square with “Icon” stays empty, only its color shows (decision of 2026-12-04)
    const iconOff = s("groupIcon") === "off";
    // A group without a name shows the number of its tabs instead, as its group tab does
    if (iconKind === "folder" && iconOff) {
      iconKind = unnamed ? "count" : "none";
    }
    let style = this.SB.Marks.headStyle(s, true);
    // An empty square with a dot or square marker would show no color at all: then a border
    if (square && iconKind === "none" && ["dot", "square", "icon", "tintText", "none"].includes(style)) {
      style = "border";
    }
    el.className = "btabs-head btabs-pin-group btabs-collapsed" + (square ? " btabs-pin-square" : "") + (unnamed ? " btabs-unnamed" : "")
      + this.activeMarkClass(active);
    el.style.setProperty("--g", color);
    el.style.setProperty("--g-text", this.SB.textOn(color));
    const label = this.G.displayName(group) + " · " + this.SB.S("pvTabs", { n: count });
    el.setAttribute("aria-label", label);
    const editing = this.editing && this.editing.groupID === g.id ? this.editing.input : null;
    if (editing && el.contains(editing)) {
      return el;
    }
    el.replaceChildren();
    if (editing) {
      el.classList.remove("btabs-pin-square");
      el.append(editing);
      this.decorateHead(el, group, style);
      return el;
    }
    if (square) {
      if (iconKind === "folder") {
        const folder = this.SB.Icons.group(this.doc, 16, this.setting("groupIcon"));
        folder.setAttribute("class", "btabs-pin-folder");
        el.append(folder);
      }
      else if (iconKind === "initial" || iconKind === "count") {
        const initial = this.h("span", "btabs-pin-initial" + (iconKind === "count" ? " btabs-pin-num" : ""));
        initial.textContent = iconKind === "count" ? String(count) : (group.name.trim()[0] || "?").toUpperCase();
        el.append(initial);
      }
      if (unnamed) {
        this.appendBadge(el, count);
        this.decorateHead(el, group, style, { pinnedSquare: true });
        return el;
      }
      // Unfolds to the full group tab while the pointer rests on it
      const pop = this.h("div", "btabs-libpop btabs-pinpop");
      if (!iconOff) {
        const popIcon = this.SB.Icons.group(this.doc, 16, this.setting("groupIcon"));
        popIcon.setAttribute("class", "btabs-pin-folder");
        pop.append(popIcon);
      }
      const popText = this.h("span", "btabs-libpop-text");
      popText.textContent = group.name;
      pop.append(popText);
      // The number appears once: not in the unfolded name while the badge shows it
      if (s("pinUnfoldCount") && !(s("groupCount") === "badge")) {
        const popCount = this.h("span", "btabs-count");
        popCount.textContent = "· " + count;
        pop.append(popCount);
      }
      el.append(pop);
      this.appendBadge(el, count);
      this.decorateHead(el, group, style, { pinnedSquare: true });
      return el;
    }
    const name = this.h("span", "btabs-head-name");
    name.textContent = group.name;
    el.append(name);
    this.appendCount(el, count);
    this.decorateHead(el, group, style);
    return el;
  }

  /**
   * Close button after dwelling (setting dwellClose): resting the pointer on
   * a group tab, a pinned tab or a pinned group for dwellCloseDelay shows
   * Zotero's close button of tabs (in its hover look) at the place of the
   * icon; in a pinned square it is centered. A click closes the group or the
   * pinned tab, after a question (dwellCloseConfirm). Tabs that are not
   * pinned keep Zotero's close button.
   */
  hoverBtnOver(e) {
    if (!this.setting("dwellClose") || this.drag) {
      this.hoverBtnHide();
      return;
    }
    const host = e.target.closest && e.target.closest(".btabs-head, .tab.btabs-pin");
    if (!host || !this.inner.contains(host) || host.classList.contains("btabs-editing") || host.querySelector(".btabs-head-input")) {
      if (!(this.hb && this.hb.btn.contains(e.target))) {
        this.hoverBtnHide();
      }
      return;
    }
    if (this.hb && this.hb.host === host && (this.hb.timer || this.hb.btn.isConnected)) {
      return;
    }
    this.hoverBtnHide();
    const hb = { host, btn: null, timer: null };
    hb.timer = this.win.setTimeout(() => {
      hb.timer = null;
      this.hb === hb && host.isConnected && this.hoverBtnShow(hb);
    }, this.setting("dwellCloseDelay"));
    this.hb = hb;
  }

  hoverBtnShow(hb) {
    const SB = this.SB;
    const host = hb.host;
    const pinnedTab = host.matches(".tab.btabs-pin");
    const groupID = host.dataset.group || null;
    const tabID = pinnedTab ? host.dataset.id : null;
    if (!pinnedTab && !groupID) {
      return;
    }
    // A group without a name is a square like a pinned group: the button at the same place, centered
    const square = pinnedTab || host.classList.contains("btabs-pin-square") || host.classList.contains("btabs-unnamed");
    const btn = this.h("div", "btabs-hclose", { role: "button" });
    btn.title = SB.S(groupID ? "hoverCloseGroupTip" : "hoverCloseTip");
    btn.setAttribute("aria-label", btn.title);
    btn.append(this.cssIcon("x-8", "icon-16"));
    // Place: centered in a pinned square (and over the icon when it unfolds), else over the group icon,
    // without it at the start of the name (on the background of the tab bar)
    if (square) {
      btn.classList.add("btabs-hclose-sq");
    }
    else {
      const icon = host.querySelector(":scope > .btabs-head-icon");
      const hr = host.getBoundingClientRect();
      if (icon) {
        const ir = icon.getBoundingClientRect();
        btn.style.insetInlineStart = Math.round(ir.left - hr.left + ir.width / 2 - 8) + "px";
      }
      else {
        // Without the group icon: at the end of the group tab, where tabs have their close button; the name fades out
        // below it and the number of tabs gives way, so that nothing moves
        btn.style.insetInlineEnd = Math.max(4, (parseFloat(this.win.getComputedStyle(host).paddingInlineEnd) || 8) - 4) + "px";
        btn.classList.add("btabs-hclose-end");
        host.classList.add("btabs-hb-end");
      }
    }
    btn.addEventListener("mousedown", (e) => {
      // No drag of the element, no selection
      e.preventDefault();
      e.stopPropagation();
    });
    btn.addEventListener("dblclick", e => e.stopPropagation());
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.button !== 0) {
        return;
      }
      this.hoverBtnHide();
      this.popout.close(true);
      try {
        if (!this.confirmDwellClose(groupID, tabID)) {
          return;
        }
        groupID ? this.closeGroup(groupID) : this.API.close(this.win, tabID);
      }
      catch (err) {
        SB.logError(err);
      }
    });
    host.classList.add("btabs-hb-host", "btabs-hb-on");
    host.append(btn);
    hb.btn = btn;
  }

  /**
   * The question before closing with the close button after dwelling, with
   * the ways back (undo, “Recently closed”) and where to switch it off.
   * “Don't ask again” switches the question off. True: close.
   */
  confirmDwellClose(groupID, tabID) {
    const SB = this.SB;
    if (!this.setting("dwellCloseConfirm")) {
      return true;
    }
    let title;
    let text;
    const back = [];
    if (groupID) {
      const g = this.G.get(groupID);
      if (!g) {
        return false;
      }
      const n = this.API.tabsForBar(this.win).filter(t => !t.library && g.members.includes(this.G.keyOf(t.itemID))).length;
      title = SB.S("dwellCloseGroupTitle");
      text = SB.S(n === 1 ? "dwellCloseGroupText1" : "dwellCloseGroupText", { name: this.G.displayName(g), n });
      const undo = SB.Shortcuts ? SB.Shortcuts.format(SB.Shortcuts.get("undo")) : "";
      undo && back.push(SB.S("dwellCloseUndo", { key: undo }));
    }
    else {
      const t = this.API.tabsForBar(this.win).find(x => x.id === tabID);
      title = SB.S("dwellCloseTabTitle");
      text = SB.S("dwellCloseTabText", { name: (t && t.title) || "…" });
    }
    back.push(SB.S("dwellCloseRecent"));
    const msg = [text, back.join(" "), SB.S("dwellCloseSettings")].join("\n\n");
    const ps = Services.prompt;
    const flags = ps.BUTTON_POS_0 * ps.BUTTON_TITLE_IS_STRING + ps.BUTTON_POS_1 * ps.BUTTON_TITLE_CANCEL + ps.BUTTON_POS_1_DEFAULT;
    const check = { value: false };
    const answer = ps.confirmEx(this.win, title, msg, flags, SB.S("dwellCloseButton"), null, null, SB.S("dwellCloseDontAsk"), check);
    if (answer !== 0) {
      return false;
    }
    if (check.value) {
      SB.Store.setSetting("dwellCloseConfirm", false).catch(e => SB.logError(e));
    }
    return true;
  }

  hoverBtnHide() {
    const hb = this.hb;
    if (!hb) {
      return;
    }
    this.hb = null;
    this.win.clearTimeout(hb.timer);
    hb.btn && hb.btn.remove();
    hb.host.classList.remove("btabs-hb-host", "btabs-hb-on", "btabs-hb-end");
  }

  sepNode() {
    if (!this.sep) {
      this.sep = this.h("div", "btabs-sep", { "aria-hidden": "true" });
    }
    return this.sep;
  }

  labelSettings() {
    const out = {};
    for (const k of ["titleFormat", "titleParts", "titleSeparator", "citationLength", "libPath", "libMode", "libUnfold",
      "tooltipEnabled", "instantTooltip", "tooltipLine1", "tooltipLine2", "tooltipAuthors", "memberStyle", "tabIcon", "pinUnfold"]) {
      out[k] = this.setting(k);
    }
    return out;
  }

  /** Data of the item of a tab for labels and the tooltip, or null. */
  itemData(t) {
    if (!t.itemID) {
      return null;
    }
    try {
      const item = Zotero.Items.get(t.itemID);
      return item ? this.SB.Titles.fromItem(item) : null;
    }
    catch (e) {
      return null;
    }
  }

  /** Pieces of the label after the setting (T1); null keeps Zotero's title with its markup. */
  labelPieces(t, settings) {
    if (t.library || settings.titleFormat === "zotero") {
      return null;
    }
    const data = this.itemData(t);
    return data ? this.SB.Titles.pieces(data, t.title, settings) : null;
  }

  /** Text of the library tab: the path of the collection (T8) or Zotero's title. */
  libraryLabel(t) {
    if (this.setting("libPath")) {
      const path = this.API.libraryPath(this.win);
      if (path && path.length) {
        return path;
      }
    }
    return [t.title];
  }

  /** The two lines of the tooltip of a tab (T10). */
  tipLines(t, settings) {
    if (t.library) {
      return [(this.libPath || [t.title]).join(" › "), ""];
    }
    const d = this.itemData(t);
    if (!d) {
      return [t.title, ""];
    }
    const one = this.SB.Titles.tooltipLine(d, settings.tooltipLine1, settings);
    const two = this.SB.Titles.tooltipLine(d, settings.tooltipLine2, settings);
    return one || two ? [one, two] : [t.title, ""];
  }

  /** What decides whether a tab element must be built again. */
  signature(t, settings) {
    const g = this.groupOfTab.get(t.id);
    return JSON.stringify([t.title, t.icon, this.iconType(t), t.isItemType, t.audioStatus, t.library, settings,
      t.library ? this.libPath : this.labelPieces(t, settings), settings.memberStyle === "icon" && g ? g.id : null,
      this.filter.text || "", this.filter.text ? this.SB.TabSearch.match(this, t, g, this.filter.text) : null]);
  }

  buildTab(t, settings, fixed, { pinned = false } = {}) {
    const tab = this.h("div", "tab" + (t.library ? " btabs-lib" : "") + (pinned ? " btabs-pin" : ""),
      { "data-id": t.id, tabindex: "-1", draggable: t.library ? "false" : "true" });
    if (t.library) {
      tab.append(this.libGrip(tab));
      if (settings.libUnfold !== "off") {
        // The label may have changed since the last layout (another collection): measure again before it unfolds
        tab.addEventListener("mouseenter", () => BetterTabs.TabBar.measureOne(tab, k => this.setting(k)));
      }
    }
    tab.btabsKey = fixed ? null : this.signature(t, settings);
    const g = this.groupOfTab.get(t.id);
    let icon;
    if (settings.memberStyle === "icon" && g && !t.library && !pinned) {
      // Document icon in the color of the group
      icon = this.SB.Icons.make(this.doc, "documentFilled", 16);
      icon.setAttribute("class", "tab-icon btabs-tint-icon");
    }
    else if (pinned && settings.tabIcon === "none") {
      // Without document icons a pinned tab shows a small gray square instead
      icon = this.h("span", "tab-icon btabs-pin-ph");
    }
    else {
      icon = t.isItemType ? this.cssIcon("item-type", "tab-icon") : this.cssIcon(t.icon || "library", "tab-icon");
      if (t.isItemType && t.icon) {
        icon.dataset.itemType = this.iconType(t);
      }
    }
    tab.append(icon);

    if (t.audioStatus && t.audioStatus.active) {
      const audio = this.h("div", "tab-audio-status", {
        role: "button",
        "data-l10n-id": "reader-tab-audio-" + (t.audioStatus.paused ? "play" : "pause"),
      });
      audio.append(this.cssIcon(t.audioStatus.paused ? "play" : "pause", "icon-16"));
      audio.addEventListener("click", (e) => {
        e.stopPropagation();
        this.API.toggleAudio(this.win, t.id);
      });
      audio.addEventListener("mousedown", e => e.stopPropagation());
      tab.append(audio);
    }

    const name = this.h("div", "tab-name");
    const text = this.h("span", "btabs-tab-text");
    let plain;
    const libExpands = t.library && settings.libUnfold !== "off";
    if (t.library) {
      const path = this.libPath || [t.title];
      path.forEach((p, i) => {
        if (i) {
          text.append(this.h("span", "btabs-pathsep"));
          text.lastChild.textContent = "›";
        }
        text.append(this.doc.createTextNode(p));
      });
      plain = path.join(" › ");
      if (libExpands) {
        const pop = this.h("div", "btabs-libpop");
        const popText = this.h("span", "btabs-libpop-text");
        popText.textContent = plain;
        pop.append(icon.cloneNode(true), popText);
        tab.append(pop);
      }
    }
    else {
      const pieces = this.labelPieces(t, settings);
      if (pieces) {
        this.SB.Titles.fill(text, pieces);
        plain = pieces.map(p => p.text).join("");
      }
      else if (t.renderTitle) {
        plain = this.API.renderTitle(t.title, text);
      }
      else {
        text.textContent = t.title;
        plain = t.title;
      }
    }
    name.append(text);
    tab.append(name);
    tab.setAttribute("aria-label", plain || "");
    // Search text applied to the tab bar: the words marked in the label, or the whole tab for a hit in the item
    if (this.filter.text && !t.library) {
      const hit = this.SB.TabSearch.match(this, t, g, this.filter.text);
      if (hit === "label") {
        this.SB.TabSearch.highlight(text, this.filter.text) || tab.classList.add("btabs-hit");
      }
      else if (hit === "item") {
        tab.classList.add("btabs-hit");
      }
    }
    if (pinned) {
      // Unfolds to the size of a normal tab while the pointer rests on it (P1)
      const pop = this.h("div", "btabs-libpop btabs-pinpop");
      const popText = this.h("span", "btabs-libpop-text");
      popText.textContent = plain || t.title;
      pop.append(icon.cloneNode(true), popText);
      tab.append(pop);
    }
    if (settings.tooltipEnabled && !settings.instantTooltip && !(libExpands && settings.libMode === "square")) {
      // Zotero's tooltip with the same two lines
      (pinned ? tab : name).setAttribute("title", this.tipLines(t, settings).filter(Boolean).join("\n"));
    }

    if (!t.library) {
      const close = this.h("div", "tab-close");
      close.append(this.cssIcon("x-8", "icon-16"));
      close.addEventListener("click", e => this.onClose(e, t.id));
      tab.append(close);
    }

    tab.addEventListener("mousedown", e => this.onMouseDown(e, t));
    tab.addEventListener("click", () => this.onClick());
    tab.addEventListener("contextmenu", e => this.onContextMenu(e, t.id));
    tab.addEventListener("auxclick", (e) => {
      if (e.button === 1 && !t.library) {
        this.API.close(this.win, t.id);
      }
    });
    if (settings.tooltipEnabled && settings.instantTooltip && !(libExpands && settings.libMode === "square")) {
      tab.addEventListener("mouseenter", () => this.scheduleTip(tab, t, settings));
      tab.addEventListener("mouseleave", () => this.leaveTip());
    }
    if (!t.library) {
      // H1: preview of the document below the tab (inside the tooltip, if it is shown)
      tab.addEventListener("mouseenter", () => this.hover.schedule(tab, t.itemID, "below"));
      tab.addEventListener("mouseleave", () => this.hover.leave());
    }
    if (!t.library && !fixed) {
      const pin = pinned ? { kind: "tab", key: t.key } : null;
      tab.addEventListener("dragstart", e => this.onDragStart(e, t.id, tab, null, pin));
      tab.addEventListener("dragend", e => this.onDragEnd(e));
    }
    return tab;
  }

  /** The number as a badge, if the setting asks for one (squares have no room for a number after a name). */
  appendBadge(el, count) {
    if (this.setting("groupCount") === "badge") {
      const badge = this.h("span", "btabs-count-badge");
      badge.textContent = String(count);
      el.append(badge);
    }
  }

  /** Classes of the highlight of a pinned group whose tab is open (setting pinActiveMark). */
  activeMarkClass(active) {
    const mode = this.setting("pinActiveMark");
    return active && mode && mode !== "off" ? " btabs-pin-active btabs-pa-" + mode : "";
  }

  /**
   * Marking of a tab shown alone (beside its collapsed group tab, or of a
   * pinned group), after the setting guestStyle: the style of the tabs of
   * the group, or a border, a light fill or a bar of its own. Returns the
   * style for the tab itself and the one drawn across group tab and tab
   * (span), if any.
   */
  guestLook(pinned) {
    const mode = this.setting("guestStyle");
    const member = this.setting("memberStyle");
    const spans = this.SB.Marks.SPAN_STYLES;
    if (mode === "member") {
      if (!spans.includes(member)) {
        return { own: member, span: null };
      }
      // Beside a pinned group the tab stands alone, outside the scrolling tabs: the style across a group as the
      // same look on the tab itself (a line below as a bar below, a border around the group as a border, fills as a light fill)
      return pinned ? { own: { line: "barBottom", borderGroup: "border" }[member] || "lightFill", span: null } : { own: null, span: member };
    }
    if (mode === "border") {
      // Around group tab and tab together; the tab of a pinned group stands alone: around the tab
      return pinned ? { own: "border", span: null } : { own: null, span: "borderGroup" };
    }
    return { own: mode, span: null };
  }

  appendCount(el, count) {
    if (this.setting("groupCount") === "off") {
      return;
    }
    if (this.setting("groupCount") === "badge") {
      const badge = this.h("span", "btabs-count-badge");
      badge.textContent = String(count);
      el.append(badge);
    }
    else {
      const c = this.h("span", "btabs-count");
      c.textContent = "· " + count;
      el.append(c);
    }
  }

  /** Group tab: name, count, surface and marker for the state (collapsed or expanded). */
  headNode(g, count) {
    const s = k => this.setting(k);
    let head = this.heads.get(g.id);
    if (!head) {
      head = this.h("div", "btabs-head", { "data-group": g.id, role: "button", tabindex: "-1", draggable: "true" });
      head.addEventListener("mousedown", (e) => {
        if (e.button === 0) {
          e.stopPropagation();
        }
      });
      head.addEventListener("click", (e) => {
        if (e.button === 0 && !(this.editing && this.editing.groupID === g.id)) {
          this.popout.close(true);
          this.toggleGroup(g.id);
        }
      });
      head.addEventListener("dblclick", e => e.preventDefault()); // do not maximize the window
      head.addEventListener("contextmenu", (e) => {
        e.preventDefault();
        this.popout.close(true);
        this.win.setTimeout(() => this.SB.GroupPanel.open(this, g.id), 0);
      });
      head.addEventListener("mouseenter", () => {
        const cur = this.G.get(g.id);
        if (cur && cur.collapsed) {
          this.popout.hover(g.id, head, false);
        }
      });
      head.addEventListener("mouseleave", () => this.popout.leave());
      head.addEventListener("dragstart", (e) => {
        if (this.editing && this.editing.groupID === g.id) {
          e.preventDefault();
          return;
        }
        this.onDragStart(e, null, head, g.id);
      });
      head.addEventListener("dragend", e => this.onDragEnd(e));
      this.heads.set(g.id, head);
    }
    const group = this.G.get(g.id) || g;
    const color = this.G.colorOf(group);
    const editing = this.editing && this.editing.groupID === g.id ? this.editing.input : null;
    head.className = "btabs-head" + (group.collapsed ? " btabs-collapsed" : "") + (editing ? " btabs-editing" : "");
    // A field inside an element that can be dragged takes no selection with the mouse and hides its caret (Gecko)
    head.setAttribute("draggable", editing ? "false" : "true");
    head.style.setProperty("--g", color);
    head.style.setProperty("--g-text", this.SB.textOn(color));
    head.setAttribute("aria-expanded", group.collapsed ? "false" : "true");
    const label = this.G.displayName(group) + " · " + this.SB.S("pvTabs", { n: count });
    head.setAttribute("aria-label", label);
    let style = this.SB.Marks.headStyle(s, group.collapsed);
    // Without a name: a square like a pinned group, with the group icon, or with the number of its tabs when the icon is
    // off (as a pinned group can show it), so that the square never stays empty
    const unnamed = this.G.unnamed(group) && !editing;
    head.classList.toggle("btabs-unnamed", unnamed);
    const unnamedNum = unnamed && this.setting("groupIcon") === "off" && style !== "icon";
    if (editing && head.contains(editing)) {
      // Keep the name field (and its focus); only the count and the look change
      const c = head.querySelector(".btabs-count, .btabs-count-badge");
      if (c) {
        c.textContent = c.classList.contains("btabs-count-badge") ? String(count) : "· " + count;
      }
      this.decorateHead(head, group, style);
      return head;
    }
    head.replaceChildren();
    if (editing) {
      head.append(editing);
    }
    else if (!unnamed) {
      const name = this.h("span", "btabs-head-name");
      name.textContent = group.name;
      head.append(name);
    }
    if (unnamedNum) {
      const num = this.h("span", "btabs-pin-initial btabs-pin-num");
      num.textContent = String(count);
      head.append(num);
    }
    else {
      unnamed ? this.appendBadge(head, count) : this.appendCount(head, count);
    }
    this.decorateHead(head, group, style);
    return head;
  }

  /** Style of a group tab (D1), plus what the style of its member tabs asks of it. */
  decorateHead(head, group, style, { pinnedSquare = false } = {}) {
    const Marks = this.SB.Marks;
    const strong = this.bar.classList.contains("btabs-strongfill");
    head.querySelector(":scope > .btabs-head-icon")?.remove();
    head.classList.remove("btabs-head-wicon");
    // In a pinned square there is no room for a dot or a square: the icon (or initial) takes the color instead
    const squareTint = pinnedSquare && (style === "dot" || style === "square" || style === "icon" || style === "tintText");
    Marks.decorate(head, squareTint ? null : style, (tag, cls) => this.h(tag, cls), { head: true, strongFill: strong });
    head.classList.toggle("btabs-sq-tint", squareTint);
    // The group icon before the name (setting), in the group color with the style “Group icon in the group color”
    if ((style === "icon" || this.setting("groupIcon") !== "off") && !pinnedSquare) {
      const icon = this.SB.Icons.group(this.doc, 16, this.setting("groupIcon"));
      icon.setAttribute("class", "btabs-head-icon" + (style === "icon" ? " btabs-tinted" : ""));
      head.classList.add("btabs-head-wicon");
      head.insertBefore(icon, head.querySelector(":scope > .btabs-head-name, :scope > .btabs-head-input") || head.firstChild);
    }
    const memberStyle = this.setting("memberStyle");
    const expanded = !group.collapsed && !pinnedSquare;
    head.classList.toggle("btabs-joined-head", expanded && memberStyle === "joined");
    if (expanded && memberStyle === "fill" && strong && style !== "fill" && style !== "lightFill") {
      head.classList.add("btabs-on-fill");
    }
  }

  styleMember(node, g, { first, last, inner, style }) {
    for (const c of [...node.classList]) {
      if (c.startsWith("btabs-mb-")) {
        node.classList.remove(c);
      }
    }
    const Marks = this.SB.Marks;
    if (!g) {
      Marks.decorate(node, null, (tag, cls) => this.h(tag, cls));
      node.style.removeProperty("--g");
      node.style.removeProperty("--g-text");
      return;
    }
    const color = this.G.colorOf(g);
    node.style.setProperty("--g", color);
    node.style.setProperty("--g-text", this.SB.textOn(color));
    node.classList.add("btabs-mb");
    if (first) {
      node.classList.add("btabs-mb-first");
    }
    if (last) {
      node.classList.add("btabs-mb-last");
    }
    if (inner) {
      node.classList.add("btabs-mb-in");
    }
    // Styles across the whole group are drawn by updateSpans(); “icon” is part of the tab itself
    const own = Marks.SPAN_STYLES.includes(style) || style === "icon" ? null : style;
    Marks.decorate(node, own, (tag, cls) => this.h(tag, cls));
    if (style === "fill") {
      node.classList.add("btabs-mb-fill");
    }
    if (style === "fill" && this.bar.classList.contains("btabs-strongfill") && !node.classList.contains("selected")) {
      node.classList.add("btabs-on-fill");
    }
  }

  /** After layout: fade for long names, scroll arrows, group areas. */
  afterLayout() {
    if (!this.strip || !this.strip.isConnected) {
      return;
    }
    this.measureLibRoom();
    this.updateFlex();
    for (const name of this.bar.querySelectorAll(".tab-name")) {
      name.classList.toggle("overflowing", name.scrollWidth > name.clientWidth + 1);
    }
    this.updateArrows();
    this.updateAreas();
    this.watchAreas();
    this._areaWatch && this._areaWatch.observeAll();
    this.settleAreas();
    BetterTabs.TabBar.measureUnfold(this.pinZone, k => this.setting(k));
    BetterTabs.TabBar.measureUnfold(this.fixed, k => this.setting(k));
    this.prefetchPreviews();
  }

  /**
   * T8 “Flexible”: room for the library tab. The library tab and the strip
   * share the width of the bar; the strip needs the minimum widths of its
   * tabs (plus group tabs, gaps and margins as they are). Whatever is left
   * may go to the library tab, so its label grows as long as no document
   * tab has to scroll.
   */
  measureLibRoom() {
    const lib = this.fixed.querySelector(".tab.btabs-lib");
    if (!lib || this.bar.dataset.libWidth !== "flexible" || this.bar.classList.contains("btabs-lib-square")) {
      this.bar.style.removeProperty("--btabs-lib-room");
      return;
    }
    const cs = el => this.win.getComputedStyle(el);
    // Flexible tabs count with their smallest width, also while they scroll at a larger one (the same rule as updateFlex)
    const widths = BetterTabs.TabBar.tabWidths(k => this.setting(k));
    const flexMin = widths.flex ? widths.min : 0;
    let need = 0;
    let n = 0;
    for (const el of this.strip.children) {
      const st = cs(el);
      if (st.display === "none" || st.position === "absolute") {
        continue;
      }
      const shrink = el.classList.contains("tab") && (parseFloat(st.flexShrink) > 0 || flexMin);
      const min = flexMin || parseFloat(st.minWidth);
      need += (shrink && Number.isFinite(min) ? min : el.getBoundingClientRect().width)
        + (parseFloat(st.marginLeft) || 0) + (parseFloat(st.marginRight) || 0);
      n++;
    }
    const gap = parseFloat(cs(this.strip).columnGap) || 0;
    need += Math.max(0, n - 1) * gap;
    // Arrows only show while the strip scrolls; their place belongs to the room then
    let arrows = 0;
    if (this.inner.classList.contains("scrollable")) {
      arrows = this.startArrow.getBoundingClientRect().width + this.endArrow.getBoundingClientRect().width;
    }
    const total = lib.getBoundingClientRect().width + this.wrap.clientWidth + arrows;
    const room = Math.max(0, Math.floor(total - need - 2));
    const now = parseFloat(this.bar.style.getPropertyValue("--btabs-lib-room")) || -1;
    if (Math.abs(now - room) >= 1) {
      this.bar.style.setProperty("--btabs-lib-room", room + "px");
    }
  }

  /** H1: make the previews of the open PDF tabs ahead of time (once per tab). */
  prefetchPreviews() {
    if (!this.setting("hoverPreview")) {
      return;
    }
    this._prefetched = this._prefetched || new Set();
    const ids = this.API.tabsForBar(this.win).filter(t => t.itemID && !t.library && !this._prefetched.has(t.itemID)).map(t => t.itemID);
    if (ids.length) {
      ids.forEach(id => this._prefetched.add(id));
      this.SB.Previews.prefetch(ids);
    }
  }

  /**
   * Widths of the document tabs: the range of the settings, or the flexible
   * widths of Better Tabs for the size of the tab bar. scroll: the width of
   * flexible tabs once they no longer fit and the strip scrolls.
   */
  static tabWidths(s) {
    if (s("tabWidthMode") === "range") {
      const min = Math.min(s("tabMinWidth"), s("tabMaxWidth"));
      const max = Math.max(s("tabMinWidth"), s("tabMaxWidth"));
      return { min, max, scroll: min, flex: false };
    }
    // Largest width a little smaller since 2026-12-06 (before 200, 220, 260 px)
    const [min, max] = { small: [80, 165], normal: [90, 180], large: [110, 215] }[s("tabTextSize")] || [90, 180];
    return { min, max, scroll: Math.round(min * 1.5), flex: true };
  }

  /** Whether the elements of a strip need more room than it has when every tab is min px wide (extra: room of the arrows). */
  static needsScroll(strip, min, extra = 0) {
    const win = strip.ownerDocument.defaultView;
    let need = 0;
    let n = 0;
    for (const el of strip.children) {
      const st = win.getComputedStyle(el);
      if (st.display === "none" || st.position === "absolute") {
        continue;
      }
      const tab = el.classList.contains("tab") && !el.classList.contains("btabs-locked");
      need += (tab ? min : el.getBoundingClientRect().width) + (parseFloat(st.marginLeft) || 0) + (parseFloat(st.marginRight) || 0);
      n++;
    }
    const cs = win.getComputedStyle(strip);
    need += Math.max(0, n - 1) * (parseFloat(cs.columnGap) || 0) + (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
    return need > strip.clientWidth + extra + 0.5;
  }

  /**
   * Classes of the bar for unfolding on hover: library tab (lib-…), pinned
   * tabs (pin-…) and pinned groups (pg-…), each “expand” and, for pushing
   * the other tabs aside, “push”. Shared with the preview in the settings.
   */
  static unfoldClasses(s, toggle) {
    for (const [prefix, key] of [["lib", "libUnfold"], ["pin", "pinUnfold"], ["pg", "pinGroupUnfold"]]) {
      const mode = s(key);
      toggle("btabs-" + prefix + "-expand", mode === "push" || mode === "overlay");
      toggle("btabs-" + prefix + "-push", mode === "push");
    }
  }

  /** Selectors of unfolding pinned tabs and groups; mode "push" or "overlay", extra: more classes of the bar. */
  static get UNFOLD_SELECTORS() {
    const sel = (kind, mode, extra = "") => {
      const c = kind === "tab" ? "pin" : "pg";
      const m = mode === "push" ? ".btabs-" + c + "-push" : mode === "overlay" ? ":not(.btabs-" + c + "-push)" : "";
      return ".btabs-" + c + "-expand" + m + extra + (kind === "tab" ? " .btabs-pins > .tab.btabs-pin" : " .btabs-pins > .btabs-pin-square");
    };
    return {
      sel,
      tab: sel("tab"),
      group: sel("group"),
      tabPush: sel("tab", "push"),
      groupPush: sel("group", "push"),
      groupOverlay: sel("group", "overlay"),
      all: (suffix, mode, extra = "") => ["tab", "group"].map(k => sel(k, mode, extra) + suffix).join(", "),
    };
  }

  /**
   * Width to which a pinned tab or group unfolds on hover (--btabs-unfold):
   * the natural width of its label, a pinned tab within the widths of the
   * tabs. Shared with the preview in the settings.
   */
  static measureUnfold(zone, s) {
    if (!zone) {
      return;
    }
    for (const el of zone.children) {
      BetterTabs.TabBar.measureOne(el, s);
    }
  }

  /** Measure one pinned element or the square library tab (not while it is not drawn, e.g. on a hidden page). */
  static measureOne(el, s) {
    const lib = el.classList.contains("btabs-lib");
    const key = lib ? "libUnfold" : el.classList.contains("tab") ? "pinUnfold" : "pinGroupUnfold";
    if (s(key) === "off" || !el.offsetWidth) {
      return;
    }
    const win = el.ownerDocument.defaultView;
    const { min, max } = BetterTabs.TabBar.tabWidths(s);
    // The library tab shows its whole path, as far as the window reaches
    const room = () => Math.max(el.offsetWidth, win.innerWidth - el.getBoundingClientRect().left - 8);
    if (lib && s("libMode") !== "square") {
      // A library tab with its label: it unfolds only while the label is cut off, always to its whole label (path or
      // name), whatever its width setting. The width of the whole label does not depend on how far it is unfolded, so
      // it is measured also under the pointer (at mouseenter, before it unfolds: the label may have changed since the
      // last layout). Under the pointer a label that is no longer cut off does not stop the unfolding.
      const name = el.querySelector(":scope > .tab-name");
      if (!name) {
        return;
      }
      const hovered = el.matches(":hover");
      const cut = name.scrollWidth > name.clientWidth + 1;
      if (!hovered || cut) {
        el.classList.toggle("btabs-nounfold", !cut);
      }
      const natural = Math.ceil(el.offsetWidth - name.clientWidth + name.scrollWidth + 1);
      el.style.setProperty("--btabs-unfold", Math.min(Math.max(natural, el.offsetWidth), room()) + "px");
      return;
    }
    const pop = el.querySelector(":scope > .btabs-pinpop, :scope > .btabs-libpop");
    if (!pop) {
      return;
    }
    pop.style.insetInlineEnd = "auto";
    pop.style.width = "max-content";
    // The label fills the padding box: add the borders of the element
    // Layout width (not the drawn one: the label may be scaled during its transition)
    const natural = Math.ceil(parseFloat(win.getComputedStyle(pop).width) + 0.5) + (el.offsetWidth - el.clientWidth);
    pop.style.removeProperty("inset-inline-end");
    pop.style.removeProperty("width");
    const w = lib ? Math.min(Math.max(natural, el.offsetWidth), room())
      : el.classList.contains("tab") ? Math.max(min, Math.min(max, natural)) : Math.min(Math.max(natural, el.offsetWidth), 320);
    el.style.setProperty("--btabs-unfold", w + "px");
  }

  /**
   * Styles of member tabs across the whole group (continuous line, continuous
   * border, fill, area): one element per group in the strip, so that it
   * scrolls with the tabs.
   */
  updateAreas() {
    const memberStyle = this.setting("memberStyle");
    const Marks = this.SB.Marks;
    const seen = new Set();
    if (this.setting("groupsEnabled") && this.needsAreas()) {
      const stripRect = this.strip.getBoundingClientRect();
      const sl = this.strip.scrollLeft;
      const rel = r => ({ left: r.left - stripRect.left + sl, right: r.right - stripRect.left + sl, top: r.top - stripRect.top, bottom: r.bottom - stripRect.top });
      const guests = this.guests || new Map();
      for (const [id, head] of this.heads) {
        const g = this.G.get(id);
        if (!head.isConnected || head.hidden || !g) {
          continue;
        }
        // A collapsed group: across its group tab and the tab beside it, if one is shown
        const guest = g.collapsed ? guests.get(id) : null;
        const style = g.collapsed ? guest && !guest.hidden && this.guestLook(false).span : Marks.SPAN_STYLES.includes(memberStyle) && memberStyle;
        head.classList.toggle("btabs-has-guest", !!(guest && !guest.hidden));
        if (!style) {
          continue;
        }
        const members = g.collapsed ? [guest] : this.memberNodes(id).filter(n => !n.hidden);
        if (!members.length) {
          continue;
        }
        const box = Marks.spanBox(style, rel(head.getBoundingClientRect()), members.map(n => rel(n.getBoundingClientRect())));
        this.placeArea(id, style, box, head);
        seen.add(id);
      }
    }
    for (const [id, area] of this.areas) {
      if (!seen.has(id)) {
        area.remove();
        this.areas.delete(id);
      }
    }
  }

  /** Whether something is drawn across tabs: the style of the tabs of groups, or of a tab shown alone. */
  needsAreas() {
    const spans = this.SB.Marks.SPAN_STYLES;
    return spans.includes(this.setting("memberStyle")) || !!this.guestLook(false).span;
  }

  /** An element across tabs (ID: a group, or “guest:” and a group), first in the strip, below the tabs. */
  placeArea(id, style, box, ref) {
    let area = this.areas.get(id);
    if (!area) {
      area = this.h("div", "btabs-area btabs-span");
      this.areas.set(id, area);
    }
    this.SB.Marks.placeSpan(area, style, box, ref);
    if (area.parentNode !== this.strip) {
      this.strip.insertBefore(area, this.strip.firstChild);
    }
  }

  /**
   * The group areas follow the tabs until the layout has settled: a new
   * group, a renamed group tab or tabs that change their width move the tabs
   * for a while (transitions of width and margins, fonts, labels that are
   * shortened). Measured every frame until two frames give the same places,
   * at most for a second; started after each drawing, on transitions and
   * when the size of the strip or of a tab changes.
   */
  settleAreas() {
    if (!this.strip || !this.needsAreas()) {
      return;
    }
    this._settleUntil = Date.now() + 1000;
    if (this._settleLoop) {
      return;
    }
    let last = "";
    let calm = 0;
    const step = () => {
      this._settleLoop = null;
      if (!this.strip || !this.strip.isConnected) {
        return;
      }
      this.updateAreas();
      const sig = [...this.areas.values()].map(a => a.style.left + a.style.width + a.style.top).join("|");
      calm = sig === last ? calm + 1 : 0;
      last = sig;
      if ((calm < 3 || this.animating.size) && Date.now() < this._settleUntil) {
        this._settleLoop = this.win.requestAnimationFrame(step);
      }
    };
    this._settleLoop = this.win.requestAnimationFrame(step);
  }

  /** Watch the strip for changes of size and for transitions; both move the tabs under the group areas. */
  watchAreas() {
    if (this._areaWatch || !this.strip) {
      return;
    }
    const RO = this.win.ResizeObserver;
    // A tab or the strip that changes its size can make the tabs overflow (or fit again): the arrows follow at once
    const ro = RO ? new RO(() => {
      this.updateFlex();
      this.updateArrows();
      this.settleAreas();
    }) : null;
    const observed = new WeakSet();
    const observeAll = () => {
      if (!ro || !this.strip) {
        return;
      }
      ro.observe(this.strip);
      for (const el of this.strip.children) {
        if (!observed.has(el) && !el.classList.contains("btabs-span")) {
          observed.add(el);
          ro.observe(el);
        }
      }
    };
    const onTransition = (e) => {
      if (e.target && e.target.parentNode === this.strip) {
        e.type === "transitionend" && this.updateArrows();
        this.settleAreas();
      }
    };
    this.strip.addEventListener("transitionrun", onTransition);
    this.strip.addEventListener("transitionend", onTransition);
    this._areaWatch = { ro, observeAll, onTransition, strip: this.strip };
    observeAll();
  }

  unwatchAreas() {
    const w = this._areaWatch;
    if (!w) {
      return;
    }
    this._areaWatch = null;
    w.ro && w.ro.disconnect();
    w.strip.removeEventListener("transitionrun", w.onTransition);
    w.strip.removeEventListener("transitionend", w.onTransition);
    if (this._settleLoop) {
      this.win.cancelAnimationFrame(this._settleLoop);
      this._settleLoop = null;
    }
  }

  /**
   * Flexible width of the tabs: they share the strip down to their smallest
   * width; below it the strip scrolls and the tabs get a larger width. The
   * rule does not depend on the current state (the tabs count with their
   * smallest width, the arrows belong to the room), so it cannot flutter.
   * Runs after each layout and whenever the strip changes its size
   * (library tab or search field unfolding, groups expanding, window).
   */
  updateFlex() {
    if (this.lockWidth || !this.strip || !this.bar) {
      return;
    }
    const w = BetterTabs.TabBar.tabWidths(k => this.setting(k));
    let scroll = false;
    if (w.flex) {
      const arrows = this.inner.classList.contains("scrollable")
        ? this.startArrow.getBoundingClientRect().width + this.endArrow.getBoundingClientRect().width : 0;
      scroll = BetterTabs.TabBar.needsScroll(this.strip, w.min, arrows);
    }
    if (this.bar.classList.contains("btabs-flex-scroll") !== scroll) {
      this.bar.classList.toggle("btabs-flex-scroll", scroll);
    }
  }

  updateArrows() {
    if (this.lockWidth || !this.strip) {
      return;
    }
    const s = this.strip;
    const scrollable = s.scrollWidth > s.clientWidth + 1;
    this.inner.classList.toggle("scrollable", scrollable);
    if (scrollable) {
      this.startArrow.classList.toggle("active", Math.abs(s.scrollLeft) > 0);
      this.endArrow.classList.toggle("active", s.scrollWidth - s.clientWidth - Math.abs(s.scrollLeft) > 1);
    }
  }

  // -------------------------------------------------------------------
  // Marking several tabs (Ctrl/Cmd+click, Shift+click)
  // -------------------------------------------------------------------

  toggleMark(id) {
    if (this.marked.has(id)) {
      this.marked.delete(id);
    }
    else {
      this.marked.add(id);
    }
    this.render();
  }

  clearMarks() {
    if (this.marked.size) {
      this.marked.clear();
      this.render();
    }
  }

  /** Marked tabs in Zotero's order. */
  markedIDs() {
    return this.API.tabsForBar(this.win).filter(t => this.marked.has(t.id)).map(t => t.id);
  }

  markedKeys() {
    return this.markedIDs().map(id => this.tabKeys.get(id)).filter(Boolean);
  }

  /** Keys an action applies to: the marked tabs if the tab is one of them, else the tab. */
  keysFor(tabID) {
    if (this.marked.has(tabID) && this.marked.size > 1) {
      return this.markedKeys();
    }
    const key = this.tabKeys.get(tabID);
    return key ? [key] : [];
  }

  /** New group with the marked tabs, or with the selected tab; returns the group. */
  groupMarked() {
    let keys = this.markedKeys();
    if (!keys.length) {
      const sel = this.API.tabsForBar(this.win).find(t => t.selected && !t.library);
      keys = sel ? [this.G.keyOf(sel.itemID)] : [];
    }
    const g = this.G.create(keys);
    this.marked.clear();
    return g;
  }

  // -------------------------------------------------------------------
  // Groups in the tab bar
  // -------------------------------------------------------------------

  animationsOn() {
    return this.SB.motionAllowed(this.win);
  }

  /** Visible tab elements of a group in the strip. */
  memberNodes(groupID) {
    const out = [];
    for (const [id, node] of this.nodes) {
      const g = this.groupOfTab.get(id);
      if (g && g.id === groupID && !node.hidden && node.isConnected) {
        out.push(node);
      }
    }
    return out;
  }

  toggleGroup(groupID) {
    const g = this.G.get(groupID);
    if (!g || this.animating.has(groupID)) {
      return;
    }
    if (g.collapsed) {
      this.expandGroup(groupID);
    }
    else {
      this.collapseGroup(groupID);
    }
  }

  /** The selected tab must stay visible: select a neighbor outside the groups first. */
  selectOutside(groupIDs) {
    const tabs = this.API.tabsForBar(this.win);
    const inGroup = (t) => {
      const g = !t.library && this.G.groupOfKey(this.G.keyOf(t.itemID));
      return !!g && groupIDs.includes(g.id);
    };
    // A tab in another collapsed group would open that group (G4): prefer visible tabs, then the library tab
    const hidden = (t) => {
      const g = !t.library && this.G.groupOfKey(this.G.keyOf(t.itemID));
      return !!g && g.collapsed && !this.G.isPinnedGroup(g.id);
    };
    const sel = tabs.find(t => t.selected);
    if (sel && inGroup(sel)) {
      const idx = tabs.indexOf(sel);
      const ok = t => !inGroup(t) && !hidden(t);
      const next = tabs.slice(idx).find(ok) || tabs.slice(0, idx).reverse().find(ok)
        || tabs.find(t => t.library) || tabs.slice(idx).find(t => !inGroup(t)) || tabs.slice(0, idx).reverse().find(t => !inGroup(t));
      if (next) {
        this.API.select(this.win, next.id);
      }
    }
  }

  /**
   * The tabs of a group open like a drawer, linearly from right to left: the
   * rightmost letter of the rightmost tab appears first, the leftmost letter
   * of the leftmost tab last; the tabs after the group move along. Collapsing pushes the drawer back in. Each
   * tab grows from 0 to its width in its share of the time, its content
   * stays anchored to its right edge. Shared with the preview in the
   * settings. Returns a promise for the end of the animation.
   */
  static fold(nodes, collapse, duration) {
    if (!nodes.length) {
      return Promise.resolve();
    }
    const GAP = 4;
    // One even movement over the whole group: the duration is that of the setting
    const total = Math.max(50, duration);
    const widths = nodes.map(n => n.getBoundingClientRect().width);
    const sum = widths.reduce((a, w) => a + w + GAP, 0);
    const names = nodes.map(n => n.querySelector(":scope > .tab-name"));
    const nameWidths = names.map(n => (n ? n.getBoundingClientRect().width : 0));
    let pos = 0;
    const anims = nodes.map((n, i) => {
      const w = widths[i];
      const start = Math.max(0, 1 - (pos + w + GAP) / sum);
      const end = Math.min(1, Math.max(start + .001, 1 - pos / sum));
      pos += w + GAP;
      const closed = { minWidth: "0px", maxWidth: "0px", flexBasis: "0px", marginInlineEnd: -GAP + "px" };
      const open = { minWidth: w + "px", maxWidth: w + "px", flexBasis: w + "px", marginInlineEnd: "0px" };
      if (names[i]) {
        names[i].style.flex = "none";
        names[i].style.width = nameWidths[i] + "px";
      }
      n.classList.add("btabs-anim");
      const frames = [Object.assign({ offset: 0 }, closed), Object.assign({ offset: start }, closed),
        Object.assign({ offset: end }, open), Object.assign({ offset: 1 }, open)]
        .filter((f, k, all) => k === 0 || k === all.length - 1 || f.offset !== all[k - 1].offset);
      return n.animate(frames, {
        duration: total,
        easing: "linear",
        direction: collapse ? "reverse" : "normal",
        fill: collapse ? "forwards" : "backwards",
      });
    });
    return Promise.all(anims.map(a => a.finished.catch(() => {}))).then(() => {
      for (const a of anims) {
        try {
          collapse && a.cancel();
        }
        catch (e) {}
      }
      nodes.forEach((n, i) => {
        n.classList.remove("btabs-anim");
        if (names[i]) {
          names[i].style.removeProperty("flex");
          names[i].style.removeProperty("width");
        }
      });
    });
  }


  /** Keep the group areas in step while tabs move. */
  followAreas() {
    if (!this.SB.Marks.SPAN_STYLES.includes(this.setting("memberStyle")) || this._areaLoop) {
      return;
    }
    const step = () => {
      this.updateAreas();
      this._areaLoop = this.animating.size ? this.win.requestAnimationFrame(step) : null;
    };
    this._areaLoop = this.win.requestAnimationFrame(step);
  }

  collapseGroup(groupID) {
    // With “Show a tab of a collapsed group beside it”, the selected tab stays (beside the group tab)
    if (!this.setting("guestTab")) {
      this.selectOutside([groupID]);
    }
    // The selected tab that stays beside the group tab does not fold: only the other tabs move in
    // (before, it folded in and appeared again at the end)
    const stays = this.setting("guestTab") && !this.G.isPinnedGroup(groupID);
    const nodes = this.animationsOn() ? this.memberNodes(groupID).filter(n => !(stays && n.classList.contains("selected"))) : [];
    if (!nodes.length) {
      this.G.setCollapsed(groupID, true);
      return;
    }
    this.animating.add(groupID);
    // The tabs fold into the group tab one after another, the last one first
    const duration = this.setting("animationDuration");
    const done = BetterTabs.TabBar.fold(nodes, true, duration);
    this.followAreas();
    done.then(() => {
      this.animating.delete(groupID);
      this.G.setCollapsed(groupID, true);
    });
  }

  expandGroup(groupID) {
    const g = this.G.get(groupID);
    if (!g || !g.collapsed) {
      return;
    }
    // The tab shown beside the collapsed group tab is already there: it does not unfold again
    const guest = this.guests && this.guests.get(groupID);
    const guestID = guest && !guest.hidden ? guest.dataset.id : null;
    this.G.setCollapsed(groupID, false);
    if (!this.animationsOn()) {
      return;
    }
    const nodes = this.memberNodes(groupID).filter(n => !guestID || n.dataset.id !== guestID);
    if (!nodes.length) {
      return;
    }
    this.animating.add(groupID);
    // The tabs unfold from the group tab one after another, like the library tab on hover
    const duration = this.setting("animationDuration");
    const done = BetterTabs.TabBar.fold(nodes, false, duration);
    this.followAreas();
    done.then(() => {
      this.animating.delete(groupID);
      this.updateAreas();
    });
  }

  /** Close all open tabs of a group; “Undo” reopens them with Zotero's “Reopen Closed Tabs”. */
  closeGroup(groupID) {
    const g = this.G.get(groupID);
    if (!g) {
      return;
    }
    const ids = this.API.tabsForBar(this.win)
      .filter(t => !t.library && g.members.includes(this.G.keyOf(t.itemID)))
      .map(t => t.id);
    this.G.snapshot("undoCloseGroup", { reopen: true });
    // “Recently closed” lists the group as one entry
    this.SB.Closed.expectGroup(g);
    if (this.setting("savedGroupsEnabled") && this.setting("saveOnClose")) {
      this.G.saveGroup(groupID, { undo: false });
    }
    this.API.close(this.win, ids);
  }

  /** G5: new collection with the items of the open tabs of a group. */
  async saveGroupAsCollection(groupID) {
    const g = this.G.get(groupID);
    if (!g) {
      return;
    }
    const itemIDs = this.API.tabsForBar(this.win)
      .filter(t => !t.library && g.members.includes(this.G.keyOf(t.itemID)))
      .map(t => t.itemID);
    try {
      const n = await this.API.saveAsCollection(g.name, itemIDs);
      this.SB.notify(this.SB.S("collectionSaved", { name: g.name, n }));
    }
    catch (e) {
      this.SB.logError(e);
      this.SB.notify(this.SB.S("collectionError", { msg: e.message }));
    }
  }

  /**
   * Keep Zotero's order: library tab, pinned tabs and the members of pinned
   * groups in the order of pinning, then the other tabs with the members of
   * each group together. One move per pass; Zotero's update starts the next.
   */
  scheduleNormalize() {
    if (this._normTimer) {
      return;
    }
    // Computed when it runs: a drop changes order and membership one after the other
    this._normTimer = this.SB.setTimeout(() => {
      this._normTimer = null;
      if (!this.strip || this.drag) {
        return;
      }
      const move = this.normalizeStep();
      if (!move) {
        this.normalizing = 0;
        return;
      }
      if (++this.normalizing > 80) {
        this.SB.log("normalize: stopped after 80 moves");
        return;
      }
      try {
        this.API.move(this.win, move.id, move.index);
      }
      catch (e) {
        this.SB.logError(e);
      }
    }, 0);
  }

  /** The order Zotero's tabs should have. */
  desiredOrder(tabs) {
    const groupsOn = this.setting("groupsEnabled");
    const pinsOn = this.setting("pinEnabled");
    const groupOfT = t => (groupsOn && !t.library ? this.G.groupOfKey(this.G.keyOf(t.itemID)) : null);
    const lib = tabs.filter(t => t.library).map(t => t.id);
    const pinned = [];
    if (pinsOn) {
      for (const p of this.G.data.pins) {
        if (p.kind === "tab") {
          const t = tabs.find(x => !x.library && !groupOfT(x) && this.G.keyOf(x.itemID) === p.key);
          t && pinned.push(t.id);
        }
        else if (groupsOn) {
          for (const t of tabs) {
            const g = groupOfT(t);
            if (g && g.id === p.id) {
              pinned.push(t.id);
            }
          }
        }
      }
    }
    const rest = [];
    const done = new Set();
    for (const t of tabs) {
      if (t.library || pinned.includes(t.id) || done.has(t.id)) {
        continue;
      }
      const g = groupOfT(t);
      if (!g) {
        rest.push(t.id);
        continue;
      }
      for (const x of tabs) {
        const gx = groupOfT(x);
        if (gx && gx.id === g.id && !pinned.includes(x.id)) {
          rest.push(x.id);
          done.add(x.id);
        }
      }
    }
    return [...lib, ...pinned, ...rest];
  }

  /** The first tab that is not where it belongs, and where it belongs. */
  normalizeStep() {
    const tabs = this.API.tabsForBar(this.win);
    const now = tabs.map(t => t.id);
    const want = this.desiredOrder(tabs);
    for (let i = 1; i < want.length; i++) {
      if (now[i] !== want[i]) {
        return { id: want[i], index: i };
      }
    }
    return null;
  }

  // -------------------------------------------------------------------
  // Actions for shortcuts (K1)
  // -------------------------------------------------------------------
  // --- Actions for all tabs (menu of the button with the open tabs) ---

  /** Collapse or expand all groups (not the pinned ones); the selected tab leaves collapsing groups. */
  setAllCollapsed(collapsed) {
    const G = this.G;
    const groups = G.data.groups.filter(g => !G.isPinnedGroup(g.id) && !!g.collapsed !== collapsed);
    if (!groups.length) {
      return;
    }
    if (collapsed) {
      this.selectOutside(groups.map(g => g.id));
    }
    for (const g of groups) {
      G.setCollapsed(g.id, collapsed);
    }
  }

  /**
   * Group the tabs that are in no group and not pinned (one undo step):
   * by collection, subcollection (as “Group Automatically”), item type, or
   * tag: each tab goes to the tag that the most of these tabs share; a tab
   * without a shared tag stays alone. A group of the same name takes its
   * tabs.
   */
  groupAllBy(mode) {
    const G = this.G;
    if (!this.setting("groupsEnabled")) {
      return;
    }
    const free = this.API.tabsForBar(this.win).filter((t) => {
      const k = !t.library && t.itemID && G.keyOf(t.itemID);
      return k && !G.groupOfKey(k) && !G.isPinnedKey(k);
    });
    const topOf = (t) => {
      const att = Zotero.Items.get(t.itemID);
      return att && (att.parentItem || att);
    };
    const byName = new Map();
    const add = (name, key) => {
      if (!name || !key) {
        return;
      }
      byName.has(name) || byName.set(name, []);
      byName.get(name).includes(key) || byName.get(name).push(key);
    };
    if (mode === "tags") {
      const tagsOf = new Map();
      const count = new Map();
      for (const t of free) {
        const top = topOf(t);
        const tags = top ? [...new Set(top.getTags().map(x => x.tag))] : [];
        tagsOf.set(t, tags);
        tags.forEach(tag => count.set(tag, (count.get(tag) || 0) + 1));
      }
      const collator = new Intl.Collator(Zotero.locale || undefined, { sensitivity: "base" });
      for (const t of free) {
        const best = tagsOf.get(t).filter(tag => count.get(tag) > 1)
          .sort((a, b) => count.get(b) - count.get(a) || collator.compare(a, b))[0];
        add(best, G.keyOf(t.itemID));
      }
    }
    else if (mode === "itemType") {
      for (const t of free) {
        const top = topOf(t);
        let name = null;
        try {
          name = top && Zotero.ItemTypes.getLocalizedString(top.itemTypeID);
        }
        catch (e) {}
        add(name, G.keyOf(t.itemID));
      }
    }
    else {
      for (const t of free) {
        const target = this.SB.AutoGroup.targetOf(this.win, t.itemID, mode);
        add(target && target.name, G.keyOf(t.itemID));
      }
    }
    // A tag shared by others may leave a tab alone in its group: no group of one for tags
    const list = [...byName].map(([name, keys]) => ({ name, keys })).filter(a => mode !== "tags" || a.keys.length > 1);
    const n = G.groupBy(list);
    this.SB.log("group by " + mode + ": " + n + " group(s)");
  }

  /** Close all tabs except the pinned ones; Undo brings them back with their groups. */
  closeAllTabs() {
    const G = this.G;
    const ids = this.API.tabsForBar(this.win).filter((t) => {
      const k = t.itemID && G.keyOf(t.itemID);
      return !t.library && !(k && G.isPinnedKey(k)) && !(k && (G.groupOfKey(k) && G.isPinnedGroup(G.groupOfKey(k).id)));
    }).map(t => t.id);
    if (!ids.length) {
      return;
    }
    G.snapshot("undoCloseAll", { reopen: true });
    this.API.close(this.win, ids);
  }

  runAction(action) {
    const G = this.G;
    const tabs = this.API.tabsForBar(this.win);
    const sel = tabs.find(t => t.selected);
    const selGroup = sel && !sel.library ? G.groupOfKey(G.keyOf(sel.itemID)) : null;
    const groupsInOrder = () => {
      const out = [];
      for (const t of tabs) {
        const g = !t.library && G.groupOfKey(G.keyOf(t.itemID));
        if (g && !out.includes(g)) {
          out.push(g);
        }
      }
      return out;
    };
    switch (action) {
      case "searchTabs":
        // With the search field in the tab bar, the shortcut puts the cursor there
        if (!this.overview.focusInline()) {
          this.overview.open();
        }
        break;
      case "toggleGroup":
        if (selGroup) {
          this.toggleGroup(selGroup.id);
        }
        break;
      case "newGroup": {
        if (!this.setting("groupsEnabled")) {
          break;
        }
        const g = this.groupMarked();
        g && this.win.setTimeout(() => this.SB.GroupPanel.open(this, g.id), 50);
        break;
      }
      case "removeFromGroup": {
        const keys = this.marked.size ? this.markedKeys() : (sel ? this.keysFor(sel.id) : []);
        G.remove(keys);
        this.marked.clear();
        break;
      }
      case "pinTab": {
        const keys = this.marked.size ? this.markedKeys() : (sel ? this.keysFor(sel.id) : []);
        if (keys.length && this.setting("pinEnabled")) {
          G.setPinnedTabs(keys, !keys.every(k => G.isPinnedKey(k)));
        }
        this.marked.clear();
        break;
      }
      case "nextGroup":
      case "previousGroup": {
        const list = groupsInOrder();
        if (!list.length) {
          break;
        }
        let i = selGroup ? list.indexOf(selGroup) : -1;
        if (i < 0) {
          // From an ungrouped tab: the next group to the right or left of it
          const idx = tabs.indexOf(sel);
          const after = tabs.slice(idx + 1).map(t => !t.library && G.groupOfKey(G.keyOf(t.itemID))).find(Boolean);
          const before = tabs.slice(0, idx).reverse().map(t => !t.library && G.groupOfKey(G.keyOf(t.itemID))).find(Boolean);
          const target = action === "nextGroup" ? (after || list[0]) : (before || list[list.length - 1]);
          i = list.indexOf(target) + (action === "nextGroup" ? -1 : 1);
        }
        const next = list[(i + (action === "nextGroup" ? 1 : -1) + list.length) % list.length];
        const first = tabs.find(t => !t.library && next.members.includes(G.keyOf(t.itemID)));
        if (first) {
          this.API.select(this.win, first.id);
        }
        break;
      }
      case "toggleAllGroups": {
        // Collapse all if any group is open, else expand all
        const groups = G.data.groups.filter(g => !G.isPinnedGroup(g.id));
        this.setAllCollapsed(groups.some(g => !g.collapsed));
        break;
      }
      case "collapseAllGroups":
      case "expandAllGroups":
        this.setAllCollapsed(action === "collapseAllGroups");
        break;
      case "ungroupAll":
        G.ungroupAll();
        break;
      case "unloadInactive":
        this.API.unloadInactive(this.win);
        break;
      case "allToMain":
        this.SB.Windows.allToMain().catch(e => this.SB.logError(e));
        break;
      case "closeAllTabs":
        this.closeAllTabs();
        break;
      case "reopenClosed":
        this.SB.Closed.reopen(this.win).catch(e => this.SB.logError(e));
        break;
      case "saveWorkspace":
        this.SB.Workspaces.saveAs(this.win);
        break;
      case "undo":
        G.undo(this.win);
        break;
    }
  }

  /**
   * Grip at the right edge of the library tab (T8): dragging sets a fixed
   * width. Below the smallest width the tab snaps to a square; a square
   * dragged wider snaps back to a tab with a fixed width.
   */
  libGrip(tab) {
    const grip = this.h("div", "btabs-lib-grip");
    grip.title = this.SB.S("libGripTip");
    grip.addEventListener("click", e => e.stopPropagation());
    grip.addEventListener("mousedown", (e) => {
      if (e.button !== 0) {
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      this.hideTip();
      const rtl = this.win.getComputedStyle(tab).direction === "rtl";
      const rule = this.SB.SCHEMA.libWidth;
      const wasSquare = this.setting("libMode") === "square";
      // The square's side is the height of the tabs (every text size)
      const side = Math.round(tab.getBoundingClientRect().height) || 28;
      // Smallest width of a tab while dragging: icon and a few letters
      const minTab = Math.max(rule.min, side + 24);
      const SNAP = 20;
      const startW = wasSquare ? side : tab.getBoundingClientRect().width;
      const modes = ["btabs-lib-square", "btabs-lib-expand", "btabs-lib-push"];
      const before = modes.filter(c => this.bar.classList.contains(c));
      let square = wasSquare;
      let w = Math.round(Math.max(minTab, startW));
      const show = () => {
        this.bar.classList.remove(...modes);
        square && this.bar.classList.add("btabs-lib-square");
        tab.style.setProperty("width", (square ? side : w) + "px", "important");
        tab.style.setProperty("min-width", "0", "important");
        tab.style.setProperty("max-width", "none", "important");
        this.updateArrows();
      };
      const clear = () => {
        tab.style.removeProperty("width");
        tab.style.removeProperty("min-width");
        tab.style.removeProperty("max-width");
      };
      this.bar.classList.add("btabs-resizing");
      this.SB.dragEdge(e, this.bar, {
        onMove: (dx) => {
          const raw = startW + dx * (rtl ? -1 : 1);
          if (square && raw > side + SNAP) {
            square = false;
          }
          else if (!square && raw < minTab - SNAP) {
            square = true;
          }
          w = Math.round(Math.max(minTab, Math.min(rule.max, raw)));
          show();
        },
        onEnd: (moved) => {
          this.bar.classList.remove("btabs-resizing");
          let change = null;
          if (square !== wasSquare) {
            change = square ? { libMode: "square" } : { libMode: "tab", libWidthMode: "fixed", libWidth: w };
          }
          else if (!square && moved && Math.abs(w - startW) >= 1) {
            change = { libWidthMode: "fixed", libWidth: w };
          }
          if (!change) {
            clear();
            this.bar.classList.remove(...modes);
            this.bar.classList.add(...before);
            return;
          }
          // The settings draw the tab anew; the drawing during the drag goes afterwards
          this.SB.Store.setSettings(change).catch(err => this.SB.logError(err)).then(clear);
        },
      });
    });
    return grip;
  }

  iconType(t) {
    return (this.setting("tabIcon") === "itemType" && t.parentType) || t.icon;
  }

  /** Better Tabs' tooltip after the delay of the settings (0: at once). */
  scheduleTip(anchor, t, settings, placement = "below") {
    this.hideTip();
    // With “Show the preview together with the tooltip”, both are drawn at once (the preview does not schedule itself)
    const combined = this.hover.combinedFor(t.itemID);
    anchor.btabsTipPreview = combined;
    const delay = this.SB.delay("tooltip");
    if (!delay && !combined) {
      this.showTip(anchor, t, settings, placement);
      return;
    }
    this.tipTimer = this.win.setTimeout(() => {
      this.tipTimer = null;
      if (!anchor.isConnected || (delay && !anchor.matches(":hover"))) {
        return;
      }
      if (combined) {
        this.showTipWithPreview(anchor, t, settings, placement);
      }
      else {
        this.showTip(anchor, t, settings, placement);
      }
    }, delay);
  }

  /**
   * Tooltip and preview in one go (default). A picture that is ready within
   * a moment (in memory) comes with the tooltip. Otherwise the tooltip comes
   * at once with an empty frame in the size of the picture, and the picture
   * fades in when it is ready (the first rendering of a page can take a
   * second); without a picture the frame goes again.
   */
  async showTipWithPreview(anchor, t, settings, placement) {
    const token = this.tipToken = {};
    const late = Symbol("late");
    const job = this.SB.Previews.get(t.itemID);
    const pic = await Promise.race([job, new Promise(r => this.win.setTimeout(() => r(late), 80))]);
    if (this.tipToken !== token || !anchor.isConnected) {
      return;
    }
    if (pic !== late) {
      let fig = null;
      if (pic) {
        fig = this.hover.figure(pic);
        // A preview that can be scrolled (H3) has no picture of its own yet: its pages come after it is shown
        const img = fig.fig.querySelector("img");
        img && await Promise.race([img.decode().catch(() => {}), new Promise(r => this.win.setTimeout(r, 150))]);
        if (this.tipToken !== token || !anchor.isConnected) {
          return;
        }
      }
      this.showTip(anchor, t, settings, placement, fig);
      return;
    }
    const frame = this.hover.placeholder(t.itemID);
    this.showTip(anchor, t, settings, placement, frame);
    const tip = this.tip;
    const final = await job;
    if (this.tipToken !== token || !tip || !tip.isConnected || tip !== this.tip) {
      return;
    }
    if (!final) {
      frame.fig.remove();
      tip.classList.remove("btabs-tip-hp");
      if (!tip.childNodes.length) {
        this.hideTip();
        return;
      }
    }
    else {
      const fig = this.hover.figure(final);
      fig.fig.classList.add("btabs-hp-in");
      frame.fig.replaceWith(fig.fig);
      tip.style.setProperty("--btabs-hp-w", fig.w + "px");
      tip.btabsSync && tip.btabsSync();
    }
    this.placeTip(tip, anchor, placement);
  }

  showTip(tab, t, settings, placement = "below", fig = null) {
    // Only the old tooltip goes; a preview that is on its way stays
    this.tip?.remove();
    this.tip = null;
    if (this.drag || this.editing || this.overview.isOpen) {
      return;
    }
    const [one, two] = this.tipLines(t, settings || this.labelSettings());
    const tip = this.h("div", "btabs-tip");
    if (one) {
      const l = this.h("span", "btabs-tip-line1");
      l.textContent = one;
      tip.append(l);
    }
    if (two) {
      const l = this.h("span", "btabs-tip-line2");
      l.textContent = two;
      tip.append(l);
    }
    if (!tip.childNodes.length && !fig) {
      return;
    }
    if (fig) {
      tip.classList.add("btabs-tip-hp");
      tip.style.setProperty("--btabs-hp-w", fig.w + "px");
      tip.append(fig.fig);
    }
    tip.style.left = "0px";
    tip.style.top = "0px";
    this.bar.append(tip);
    tip.btabsAnchor = tab;
    this.tip = tip;
    this.watchLiveTip(tip);
    this.placeTip(tip, tab, placement);
  }

  /**
   * H3: a tooltip with a preview that can be scrolled takes the pointer. It
   * stays while the pointer moves from the tab onto it and goes when the
   * pointer leaves it; meanwhile the vertical list it belongs to stays too.
   */
  watchLiveTip(tip) {
    const sync = () => tip.classList.toggle("btabs-tip-live", !!tip.querySelector(".btabs-hps"));
    sync();
    tip.btabsSync = sync;
    tip.addEventListener("mouseenter", () => {
      this.cancelLeaveTip();
      this.popout.cancelClose();
    });
    const gone = () => {
      if (this.tip !== tip) {
        return;
      }
      this.hideTip();
      if (this.popout.el && !this.popout.el.matches(":hover")) {
        this.popout.leave();
      }
    };
    tip.addEventListener("mouseleave", () => {
      // Shrinking (“Enlarge when scrolling”) may leave the pointer outside: the next movement decides
      if (Date.now() < (tip.btabsShrinkUntil || 0)) {
        this.onNextMove(() => !tip.matches(":hover") && gone());
        return;
      }
      gone();
    });
  }

  /** Calls fn at the next real movement of the pointer in the window. */
  onNextMove(fn) {
    const once = () => {
      this.doc.removeEventListener("mousemove", once, true);
      fn();
    };
    this.doc.addEventListener("mousemove", once, true);
  }

  /** The pointer left the element of the tooltip: a tooltip that can be scrolled waits a moment for the pointer. */
  leaveTip() {
    const tip = this.tip;
    tip && tip.btabsSync && tip.btabsSync();
    if (!tip || !tip.classList.contains("btabs-tip-live")) {
      this.hideTip();
      return;
    }
    this.cancelLeaveTip();
    this.leaveTimer = this.win.setTimeout(() => {
      this.leaveTimer = null;
      if (this.tip === tip && !tip.matches(":hover")) {
        this.hideTip();
      }
    }, this.setting("hideDelay"));
  }

  cancelLeaveTip() {
    if (this.leaveTimer) {
      this.win.clearTimeout(this.leaveTimer);
      this.leaveTimer = null;
    }
  }

  /** Better Tabs' tooltip with lines of text (e.g. the tabs of a closed group); at most twelve. */
  showLinesTip(anchor, lines, placement = "side", head = null) {
    // Nothing that was scheduled or is still on its way (a tab's tooltip, a preview) may follow
    this.hideTip();
    const list = lines.filter(Boolean);
    if (!list.length || this.drag) {
      return;
    }
    const tip = this.h("div", "btabs-tip");
    if (head) {
      const l = this.h("span", "btabs-tip-line btabs-tip-headline");
      l.textContent = head;
      tip.append(l);
    }
    const MAX = 12;
    for (const text of list.slice(0, MAX)) {
      const l = this.h("span", "btabs-tip-line");
      l.textContent = text;
      tip.append(l);
    }
    if (list.length > MAX) {
      const l = this.h("span", "btabs-tip-line2");
      l.textContent = "+ " + (list.length - MAX);
      tip.append(l);
    }
    tip.style.left = "0px";
    tip.style.top = "0px";
    this.bar.append(tip);
    tip.btabsAnchor = anchor;
    this.tip = tip;
    this.placeTip(tip, anchor, placement);
  }

  /** Below a tab, or beside a row of the vertical list (left of it if there is no room). */
  placeTip(tip, anchor, placement) {
    const r = anchor.getBoundingClientRect();
    // Size without the scaling of “Enlarge when scrolling”
    const tr = { width: tip.offsetWidth, height: tip.offsetHeight };
    const W = this.win.innerWidth;
    if (placement === "side") {
      let left = r.right + 8;
      tip.dataset.btabsPlace = "right";
      if (left + tr.width > W - 4) {
        left = Math.max(4, r.left - tr.width - 8);
        tip.dataset.btabsPlace = "left";
      }
      tip.style.left = left + "px";
      tip.style.top = Math.max(4, Math.min(r.top - 4, this.win.innerHeight - tr.height - 4)) + "px";
      return;
    }
    tip.dataset.btabsPlace = "below";
    tip.style.left = Math.max(4, Math.min(r.left, W - tr.width - 4)) + "px";
    tip.style.top = (r.bottom + 4) + "px";
  }

  hideTip() {
    this.cancelLeaveTip();
    this.tipToken = null;
    if (this.tipTimer) {
      this.win.clearTimeout(this.tipTimer);
      this.tipTimer = null;
    }
    this.tip?.remove();
    this.tip = null;
    this.hover && this.hover.cancel();
  }

  // -------------------------------------------------------------------
  // Mouse, wheel and keyboard
  // -------------------------------------------------------------------

  /** Smooth scrolling: wheel and arrows move a target, the strip follows it. */
  scrollByAnimated(delta) {
    const s = this.strip;
    const maxScroll = s.scrollWidth - s.clientWidth;
    const base = this.scrollTarget === null ? s.scrollLeft : this.scrollTarget;
    this.scrollTarget = Math.max(0, Math.min(maxScroll, base + delta));
    if (this._scrollAnim) {
      return;
    }
    const step = () => {
      if (!this.strip || this.scrollTarget === null) {
        this._scrollAnim = null;
        return;
      }
      const diff = this.scrollTarget - this.strip.scrollLeft;
      if (Math.abs(diff) < 1) {
        this.strip.scrollLeft = this.scrollTarget;
        this.scrollTarget = null;
        this._scrollAnim = null;
        return;
      }
      this.strip.scrollLeft += diff * 0.22;
      this._scrollAnim = this.win.requestAnimationFrame(step);
    };
    this._scrollAnim = this.win.requestAnimationFrame(step);
  }

  listen() {
    // Pin button on hover over the icon of a group tab, unpin on pinned tabs and groups
    this.inner.addEventListener("mouseover", e => this.hoverBtnOver(e));
    this.inner.addEventListener("mouseleave", () => this.hoverBtnHide());
    this.strip.addEventListener("scroll", () => {
      this.updateArrows();
      this.popout.close(true);
    });
    this.inner.addEventListener("wheel", (e) => {
      let x = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (!x) {
        return;
      }
      if (e.deltaMode === 1) {
        x *= 32;
      }
      else if (e.deltaMode === 2) {
        x *= this.strip.clientWidth;
      }
      e.preventDefault();
      this.hideTip();
      this.scrollByAnimated(x * (Zotero.rtl ? -1 : 1));
    }, { passive: false });
    this.inner.addEventListener("mouseleave", () => {
      if (this.lockWidth) {
        this.lockWidth = null;
        this.render();
      }
    });
    this.wrap.addEventListener("dragover", e => this.onDragOver(e));
    this.wrap.addEventListener("dragleave", (e) => {
      if (!this.wrap.contains(e.relatedTarget)) {
        if (this.drag && this.drag.foreign) {
          this.endForeign();
        }
        else {
          this.clearDropIndicators();
        }
      }
    });
    this.wrap.addEventListener("drop", e => this.onDrop(e));
    this.pinZone.addEventListener("dragover", e => this.onPinDragOver(e));
    this.pinZone.addEventListener("dragleave", (e) => {
      if (!this.pinZone.contains(e.relatedTarget)) {
        this.pinLine.hidden = true;
      }
    });
    this.pinZone.addEventListener("drop", e => this.onPinDrop(e));
    this._onResize = () => {
      if (this._resizeTimer) {
        this.win.clearTimeout(this._resizeTimer);
      }
      this._resizeTimer = this.win.setTimeout(() => this.afterLayout(), 150);
    };
    this.win.addEventListener("resize", this._onResize);
    // Esc ends the marking of tabs
    this._onKey = (e) => {
      if (e.key === "Escape" && this.marked.size && !this.editing && !this.overview.isOpen) {
        this.clearMarks();
      }
    };
    this.doc.addEventListener("keydown", this._onKey);
  }

  onMouseDown(e, t) {
    this.hideTip();
    // Middle and right button: closing and context menu, no selection
    if (e.button !== 0 || e.target.closest(".tab-close")) {
      return;
    }
    const id = t.id;
    const accel = Zotero.isMac ? e.metaKey : e.ctrlKey;
    this.pendingClear = false;
    if (!t.library && accel) {
      // Ctrl/Cmd+click: mark or unmark, the selected tab is part of the marking
      e.preventDefault();
      e.stopPropagation();
      if (!this.marked.size) {
        const sel = this.API.tabsForBar(this.win).find(x => x.selected && !x.library);
        sel && this.marked.add(sel.id);
      }
      this.toggleMark(id);
      return;
    }
    if (!t.library && e.shiftKey) {
      // Shift+click: all visible tabs from the selected one to this one
      e.preventDefault();
      e.stopPropagation();
      const docs = this.API.tabsForBar(this.win).filter(x => !x.library && !(this.nodes.get(x.id) || {}).hidden);
      const from = docs.findIndex(x => x.selected);
      const to = docs.findIndex(x => x.id === id);
      if (to >= 0) {
        const a = from >= 0 ? from : to;
        this.marked = new Set(docs.slice(Math.min(a, to), Math.max(a, to) + 1).map(x => x.id));
        this.render();
      }
      return;
    }
    if (this.marked.has(id) && this.marked.size > 1) {
      // Pressed on a marked tab: keep the marking for dragging, clear it on a click
      this.pendingClear = true;
    }
    else {
      this.clearMarks();
    }
    this.API.select(this.win, id);
    e.stopPropagation();
  }

  onClick() {
    if (this.pendingClear) {
      this.pendingClear = false;
      this.clearMarks();
    }
  }

  onContextMenu(e, id) {
    e.preventDefault();
    this.hideTip();
    const { screenX, screenY } = e;
    // The popup closes at once without the delay (as in Zotero)
    this.win.setTimeout(() => this.API.openMenu(this.win, screenX, screenY, id), 0);
  }

  onClose(e, id) {
    e.stopPropagation();
    this.hideTip();
    // Keep the widths while closing, so that the next “×” ends up under the pointer
    if (!this.lockWidth) {
      const doc = [...this.strip.children].find(n => n.classList.contains("tab") && n.offsetWidth);
      this.lockWidth = doc ? doc.offsetWidth : null;
    }
    this.API.close(this.win, id);
  }

  // -------------------------------------------------------------------
  // Dragging (G3, P1, V3): reorder, into and out of groups, group with a tab, pin
  // -------------------------------------------------------------------

  onDragStart(e, id, el, groupID, pin = null) {
    this.hoverBtnHide();
    this.hideTip();
    this.popout.close(true);
    this.pendingClear = false;
    const tabs = this.API.tabsForBar(this.win);
    let ids;
    if (groupID) {
      const g = this.G.get(groupID);
      ids = tabs.filter(t => !t.library && g && g.members.includes(this.G.keyOf(t.itemID))).map(t => t.id);
    }
    else if (this.marked.has(id) && this.marked.size > 1) {
      ids = this.markedIDs();
    }
    else {
      ids = [id];
    }
    this.startDrag({ ids, groupID, pin }, e);
    el.classList.add("dragging");
    for (const x of ids) {
      this.nodes.get(x)?.classList.add("dragging");
    }
  }

  /** Common start of a drag (also from the list of a group). */
  startDrag({ ids, groupID = null, pin = null }, e) {
    this.drag = { ids, groupID, pin, keys: ids.map(x => this.tabKeys.get(x)).filter(Boolean) };
    this.dragCache = null;
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("application/x-btabs-tab", ids.join(","));
    // W1–W3: the drag may end in another window or outside of every window
    this.SB.Windows.mainDragStarted(this, this.drag, e);
  }

  onDragEnd(e) {
    const drag = this.drag;
    // W1: dropped where nothing took it, away from the tab bar: the tabs open in a window of their own
    const tornOff = !!(drag && !drag.foreign && this.SB.Windows.mainDragEnded(this, drag, e));
    this.drag = null;
    this.dragCache = null;
    this.stopDwell();
    this.target = null;
    this.clearDropIndicators();
    this.pinLine.hidden = true;
    for (const n of this.bar.querySelectorAll(".dragging")) {
      n.classList.remove("dragging");
    }
    this.popout.dragEnded();
    // Refocusing would bring this window in front of the new one
    if (!tornOff) {
      this.API.refocus(this.win);
    }
    this.scheduleNormalize();
  }

  /** End of a drag from another window (W3; Zotero 11: tabs of another main window) without a drop here. */
  endForeign() {
    this.drag = null;
    this.dragCache = null;
    this.stopDwell();
    this.target = null;
    this.clearDropIndicators();
  }

  clearDropIndicators() {
    this.dropLine.hidden = true;
    this.dropGroup.hidden = true;
    this.dropPlus.hidden = true;
    for (const n of this.bar.querySelectorAll(".btabs-drop-into")) {
      n.classList.remove("btabs-drop-into");
    }
    this._intoNode = null;
  }

  /**
   * Positions of the targets, measured once per drag (relative to the
   * strip's content, so that scrolling needs no new measuring).
   */
  dragTargets() {
    if (this.dragCache) {
      return this.dragCache;
    }
    const tabs = this.API.tabsForBar(this.win);
    const ids = tabs.map(t => t.id);
    const stripRect = this.strip.getBoundingClientRect();
    const sl = this.strip.scrollLeft;
    const pos = (el) => {
      const r = el.getBoundingClientRect();
      return { left: r.left - stripRect.left + sl, right: r.right - stripRect.left + sl, width: r.width };
    };
    const els = [];
    for (const n of this.strip.children) {
      if (n.hidden) {
        continue;
      }
      if (n.classList.contains("btabs-head")) {
        els.push(Object.assign({ el: n, head: n.dataset.group }, pos(n)));
      }
      else if (n.classList.contains("tab") && !n.classList.contains("btabs-pin-member")) {
        els.push(Object.assign({ el: n, id: n.dataset.id }, pos(n)));
      }
    }
    const groupRange = {};
    for (const g of this.G.data.groups) {
      const members = ids.filter(id => (this.groupOfTab.get(id) || {}).id === g.id);
      if (members.length) {
        groupRange[g.id] = [ids.indexOf(members[0]), ids.indexOf(members[members.length - 1])];
      }
    }
    // Span of each visible group (group tab and members), for the outline
    const spans = {};
    for (const e of els) {
      const gid = e.head || (this.groupOfTab.get(e.id) || {}).id;
      if (!gid) {
        continue;
      }
      const s = spans[gid] || (spans[gid] = { left: e.left, right: e.right });
      s.left = Math.min(s.left, e.left);
      s.right = Math.max(s.right, e.right);
    }
    this.dragCache = { ids, els, groupRange, spans, stripLeft: stripRect.left, wrapOffset: stripRect.left - this.wrap.getBoundingClientRect().left };
    return this.dragCache;
  }

  /**
   * Where a drop at clientX lands. The edge of an element belongs to the
   * element: the right edge of the last tab of a group means “at the end
   * of the group”, the left edge of the next tab “outside”. The right half
   * of an expanded group tab means “at the start of the group”, the middle
   * of a collapsed group tab “into the group”. The middle of a tab means,
   * after the waiting time, “group with this tab”.
   * Returns { index, group, x (in the strip's content), outline, middle }.
   */
  dropTarget(clientX) {
    const C = this.dragTargets();
    const drag = this.drag || { ids: [] };
    const grouping = this.setting("groupsEnabled");
    const middleZone = grouping && this.setting("dragToGroup") && !drag.groupID && !(drag.pin && drag.pin.kind === "group");
    const x = clientX - C.stripLeft + this.strip.scrollLeft;
    const els = C.els;
    let target = null;
    for (let i = 0; i < els.length && !target; i++) {
      const e = els[i];
      const isLast = i === els.length - 1;
      if (x >= e.right && !isLast) {
        continue;
      }
      const rel = (x - e.left) / Math.max(1, e.width);
      if (e.head) {
        const g = this.G.get(e.head);
        const range = g && C.groupRange[g.id];
        if (!range) {
          continue;
        }
        const [first, last] = range;
        if (g.collapsed) {
          if (rel < 0.3) {
            target = { index: first, group: null, x: e.left - 2 };
          }
          else if (rel > 0.7) {
            target = { index: last + 1, group: null, x: e.right + 2 };
          }
          else {
            target = { index: last + 1, group: g.id, x: null, outline: g.id, intoHead: e.el };
          }
        }
        else if (rel < 0.5) {
          target = { index: first, group: null, x: e.left - 2 };
        }
        else {
          target = { index: first, group: g.id, x: e.right + 2, outline: g.id };
        }
        continue;
      }
      const iT = C.ids.indexOf(e.id);
      const gT = this.groupOfTab.get(e.id) || null;
      const gid = gT ? gT.id : null;
      if (x >= e.right) {
        // Free space after the last tab: outside of every group
        target = { index: iT + 1, group: null, x: e.right + 2 };
        continue;
      }
      const edge = middleZone ? 0.25 : 0.5;
      if (rel < edge) {
        target = { index: iT, group: gid, x: e.left - 2, outline: gid };
      }
      else if (rel > 1 - edge) {
        target = { index: iT + 1, group: gid, x: e.right + 2, outline: gid };
      }
      else {
        const half = rel < 0.5 ? { index: iT, x: e.left - 2 } : { index: iT + 1, x: e.right + 2 };
        target = Object.assign({ group: gid, outline: gid, middle: drag.ids.includes(e.id) ? null : e.id, middleEl: e.el }, half);
      }
    }
    if (!target) {
      target = { index: C.ids.length, group: null, x: 0 };
    }
    // A whole group cannot go into another group: it lands before that group
    const isGroupDrag = drag.groupID || (drag.pin && drag.pin.kind === "group");
    if (isGroupDrag && target.group && target.group !== drag.groupID) {
      const span = C.spans[target.group];
      const range = C.groupRange[target.group];
      target = { index: range ? range[0] : target.index, group: null, x: span ? span.left - 2 : target.x };
    }
    if (!grouping) {
      target.group = null;
      target.outline = null;
    }
    return target;
  }

  onDragOver(e) {
    if (!this.drag || this.drag.foreign) {
      // A tab from another window (W3; Zotero 11: another main window)
      const f = this.SB.Windows.foreignDrag(this);
      if (!f) {
        this.drag && this.endForeign();
        return;
      }
      if (!this.drag || this.drag.source !== f.source) {
        this.drag = f;
        this.dragCache = null;
      }
    }
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    // Scroll at the edges
    const rect = this.strip.getBoundingClientRect();
    if (e.clientX < rect.left + 30) {
      this.strip.scrollLeft -= 12;
    }
    else if (e.clientX > rect.right - 30) {
      this.strip.scrollLeft += 12;
    }
    let t = this.dropTarget(e.clientX);
    this._lastPointer = { x: e.clientX, y: e.clientY };
    // While grouping is shown, small movements do not end it: the zone around the middle grows
    const prev = this.target;
    if (prev && prev.into && t.middle !== prev.into) {
      const C = this.dragTargets();
      const el = C.els.find(x => x.id === prev.into);
      const rel = el ? (e.clientX - C.stripLeft + this.strip.scrollLeft - el.left) / Math.max(1, el.width) : -1;
      if (rel > .12 && rel < .88) {
        t = prev;
      }
    }
    // Middle of a tab: group with it after the waiting time, also when the pointer rests
    if (t.middle) {
      if (!this.dwell || this.dwell.id !== t.middle) {
        this.startDwell(t.middle);
      }
      if (this.dwell.done) {
        t.into = t.middle;
      }
    }
    else {
      this.stopDwell();
    }
    this.target = t;
    // Draw at most once per frame
    this._pendingIndicator = { t, x: e.clientX, y: e.clientY };
    if (!this._indicatorFrame) {
      this._indicatorFrame = this.win.requestAnimationFrame(() => {
        this._indicatorFrame = null;
        const p = this._pendingIndicator;
        p && this.drag && this.showDropIndicators(p.t, p.x, p.y);
      });
    }
  }

  /** The waiting time before grouping runs on a timer: Firefox sends no dragover while the pointer rests. */
  startDwell(id) {
    this.stopDwell();
    const dwell = { id, done: false, timer: null };
    dwell.timer = this.win.setTimeout(() => {
      if (!this.drag || this.dwell !== dwell) {
        return;
      }
      dwell.done = true;
      const t = this.target;
      if (t && t.middle === id) {
        t.into = id;
        const p = this._lastPointer || { x: 0, y: 0 };
        this.showDropIndicators(t, p.x, p.y);
      }
    }, this.setting("dragDwell"));
    this.dwell = dwell;
  }

  stopDwell() {
    if (this.dwell && this.dwell.timer) {
      this.win.clearTimeout(this.dwell.timer);
    }
    this.dwell = null;
  }

  showDropIndicators(t, clientX, clientY) {
    const C = this.dragTargets();
    const into = t.into ? t.middleEl : t.intoHead || null;
    if (this._intoNode !== into) {
      this._intoNode && this._intoNode.classList.remove("btabs-drop-into");
      into && into.classList.add("btabs-drop-into");
      this._intoNode = into;
    }
    const toWrap = x => x - this.strip.scrollLeft + C.wrapOffset;
    if (t.into) {
      this.dropLine.hidden = true;
      this.dropPlus.hidden = false;
      this.dropPlus.style.left = (clientX + 10) + "px";
      this.dropPlus.style.top = (clientY + 12) + "px";
    }
    else {
      this.dropPlus.hidden = true;
      this.dropLine.hidden = t.x === null;
      if (t.x !== null) {
        this.dropLine.style.insetInlineStart = Math.max(0, toWrap(t.x)) + "px";
      }
    }
    // Outline of the group the tab lands in
    const gid = t.into ? (this.groupOfTab.get(t.into) || {}).id : t.outline;
    const g = gid && this.G.get(gid);
    const span = gid && C.spans[gid];
    if (!g || !span) {
      this.dropGroup.hidden = true;
      return;
    }
    this.dropGroup.style.setProperty("--g", this.G.colorOf(g));
    this.dropGroup.style.insetInlineStart = (toWrap(span.left) - 2) + "px";
    this.dropGroup.style.width = (span.right - span.left + 4) + "px";
    this.dropGroup.hidden = false;
  }

  /** Drop: move the tabs in Zotero's order, then put them into a group or take them out. */
  onDrop(e) {
    if (!this.drag) {
      return;
    }
    e.preventDefault();
    const drag = this.drag;
    const t = this.target || this.dropTarget(e.clientX);
    if (drag.foreign) {
      // W3: the document opens here, at the target, and leaves its window
      this.endForeign();
      this.SB.Windows.dropOnMain(this, drag, t);
      return;
    }
    this.stopDwell();
    this.clearDropIndicators();
    this.batch(() => {
      // Dropped in the strip: a pinned tab or group is no longer pinned
      if (drag.pin) {
        if (drag.pin.kind === "tab") {
          this.G.setPinnedTabs([drag.pin.key], false);
        }
        else {
          this.G.setPinnedGroup(drag.pin.id, false);
        }
      }
      this.dropTabs(drag, t);
      this.marked.clear();
    });
  }

  /** Move dragged tabs to a target and set their group (shared with the list of a group). */
  dropTabs(drag, t) {
    const ids = this.API.tabsForBar(this.win).map(x => x.id);
    try {
      if (t.into) {
        const iT = ids.indexOf(t.into);
        const gT = this.groupOfTab.get(t.into) || null;
        this.API.moveBlock(this.win, drag.ids, iT + 1);
        if (gT) {
          this.G.placeMany(drag.keys, gT.id);
        }
        else {
          const key = this.tabKeys.get(t.into);
          const g = key && this.G.create([key, ...drag.keys]);
          // A new group starts without a name, its name field open (after the tabs have moved)
          g && this.win.setTimeout(() => this.SB.GroupPanel.open(this, g.id),
            Math.round(this.setting("animationDuration") * .75) + 80);
        }
        return;
      }
      this.API.moveBlock(this.win, drag.ids, Math.max(1, t.index));
      const groupDrag = drag.groupID || (drag.pin && drag.pin.kind === "group");
      if (!groupDrag && this.setting("groupsEnabled")) {
        this.G.placeMany(drag.keys, t.group || null);
      }
    }
    catch (err) {
      this.SB.logError(err);
    }
  }

  // --- Dropping into the pinned zone (P1) ------------------------------------

  /** Index among the pins before which a drop at clientX lands, and the x position of the line. */
  pinTarget(clientX) {
    const items = [...this.pinZone.children].filter(n => n.dataset.pin || (n.classList.contains("tab") && n.classList.contains("btabs-pin")));
    const zoneRect = this.pinZone.getBoundingClientRect();
    for (let i = 0; i < items.length; i++) {
      const r = items[i].getBoundingClientRect();
      if (clientX < r.left + r.width / 2) {
        return { index: i, x: r.left - zoneRect.left - 2 };
      }
    }
    const last = items[items.length - 1];
    return { index: items.length, x: last ? last.getBoundingClientRect().right - zoneRect.left + 2 : 2 };
  }

  onPinDragOver(e) {
    if (!this.drag || this.drag.foreign || !this.setting("pinEnabled")) {
      return;
    }
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    const t = this.pinTarget(e.clientX);
    this.pinLine.style.insetInlineStart = Math.max(0, t.x) + "px";
    this.pinLine.hidden = false;
  }

  onPinDrop(e) {
    if (!this.drag || this.drag.foreign || !this.setting("pinEnabled")) {
      return;
    }
    e.preventDefault();
    const drag = this.drag;
    const { index } = this.pinTarget(e.clientX);
    this.pinLine.hidden = true;
    const G = this.G;
    this.batch(() => {
      if (drag.pin) {
        G.movePin(drag.pin, index);
        return;
      }
      if (drag.groupID) {
        G.setPinnedGroup(drag.groupID, true);
        G.movePin({ kind: "group", id: drag.groupID }, index);
        return;
      }
      G.setPinnedTabs(drag.keys, true);
      drag.keys.forEach((key, i) => G.movePin({ kind: "tab", key }, index + i));
      this.marked.clear();
    });
  }
};

/**
 * One tab bar per main window; follows the setting “Use the tab bar of
 * Better Tabs” and the other visual settings. Keeps the groups in step with
 * the open tabs.
 */
BetterTabs.TabBars = {
  bars: new Map(), // window → TabBar

  get SB() {
    return BetterTabs;
  },

  init() {
    this._unlisten = this.SB.Store.onChange((what, key) => {
      if (what === "settings") {
        this.onSettings(key);
      }
    });
    // Closed tabs leave their groups and pins (not while Zotero shuts down)
    this._unlistenTabs = this.SB.TabsAPI.onTabEvent((event) => {
      if (event === "close") {
        this.SB.setTimeout(() => this.prune(), 0);
      }
    });
    // After the start: groups and pins whose documents are no longer open disappear
    this.SB.setTimeout(() => this.prune(), 20000);
  },

  shutdown() {
    this._unlisten && this._unlisten();
    this._unlistenTabs && this._unlistenTabs();
    for (const win of [...this.bars.keys()]) {
      this.remove(win);
    }
  },

  /** Keys of the documents open in any main window. */
  openKeys() {
    const keys = [];
    for (const win of this.windows()) {
      for (const t of this.SB.TabsAPI.tabsForBar(win)) {
        const k = t.library ? null : this.SB.Groups.keyOf(t.itemID);
        if (k) {
          keys.push(k);
        }
      }
    }
    return keys;
  },

  prune() {
    const wins = this.windows();
    if (!wins.length || wins.some(w => w.closed || w.document.readyState !== "complete")) {
      return;
    }
    this.SB.Groups.prune(this.openKeys());
  },

  attach(win) {
    this.add(win);
  },

  detach(win) {
    this.remove(win);
  },

  /**
   * Zotero's React tab bar clears its container when it renders for the
   * first time. The bar is mounted only after that, so it is not removed.
   */
  ready(win) {
    const container = win.document && win.document.getElementById("tab-bar-container");
    const tabs = win.Zotero_Tabs;
    return !!(container && tabs && container.firstElementChild && (!tabs._tabBarRef || tabs._tabBarRef.current));
  },

  add(win, attempt = 0) {
    if (!win || win.closed || this.bars.has(win) || !this.SB.setting("customTabBar")) {
      return;
    }
    if (!this.ready(win)) {
      if (attempt < 100) {
        win.setTimeout(() => this.add(win, attempt + 1), 200);
      }
      else {
        this.SB.log("tab bar not mounted: Zotero's tab bar did not appear");
      }
      return;
    }
    const bar = new this.SB.TabBar(win);
    try {
      bar.mount();
      this.bars.set(win, bar);
      this.SB.Shortcuts.attach(win);
      win.addEventListener("unload", () => this.remove(win), { once: true });
    }
    catch (e) {
      this.SB.logError(e);
      bar.unmount();
    }
  },

  remove(win) {
    const bar = this.bars.get(win);
    if (bar) {
      bar.unmount();
      this.bars.delete(win);
    }
    this.SB.Shortcuts.detach(win);
  },

  /** All main windows that are open. */
  windows() {
    try {
      return Zotero.getMainWindows().filter(w => w && w.Zotero_Tabs);
    }
    catch (e) {
      const w = Zotero.getMainWindow && Zotero.getMainWindow();
      return w ? [w] : [];
    }
  },

  /** Settings that do not change the tab bar. */
  // Settings that are read when they are needed: no new drawing (an open list stays open)
  IGNORED: ["uiTab", "uiAdvanced", "recentColors", "conflictDismissed", "conflictWarned", "undoSteps", "shortcuts", "dragDwell",
    "popoutDelay", "hoverPreviewDelay", "tooltipDelay", "previewWithTooltip", "hoverPreviewSize", "hoverPreviewWidth",
    "hoverPreviewHeight", "hoverPreviewPageWidth", "collectionOpenLimit", "collectionSubcollections", "autoGroupTags",
    "popoutWidth", "popoutWidthMode", "sortReading", "sortRanking", "windowTearOff", "windowTabBar", "overviewInlineWidth",
    "dwellClose", "dwellCloseDelay", "dwellCloseConfirm", "hideDelay", "motionNoticeShown",
    "menuTabPin", "menuTabNewGroup", "menuTabAddToGroup", "menuTabRemoveFromGroup", "menuTabCloseMarked", "menuTabUndo", "menuTabPreview",
    "menuCollectionOpenAll", "menuCollectionOpenGroup", "menuViewActions", "menuViewSettings"],

  onSettings(key) {
    // The width of the list of open tabs: an open list takes it at once and stays open
    if (key === "overviewWidth") {
      for (const bar of this.bars.values()) {
        if (bar.overview.panel) {
          bar.overview.panel.style.width = this.SB.setting("overviewWidth") + "px";
          bar.overview.position();
        }
      }
      return;
    }
    this._onSettings(key);
  },

  _onSettings(key) {
    if (this.IGNORED.includes(key)) {
      return;
    }
    if (key === "customTabBar" || key === null) {
      if (this.SB.setting("customTabBar")) {
        for (const win of this.windows()) {
          this.add(win);
        }
      }
      else {
        for (const win of [...this.bars.keys()]) {
          this.remove(win);
        }
      }
    }
    for (const bar of this.bars.values()) {
      try {
        bar.applySettings();
      }
      catch (e) {
        this.SB.logError(e);
      }
    }
  },

  /**
   * Back to Zotero's tab bar (button with the power symbol, or after
   * repeated errors). The setting stays off until it is turned on again
   * under Settings → Better Tabs → Advanced.
   */
  async switchOff(byUser, reasonKey) {
    for (const win of [...this.bars.keys()]) {
      this.remove(win);
    }
    try {
      await this.SB.Store.setSetting("customTabBar", false);
    }
    catch (e) {
      this.SB.logError(e);
    }
    this.SB.notify(this.SB.S(reasonKey || "tbSwitchedOff"));
  },
};
