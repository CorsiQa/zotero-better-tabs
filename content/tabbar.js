/* Better Tabs – the tab bar (roadmap F3, T1–T4, T6–T10, G1, D1)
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
 * Groups (BetterTabs.Groups) are drawn as a group tab in front of their
 * members. The members of a group always stand together in Zotero's order;
 * if Zotero moves one away (e.g. “Move Tab → To End”), it is moved back.
 *
 * Structure inside #tab-bar-container (ours comes first, so that
 * querySelector finds our tabs before the hidden React ones):
 *   div.btabs-bar
 *     div.tab-bar-inner-container.btabs-inner      (.scrollable as in Zotero)
 *       div.btabs-fixed       library tab while the strip scrolls
 *       div.scroll-start-arrow
 *       div.btabs-wrap        div.btabs-strip (tabs) + div.btabs-drop (drop line)
 *       div.scroll-end-arrow
 *       div.btabs-tools       button back to Zotero's tab bar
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
    this.lockWidth = null; // widths are kept while closing several tabs
    this.errors = 0;
    this.drag = null;
    this.lastSelected = null;
    this.scrollTarget = null;
    this.normalizing = 0;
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

    this.bar = this.h("div", "btabs-bar");
    this.inner = this.h("div", "tab-bar-inner-container btabs-inner");
    this.fixed = this.h("div", "btabs-fixed");
    this.startArrow = this.arrow("scroll-start-arrow", "zotero-toolbar-tabs-scroll-backwards", -1);
    this.wrap = this.h("div", "btabs-wrap");
    this.strip = this.h("div", "btabs-strip", { dir: Zotero.dir || "ltr" });
    this.dropLine = this.h("div", "btabs-drop");
    this.dropLine.hidden = true;
    this.wrap.append(this.strip, this.dropLine);
    this.endArrow = this.arrow("scroll-end-arrow", "zotero-toolbar-tabs-scroll-forwards", 1);
    this.tools = this.h("div", "btabs-tools");
    this.inner.append(this.fixed, this.startArrow, this.wrap, this.endArrow, this.tools);
    this.bar.append(this.inner);
    container.insertBefore(this.bar, container.firstChild);
    container.classList.add("btabs-active");

    this.listen();
    this.unhook = this.API.hookUpdate(this.win, () => this.render());
    this.unlistenGroups = this.G.onChange(() => this.render(true));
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
    try {
      this.unhook && this.unhook();
    }
    catch (e) {
      this.SB.logError(e);
    }
    this.unhook = null;
    this.unlistenGroups && this.unlistenGroups();
    this.unlistenGroups = null;
    this.observer?.disconnect();
    this.observer = null;
    if (this._onResize) {
      this.win.removeEventListener("resize", this._onResize);
    }
    this.hideTip();
    this.bar?.remove();
    this.style?.remove();
    this.container?.classList.remove("btabs-active", ...this.heightClasses());
    this.nodes.clear();
    this.heads.clear();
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

  // -------------------------------------------------------------------
  // Settings
  // -------------------------------------------------------------------

  /** Heights of the tab bar: text size × one or two lines. */
  get SIZES() {
    return {
      small: { font: "0.92em", tab: 24, two: 32 },
      normal: { font: null, tab: 28, two: 36 },
      large: { font: "1.12em", tab: 32, two: 40 },
    };
  }

  heightClasses() {
    return ["btabs-h-small", "btabs-h-normal", "btabs-h-large", "btabs-h-two"];
  }

  /** Settings that change the look; called on mount and after every change. */
  applySettings() {
    const s = (k) => this.SB.setting(k);
    this.style.textContent = this.css();
    const bar = this.bar;
    bar.classList.toggle("btabs-noicon", !s("showIcon"));
    bar.classList.toggle("btabs-two", !!s("twoLines"));
    bar.classList.toggle("btabs-end", s("tabAlign") === "end");
    bar.classList.toggle("btabs-sep-lib", !!s("separatorLibrary"));
    bar.classList.toggle("btabs-lib-square", s("libMode") === "square");
    bar.classList.toggle("btabs-lib-expand", s("libMode") === "square" && !!s("libHoverExpand"));
    bar.dataset.libWidth = s("libWidthMode");
    bar.dataset.size = s("tabTextSize");
    this.container.classList.remove(...this.heightClasses());
    this.container.classList.add("btabs-h-" + s("tabTextSize"));
    this.container.classList.toggle("btabs-h-two", !!s("twoLines"));
    this.renderTools();
    this.render(true);
  }

  css() {
    const s = k => this.SB.setting(k);
    const min = Math.min(s("tabMinWidth"), s("tabMaxWidth"));
    const max = Math.max(s("tabMinWidth"), s("tabMaxWidth"));
    const size = this.SIZES[s("tabTextSize")] || this.SIZES.normal;
    const tabH = s("twoLines") ? size.two : size.tab;
    const fill = s("fillStrength");
    const nameDelay = s("pinnedNameDelay");
    return `
#tab-bar-container.btabs-active > :not(.btabs-bar) { display: none !important; }
#tab-bar-container.btabs-active { min-height: ${tabH + 8}px; }
.btabs-bar { display: flex; flex-grow: 1; min-width: 0; --btabs-h: ${tabH}px; }
.btabs-inner { flex: 1; min-width: 0; }
.btabs-fixed { display: none; align-items: center; padding: 4px 8px 4px 0; }
.btabs-fixed .tab { max-width: 100px; }
.btabs-inner.scrollable .btabs-fixed { display: flex; }
.btabs-inner.scrollable .btabs-strip > .btabs-lib { display: none; }
.btabs-wrap { position: relative; flex-grow: 1; min-width: 0; }
.btabs-strip { display: flex; align-items: center; position: absolute; inset: 0; overflow: hidden; padding: 4px 1px;
  column-gap: 4px; -moz-window-dragging: drag; scroll-padding: 2px; }
.btabs-bar .tab, .btabs-bar .btabs-head { height: var(--btabs-h); }
${size.font ? `.btabs-bar .tab, .btabs-bar .btabs-head { font-size: ${size.font}; }` : ""}
.btabs-strip > .tab:not(.btabs-lib) { min-width: ${min}px; max-width: ${max}px; flex: 1 1 ${max}px; }
.btabs-strip > .tab.btabs-locked { flex-grow: 0; }
.btabs-strip > .btabs-spacer { flex: none; height: 1px; }
.btabs-bar .tab.dragging { opacity: .45; }
.btabs-bar .tab[hidden], .btabs-bar .btabs-head[hidden] { display: none !important; }
.btabs-bar .tab .tab-name > .btabs-text { display: inline; }
.btabs-bar .btabs-sepchar { font-weight: 800; padding: 0 .05em; }
/* T3: icon of the document type */
.btabs-noicon .btabs-strip > .tab:not(.btabs-lib) .tab-icon { display: none; }
.btabs-noicon .btabs-strip > .tab:not(.btabs-lib) .tab-name { margin-inline-start: 0; }
/* T4: two lines, slightly smaller text */
.btabs-two .btabs-strip > .tab:not(.btabs-lib) .tab-name { white-space: normal; display: -webkit-box; -webkit-box-orient: vertical;
  -webkit-line-clamp: 2; line-height: 1.2; font-size: .88em; }
.btabs-two .btabs-strip > .tab:not(.btabs-lib) .tab-name.overflowing { mask-image: none; }
/* T6: right aligned (the library tab stays on the left) */
.btabs-end .btabs-strip > .btabs-first-doc { margin-inline-start: auto; }
/* T7: line between the library tab and the documents */
.btabs-sep { display: none; flex: none; width: 1px; height: 16px; background: var(--fill-quarternary, rgba(0,0,0,.2)); }
.btabs-sep-lib .btabs-sep { display: block; }
.btabs-inner.scrollable .btabs-strip > .btabs-sep { display: none; }
/* T8: library tab */
.btabs-bar[data-lib-width="fixed"] .btabs-strip > .btabs-lib { flex: none; width: ${s("libWidth")}px; min-width: 0; max-width: none; }
.btabs-bar[data-lib-width="fit"] .btabs-strip > .btabs-lib { flex: none; width: auto; min-width: 0; max-width: 360px; }
.btabs-bar[data-lib-width="fit"] .btabs-lib .tab-name { flex: 0 1 auto; }
.btabs-bar .btabs-lib .btabs-pathsep { opacity: .55; padding: 0 .3em; }
.btabs-bar .tab.btabs-lib { position: relative; }
.btabs-lib-square .tab.btabs-lib { flex: none !important; width: var(--btabs-h) !important; min-width: 0 !important; max-width: none !important;
  padding: 0 !important; justify-content: center; }
.btabs-lib-square .tab.btabs-lib .tab-name { display: none; }
.btabs-libpop { display: none; }
.btabs-lib-expand .tab.btabs-lib .btabs-libpop { display: flex; align-items: center; gap: 4px; position: absolute; inset-inline-start: 0; top: 0; height: 100%;
  box-sizing: border-box; padding: 0 10px 0 6px; width: max-content; max-width: 420px; border-radius: 5px; white-space: nowrap; overflow: hidden;
  background: var(--material-button); box-shadow: 0 0 0 .5px rgba(0,0,0,.05), 0 .5px 2.5px rgba(0,0,0,.3); z-index: 5; pointer-events: none;
  opacity: 0; transform: scaleX(.85); transform-origin: left center; transition: opacity .12s ease-out 0s, transform .12s ease-out 0s; }
.btabs-lib-expand .tab.btabs-lib:hover .btabs-libpop { opacity: 1; transform: none; transition-delay: ${nameDelay}ms; }
.btabs-libpop .btabs-libpop-text { overflow: hidden; text-overflow: ellipsis; }
/* G1, D1: group tab and its members; --g is the group color, --g-text the text on a fill */
.btabs-head { box-sizing: border-box; position: relative; flex: none; display: flex; align-items: center; gap: 5px; max-width: 16em;
  padding: 0 8px; border-radius: 5px; line-height: 16px; color: var(--fill-primary); font-weight: 600; cursor: default;
  -moz-window-dragging: no-drag; transition: background-color .1s ease-out; }
.btabs-head:hover { background-color: var(--fill-quinary); }
.btabs-head .btabs-head-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.btabs-head.btabs-sf-border { box-shadow: inset 0 0 0 2px var(--g); }
.btabs-head.btabs-sf-fill { background: var(--g); color: var(--g-text); }
.btabs-head.btabs-sf-fill:hover { background: color-mix(in srgb, var(--g) 88%, var(--g-text)); }
.btabs-mk { flex: none; }
.btabs-mk-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--g); }
.btabs-mk-chip { width: 14px; height: 10px; border-radius: 3px; background: var(--g); }
.btabs-mk-edge { position: absolute; inset-inline-start: 0; top: 4px; bottom: 4px; width: 3px; border-radius: 0 2px 2px 0; background: var(--g); }
.btabs-sf-fill .btabs-mk-dot, .btabs-sf-fill .btabs-mk-chip, .btabs-sf-fill .btabs-mk-edge { background: var(--g-text); }
.btabs-count { flex: none; font-weight: 400; color: var(--fill-secondary); font-variant-numeric: tabular-nums; }
.btabs-sf-fill .btabs-count { color: inherit; opacity: .85; }
.btabs-badge { position: absolute; top: -3px; inset-inline-end: -3px; min-width: 14px; height: 14px; padding: 0 3px; box-sizing: border-box;
  border-radius: 7px; font-size: 9.5px; line-height: 14px; text-align: center; font-weight: 700; background: var(--g); color: var(--g-text);
  box-shadow: 0 0 0 1.5px var(--material-tabbar); }
.btabs-sf-fill .btabs-badge { background: var(--g-text); color: var(--g); }
.btabs-strip > .btabs-head { margin-block: 0; }
.btabs-mb-bar::after { content: ""; position: absolute; left: 6px; right: 6px; bottom: 1px; height: 2px; border-radius: 1px; background: var(--g); }
.btabs-bar .tab.btabs-mb-border { box-shadow: inset 0 0 0 1.5px var(--g); }
.btabs-bar .tab.btabs-mb-border.selected { box-shadow: inset 0 0 0 1.5px var(--g), 0 .5px 2.5px rgba(0,0,0,.3); }
.btabs-bar .tab.btabs-mb-fill { background: color-mix(in srgb, var(--g) ${fill}%, var(--material-tabbar)); }
.btabs-bar .tab.btabs-mb-fill.selected { background: color-mix(in srgb, var(--g) ${fill}%, var(--material-button)); }
.btabs-bar .tab.btabs-mb-edge { box-shadow: inset 3px 0 0 var(--g); }
.btabs-bar .tab.btabs-mb-edge.selected { box-shadow: inset 3px 0 0 var(--g), 0 .5px 2.5px rgba(0,0,0,.3); }
/* Drop line while dragging: a line with a small wedge in the accent color */
.btabs-drop { position: absolute; top: 5px; bottom: 5px; width: 2px; margin-inline-start: -1px; border-radius: 1px; pointer-events: none;
  background: var(--accent-blue, #4072e5); box-shadow: 0 0 6px var(--accent-blue, #4072e5); z-index: 6; }
.btabs-drop::before { content: ""; position: absolute; top: -4px; left: -3px; border: 4px solid transparent; border-top-color: var(--accent-blue, #4072e5); }
/* Button back to Zotero's tab bar */
.btabs-tools { display: flex; align-items: center; padding: 0 4px; gap: 2px; -moz-window-dragging: no-drag; }
.btabs-tools:empty { display: none; }
.btabs-tool { appearance: none; -moz-appearance: none; display: flex; align-items: center; justify-content: center; width: 28px; height: 28px;
  margin: 0; padding: 0; border: 0; border-radius: 5px; background: transparent; color: var(--fill-secondary); }
.btabs-tool:hover { background-color: var(--fill-quinary); }
.btabs-tool:active { background-color: var(--fill-quarternary); }
.btabs-tool:focus-visible { outline: var(--focus-border, 2px solid var(--accent-blue)); outline-offset: -2px; }
.btabs-power:hover { color: var(--accent-red, #db2c3a); }
/* T10: full title without delay (as in Better Annotations) */
.btabs-tip { position: fixed; z-index: 2147483647; pointer-events: none; display: flex; flex-direction: column; gap: 2px;
  box-sizing: border-box; width: max-content; max-width: 420px; padding: 4px 8px; border-radius: 5px; font: 12px/1.35 system-ui, -apple-system, "Segoe UI", sans-serif;
  background-color: Canvas; background-image: linear-gradient(var(--material-menu, Canvas), var(--material-menu, Canvas)); color: var(--fill-primary, CanvasText);
  border: var(--material-border-quarternary, 1px solid rgba(127,127,127,.35)); box-shadow: 0 4px 12px rgba(0,0,0,.18); }
.btabs-tip-title { font-weight: 600; }
.btabs-tip-meta { color: var(--fill-secondary, GrayText); }
`;
  }

  renderTools() {
    this.tools.replaceChildren();
    if (this.SB.setting("emergencyButton")) {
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
  /** Draw or update all tabs; keeps existing elements so that focus and hover stay. */
  render(force = false) {
    if (!this.strip) {
      return;
    }
    try {
      this._render(force);
      this.errors = 0;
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
    const groupsOn = this.SB.setting("groupsEnabled");
    const wanted = [];
    const seen = new Set();
    const seenHeads = new Set();
    let firstDoc = true;

    // Groups of the open tabs
    const groupOf = new Map(); // tab id → group
    const counts = new Map(); // group id → open members
    for (const t of tabs) {
      t.key = t.library ? null : this.G.keyOf(t.itemID);
      const g = groupsOn ? this.G.groupOfKey(t.key) : null;
      if (g) {
        groupOf.set(t.id, g);
        counts.set(g.id, (counts.get(g.id) || 0) + 1);
      }
    }
    this.tabKeys = new Map(tabs.map(t => [t.id, t.key]));

    // Library tab twice, as in Zotero: in the strip and fixed while the strip scrolls
    const lib = tabs.find(t => t.library);
    this.libPath = lib ? this.libraryLabel(lib) : null;
    this.fixed.replaceChildren();
    if (lib) {
      this.fixed.append(this.buildTab(lib, settings, true));
    }

    let expandGroup = null;
    for (const t of tabs) {
      seen.add(t.id);
      const g = groupOf.get(t.id) || null;
      if (g && !seenHeads.has(g.id)) {
        seenHeads.add(g.id);
        wanted.push(this.headNode(g, counts.get(g.id)));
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
      node.classList.toggle("btabs-first-doc", !t.library && firstDoc && !g);
      this.styleMember(node, g);
      node.hidden = !!(g && g.collapsed);
      if (g && g.collapsed && t.selected) {
        expandGroup = g.id; // G4: the selected tab must be visible
      }
      if (!t.library && firstDoc) {
        firstDoc = false;
      }
      if (this.lockWidth && !t.library) {
        node.style.maxWidth = this.lockWidth + "px";
        node.classList.add("btabs-locked");
      }
      else {
        node.style.removeProperty("max-width");
        node.classList.remove("btabs-locked");
      }
      wanted.push(node);
      if (t.library) {
        wanted.push(this.sepNode());
      }
    }
    // The first visible element after the library tab gets the free space (right alignment)
    const firstAfterLib = wanted.find(n => n !== this.sep && !n.classList.contains("btabs-lib"));
    if (firstAfterLib && firstAfterLib.classList.contains("btabs-head")) {
      firstAfterLib.classList.add("btabs-first-doc");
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
      else if (node !== firstAfterLib) {
        node.classList.remove("btabs-first-doc");
      }
    }
    if (!this.spacer) {
      this.spacer = this.h("div", "btabs-spacer");
    }
    wanted.push(this.spacer);

    // Put the elements into the right order with as few moves as possible
    let ref = this.strip.firstChild;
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
    if (expandGroup) {
      this.SB.setTimeout(() => this.G.setCollapsed(expandGroup, false), 0);
    }
    if (groupsOn) {
      this.scheduleNormalize();
    }
  }

  sepNode() {
    if (!this.sep) {
      this.sep = this.h("div", "btabs-sep", { "aria-hidden": "true" });
    }
    return this.sep;
  }

  labelSettings() {
    const out = {};
    for (const k of ["titleFormat", "titleParts", "titleSeparator", "citationLength", "libPath", "libMode", "instantTooltip"]) {
      out[k] = this.SB.setting(k);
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
    if (this.SB.setting("libPath")) {
      const path = this.API.libraryPath(this.win);
      if (path && path.length) {
        return path;
      }
    }
    return [t.title];
  }

  /** What decides whether a tab element must be built again. */
  signature(t, settings) {
    return JSON.stringify([t.title, t.icon, t.isItemType, t.audioStatus, t.library, settings,
      t.library ? this.libPath : this.labelPieces(t, settings)]);
  }

  buildTab(t, settings, fixed) {
    const tab = this.h("div", "tab" + (t.library ? " btabs-lib" : ""), { "data-id": t.id, tabindex: "-1", draggable: t.library ? "false" : "true" });
    tab.btabsKey = fixed ? null : this.signature(t, settings);
    const icon = t.isItemType ? this.cssIcon("item-type", "tab-icon") : this.cssIcon(t.icon || "library", "tab-icon");
    if (t.isItemType && t.icon) {
      icon.dataset.itemType = t.icon;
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
    const text = this.h("span", "btabs-text");
    let plain;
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
      if (settings.libMode === "square") {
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
    if (!settings.instantTooltip && !(t.library && settings.libMode === "square" && this.SB.setting("libHoverExpand"))) {
      name.setAttribute("title", t.library ? plain : (t.title || plain || ""));
    }

    if (!t.library) {
      const close = this.h("div", "tab-close");
      close.append(this.cssIcon("x-8", "icon-16"));
      close.addEventListener("click", e => this.onClose(e, t.id));
      tab.append(close);
    }

    tab.addEventListener("mousedown", e => this.onMouseDown(e, t.id));
    tab.addEventListener("contextmenu", e => this.onContextMenu(e, t.id));
    tab.addEventListener("auxclick", (e) => {
      if (e.button === 1 && !t.library) {
        this.API.close(this.win, t.id);
      }
    });
    if (settings.instantTooltip && !(t.library && settings.libMode === "square" && this.SB.setting("libHoverExpand"))) {
      tab.addEventListener("mouseenter", () => this.showTip(tab, t));
      tab.addEventListener("mouseleave", () => this.hideTip());
    }
    if (!t.library) {
      tab.addEventListener("dragstart", e => this.onDragStart(e, t.id, tab));
      tab.addEventListener("dragend", () => this.onDragEnd());
    }
    return tab;
  }

  /** Group tab: name, count, surface and marker for the state (collapsed or expanded). */
  headNode(g, count) {
    const s = k => this.SB.setting(k);
    let head = this.heads.get(g.id);
    if (!head) {
      head = this.h("div", "btabs-head", { "data-group": g.id, role: "button", tabindex: "-1" });
      head.addEventListener("mousedown", (e) => {
        if (e.button === 0) {
          e.stopPropagation();
        }
      });
      head.addEventListener("click", (e) => {
        if (e.button === 0) {
          this.toggleGroup(g.id);
        }
      });
      head.addEventListener("dblclick", e => e.preventDefault()); // do not maximize the window
      head.addEventListener("contextmenu", (e) => {
        e.preventDefault();
        const { screenX, screenY } = e;
        this.win.setTimeout(() => this.SB.Menus.openGroupMenu(this, g.id, screenX, screenY), 0);
      });
      this.heads.set(g.id, head);
    }
    const group = this.G.get(g.id) || g;
    const surface = group.collapsed ? s("headCollapsedSurface") : s("headExpandedSurface");
    const marker = group.collapsed ? s("headCollapsedMarker") : s("headExpandedMarker");
    const color = this.G.colorOf(group);
    head.className = "btabs-head btabs-sf-" + surface + (group.collapsed ? " btabs-collapsed" : "");
    head.style.setProperty("--g", color);
    head.style.setProperty("--g-text", this.SB.textOn(color));
    head.setAttribute("aria-expanded", group.collapsed ? "false" : "true");
    const label = group.name + " · " + this.SB.S("pvTabs", { n: count });
    head.setAttribute("aria-label", label);
    head.setAttribute("title", label);
    head.replaceChildren();
    if (marker === "dot" || marker === "chip") {
      head.append(this.h("span", "btabs-mk btabs-mk-" + marker));
    }
    else if (marker === "edge") {
      head.append(this.h("span", "btabs-mk-edge"));
    }
    const name = this.h("span", "btabs-head-name");
    name.textContent = group.name;
    head.append(name);
    if (s("groupCount")) {
      if (s("groupCountPosition") === "badge") {
        const badge = this.h("span", "btabs-badge");
        badge.textContent = String(count);
        head.append(badge);
      }
      else {
        const c = this.h("span", "btabs-count");
        c.textContent = "· " + count;
        head.append(c);
      }
    }
    return head;
  }

  styleMember(node, g) {
    for (const c of [...node.classList]) {
      if (c.startsWith("btabs-mb-")) {
        node.classList.remove(c);
      }
    }
    node.querySelector(":scope > .btabs-mk-dot")?.remove();
    if (!g) {
      node.style.removeProperty("--g");
      return;
    }
    const style = this.SB.setting("memberStyle");
    node.style.setProperty("--g", this.G.colorOf(g));
    if (style === "dot") {
      node.insertBefore(this.h("span", "btabs-mk btabs-mk-dot"), node.firstChild);
    }
    else if (style !== "none") {
      node.classList.add("btabs-mb-" + style);
    }
  }

  /** After layout: fade for long names, scroll arrows. */
  afterLayout() {
    if (!this.strip || !this.strip.isConnected) {
      return;
    }
    for (const name of this.bar.querySelectorAll(".tab-name")) {
      name.classList.toggle("overflowing", name.scrollWidth > name.clientWidth + 1);
    }
    this.updateArrows();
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
  // Groups in the tab bar
  // -------------------------------------------------------------------

  toggleGroup(groupID) {
    const g = this.G.get(groupID);
    if (!g) {
      return;
    }
    if (!g.collapsed) {
      // The selected tab must stay visible: select a neighbor outside the group first
      const tabs = this.API.tabsForBar(this.win);
      const inGroup = t => t.key && g.members.includes(t.key);
      tabs.forEach(t => (t.key = t.library ? null : this.G.keyOf(t.itemID)));
      const sel = tabs.find(t => t.selected);
      if (sel && inGroup(sel)) {
        const idx = tabs.indexOf(sel);
        const after = tabs.slice(idx).find(t => !inGroup(t));
        const before = tabs.slice(0, idx).reverse().find(t => !inGroup(t));
        const next = after || before;
        if (next) {
          this.API.select(this.win, next.id);
        }
      }
    }
    this.G.setCollapsed(groupID, !g.collapsed);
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
    this.API.close(this.win, ids);
  }

  /**
   * The members of a group stand together in Zotero's order. If one stands
   * apart (e.g. after “Move Tab → To End”), move it behind the others; one
   * move per pass, Zotero's update starts the next pass.
   */
  scheduleNormalize() {
    if (this._normTimer) {
      return;
    }
    // Computed when it runs: a drop changes order and membership one after the other
    this._normTimer = this.SB.setTimeout(() => {
      this._normTimer = null;
      if (!this.strip || !this.SB.setting("groupsEnabled")) {
        return;
      }
      const move = this.normalizeStep();
      if (!move) {
        this.normalizing = 0;
        return;
      }
      if (++this.normalizing > 50) {
        this.SB.log("normalize: stopped after 50 moves");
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

  /** The first member that stands apart from its group, and where it belongs. */
  normalizeStep() {
    const tabs = this.API.tabsForBar(this.win);
    const runEnd = new Map();
    for (let i = 0; i < tabs.length; i++) {
      const t = tabs[i];
      const g = t.library ? null : this.G.groupOfKey(this.G.keyOf(t.itemID));
      if (!g) {
        continue;
      }
      if (!runEnd.has(g.id) || runEnd.get(g.id) === i - 1) {
        runEnd.set(g.id, i);
      }
      else {
        return { id: t.id, index: runEnd.get(g.id) + 1 };
      }
    }
    return null;
  }

  // -------------------------------------------------------------------
  // Tooltip without delay (T10)
  // -------------------------------------------------------------------
  showTip(tab, t) {
    this.hideTip();
    if (this.drag) {
      return;
    }
    const tip = this.h("div", "btabs-tip");
    const title = this.h("span", "btabs-tip-title");
    if (t.library) {
      title.textContent = (this.libPath || [t.title]).join(" › ");
      tip.append(title);
    }
    else {
      title.textContent = t.title;
      tip.append(title);
      const d = this.itemData(t);
      if (d) {
        const meta = [this.SB.Titles.authors(d, "long"), d.year, d.publication].filter(Boolean).join(" · ");
        if (meta) {
          const m = this.h("span", "btabs-tip-meta");
          m.textContent = meta;
          tip.append(m);
        }
      }
    }
    tip.style.left = "0px";
    tip.style.top = "0px";
    this.bar.append(tip);
    const r = tab.getBoundingClientRect();
    const tr = tip.getBoundingClientRect();
    const left = Math.max(4, Math.min(r.left, this.win.innerWidth - tr.width - 4));
    tip.style.left = left + "px";
    tip.style.top = (r.bottom + 4) + "px";
    this.tip = tip;
  }

  hideTip() {
    this.tip?.remove();
    this.tip = null;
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
    this.strip.addEventListener("scroll", () => this.updateArrows());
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
        this.dropLine.hidden = true;
      }
    });
    this.wrap.addEventListener("drop", e => this.onDrop(e));
    this._onResize = () => {
      if (this._resizeTimer) {
        this.win.clearTimeout(this._resizeTimer);
      }
      this._resizeTimer = this.win.setTimeout(() => this.afterLayout(), 150);
    };
    this.win.addEventListener("resize", this._onResize);
  }

  onMouseDown(e, id) {
    this.hideTip();
    // Middle and right button: closing and context menu, no selection
    if (e.button !== 0 || e.target.closest(".tab-close")) {
      return;
    }
    this.API.select(this.win, id);
    e.stopPropagation();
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
      const doc = [...this.strip.children].find(n => n.classList.contains("tab") && !n.classList.contains("btabs-lib") && n.offsetWidth);
      this.lockWidth = doc ? doc.offsetWidth : null;
    }
    this.API.close(this.win, id);
  }

  // --- Dragging: reorder, and in or out of groups ---------------------------

  onDragStart(e, id, tab) {
    this.hideTip();
    this.drag = { id };
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("application/x-btabs-tab", id);
    tab.classList.add("dragging");
  }

  onDragEnd() {
    this.drag = null;
    this.dropLine.hidden = true;
    for (const n of this.strip.querySelectorAll(".tab.dragging")) {
      n.classList.remove("dragging");
    }
    this.API.refocus(this.win);
  }

  /**
   * Index in Zotero's order before which the dragged tab lands, and the x
   * position of the line. Targets are the visible tabs and the group tabs;
   * a group tab stands for the first tab of its group.
   */
  dropTarget(clientX) {
    const ids = this.API.tabsForBar(this.win).map(t => t.id);
    const wrapRect = this.wrap.getBoundingClientRect();
    const targets = [];
    for (const node of this.strip.children) {
      if (node.hidden) {
        continue;
      }
      if (node.classList.contains("btabs-head")) {
        let first = node.nextElementSibling;
        while (first && !first.classList.contains("tab")) {
          first = first.nextElementSibling;
        }
        if (first) {
          targets.push({ node, id: first.dataset.id });
        }
      }
      else if (node.classList.contains("tab") && !node.classList.contains("btabs-lib")) {
        const prev = node.previousElementSibling;
        // Before the first tab of an expanded group: the line stands before the group tab
        targets.push({ node, id: node.dataset.id, lineNode: prev && prev.classList.contains("btabs-head") ? prev : node });
      }
    }
    for (const t of targets) {
      const r = t.node.getBoundingClientRect();
      if (clientX < r.left + r.width / 2) {
        const x = (t.lineNode || t.node).getBoundingClientRect().left;
        return { index: ids.indexOf(t.id), x: x - wrapRect.left - 2 };
      }
    }
    const last = targets[targets.length - 1];
    const r = last ? last.node.getBoundingClientRect() : wrapRect;
    return { index: ids.length, x: r.right - wrapRect.left + 2 };
  }

  onDragOver(e) {
    if (!this.drag) {
      return;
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
    const target = this.dropTarget(e.clientX);
    this.dropLine.style.insetInlineStart = Math.max(0, target.x) + "px";
    this.dropLine.hidden = false;
  }

  /**
   * Drop: move the tab in Zotero's order. Between two tabs of the same
   * expanded group it joins that group; anywhere else it leaves its group.
   */
  onDrop(e) {
    if (!this.drag) {
      return;
    }
    e.preventDefault();
    const target = this.dropTarget(e.clientX);
    const id = this.drag.id;
    this.dropLine.hidden = true;
    if (target.index < 1) {
      return;
    }
    const tabs = this.API.tabsForBar(this.win);
    const rest = tabs.filter(t => t.id !== id);
    const restIndex = tabs.slice(0, target.index).filter(t => t.id !== id).length;
    const left = rest[restIndex - 1];
    const right = rest[restIndex];
    const groupOfTab = t => (t && !t.library ? this.G.groupOfKey(this.G.keyOf(t.itemID)) : null);
    const gl = groupOfTab(left);
    const gr = groupOfTab(right);
    const dragged = tabs.find(t => t.id === id);
    const current = groupOfTab(dragged);
    let join = gl && gr && gl.id === gr.id && !gl.collapsed ? gl.id : null;
    // At the edge of its own group a tab stays in it; further away it leaves
    if (!join && current && ((gl && gl.id === current.id) || (gr && gr.id === current.id))) {
      join = current.id;
    }
    try {
      this.API.move(this.win, id, target.index);
    }
    catch (err) {
      this.SB.logError(err);
    }
    if (this.SB.setting("groupsEnabled") && dragged) {
      this.G.place(this.G.keyOf(dragged.itemID), join);
    }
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
    // Closed tabs leave their groups (not while Zotero shuts down)
    this._unlistenTabs = this.SB.TabsAPI.onTabEvent((event) => {
      if (event === "close") {
        this.SB.setTimeout(() => this.prune(), 0);
      }
    });
    // After the start: groups whose documents are no longer open disappear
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
  IGNORED: ["uiTab", "recentColors", "conflictDismissed", "conflictWarned", "undoSteps"],

  onSettings(key) {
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
