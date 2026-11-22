/* Better Tabs – the tab bar (roadmap F3, T1–T7)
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
    this.nodes = new Map(); // tab id → element in the strip
    this.lockWidth = null; // widths are kept while closing several tabs
    this.errors = 0;
    this.drag = null;
    this.lastSelected = null;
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
    this.observer?.disconnect();
    this.observer = null;
    if (this._onResize) {
      this.win.removeEventListener("resize", this._onResize);
    }
    this.bar?.remove();
    this.style?.remove();
    this.container?.classList.remove("btabs-active", "btabs-two-lines");
    this.nodes.clear();
    this.SB.log("tab bar unmounted");
  }

  arrow(cls, l10nID, direction) {
    const box = this.h("div", cls);
    const button = this.h("button", null, { "data-l10n-id": l10nID });
    button.append(this.cssIcon("chevron-tabs", "icon-20"));
    button.addEventListener("click", () => this.strip.scrollBy({ left: 222 * direction * (Zotero.rtl ? -1 : 1), behavior: "smooth" }));
    button.addEventListener("dblclick", e => e.preventDefault()); // do not maximize the window
    box.append(button);
    return box;
  }

  // -------------------------------------------------------------------
  // Settings
  // -------------------------------------------------------------------
  /** Settings that change the look; called on mount and after every change. */
  applySettings() {
    const s = (k) => this.SB.setting(k);
    this.style.textContent = this.css();
    const bar = this.bar;
    bar.classList.toggle("btabs-noicon", !s("showIcon"));
    bar.classList.toggle("btabs-two", !!s("twoLines"));
    bar.classList.toggle("btabs-end", s("tabAlign") === "end");
    bar.classList.toggle("btabs-sep-lib", !!s("separatorLibrary"));
    bar.dataset.marquee = s("marquee");
    this.container.classList.toggle("btabs-two-lines", !!s("twoLines"));
    this.renderTools();
    this.render(true);
  }

  css() {
    const min = this.SB.setting("tabMinWidth");
    const max = this.SB.setting("tabMaxWidth");
    return `
#tab-bar-container.btabs-active > :not(.btabs-bar) { display: none !important; }
#tab-bar-container.btabs-two-lines { min-height: 48px; }
.btabs-bar { display: flex; flex-grow: 1; min-width: 0; }
.btabs-inner { flex: 1; min-width: 0; }
.btabs-fixed { display: none; padding: 4px 8px 4px 0; }
.btabs-fixed .tab { max-width: 100px; }
.btabs-inner.scrollable .btabs-fixed { display: flex; }
.btabs-inner.scrollable .btabs-strip > .btabs-lib { display: none; }
.btabs-wrap { position: relative; flex-grow: 1; min-width: 0; }
.btabs-strip { display: flex; align-items: center; position: absolute; inset: 0; overflow: hidden; padding: 4px 1px;
  column-gap: 4px; -moz-window-dragging: drag; scroll-padding: 2px; }
.btabs-strip > .tab:not(.btabs-lib) { min-width: ${min}px; max-width: ${max}px; flex: 1 1 ${max}px; }
.btabs-strip > .tab.btabs-locked { flex-grow: 0; }
.btabs-strip > .btabs-spacer { flex: none; height: 1px; }
.btabs-bar .tab.dragging { opacity: .45; }
.btabs-bar .tab .tab-name > .btabs-text { display: inline; }
/* T3: icon */
.btabs-noicon .btabs-strip > .tab:not(.btabs-lib) .tab-icon { display: none; }
.btabs-noicon .btabs-strip > .tab:not(.btabs-lib) .tab-name { margin-inline-start: 0; }
/* T4: two lines */
.btabs-two .btabs-strip > .tab:not(.btabs-lib) { height: 40px; }
.btabs-two .btabs-strip > .tab:not(.btabs-lib) .tab-name { white-space: normal; display: -webkit-box; -webkit-box-orient: vertical;
  -webkit-line-clamp: 2; line-height: 15px; font-size: .95em; }
.btabs-two .btabs-strip > .tab:not(.btabs-lib) .tab-name.overflowing { mask-image: none; }
/* T5: running text */
.btabs-bar[data-marquee="hover"] .tab:hover .tab-name.overflowing,
.btabs-bar[data-marquee="always"] .tab .tab-name.overflowing { mask-image: none; text-overflow: clip; }
.btabs-bar[data-marquee="hover"] .tab:hover .tab-name.overflowing > .btabs-text,
.btabs-bar[data-marquee="always"] .tab .tab-name.overflowing > .btabs-text { display: inline-block; animation: btabs-marquee var(--btabs-dur, 8s) linear infinite; }
.btabs-two[data-marquee] .tab .tab-name > .btabs-text { animation: none !important; display: inline !important; }
@keyframes btabs-marquee { 0%, 15% { transform: translateX(0); } 85%, 100% { transform: translateX(var(--btabs-shift, 0px)); } }
@media (prefers-reduced-motion: reduce) { .btabs-bar .tab .tab-name > .btabs-text { animation: none !important; } }
/* T6: right aligned (the library tab stays on the left) */
.btabs-end .btabs-strip > .btabs-first-doc { margin-inline-start: auto; }
/* T7: line between the library tab and the documents */
.btabs-sep { display: none; flex: none; width: 1px; height: 16px; background: var(--fill-quarternary, rgba(0,0,0,.2)); }
.btabs-sep-lib .btabs-sep { display: block; }
.btabs-inner.scrollable .btabs-strip > .btabs-sep { display: none; }
/* Drop line while dragging: a line with a small wedge in the accent color */
.btabs-drop { position: absolute; top: 5px; bottom: 5px; width: 2px; margin-inline-start: -1px; border-radius: 1px; pointer-events: none;
  background: var(--accent-blue, #4072e5); box-shadow: 0 0 6px var(--accent-blue, #4072e5); z-index: 3; }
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
    const wanted = [];
    const seen = new Set();
    let firstDoc = true;

    // Library tab twice, as in Zotero: in the strip and fixed while the strip scrolls
    const lib = tabs.find(t => t.library);
    this.fixed.replaceChildren();
    if (lib) {
      this.fixed.append(this.buildTab(lib, settings, true));
    }

    for (const t of tabs) {
      seen.add(t.id);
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
      node.classList.toggle("btabs-first-doc", !t.library && firstDoc);
      if (!t.library) {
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
    for (const [id, node] of this.nodes) {
      if (!seen.has(id)) {
        node.remove();
        this.nodes.delete(id);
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
      node && node.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "nearest" });
    }
    this.lastSelected = selected ? selected.id : null;
    this.win.requestAnimationFrame(() => this.afterLayout());
  }

  sepNode() {
    if (!this.sep) {
      this.sep = this.h("div", "btabs-sep", { "aria-hidden": "true" });
    }
    return this.sep;
  }

  labelSettings() {
    const out = {};
    for (const k of ["titleFormat", "titleParts", "titleSeparator", "citationForm"]) {
      out[k] = this.SB.setting(k);
    }
    return out;
  }

  /** Text of a tab after the label setting (T1); null keeps Zotero's title with its markup. */
  labelText(t, settings) {
    if (t.library || settings.titleFormat === "zotero" || !t.itemID) {
      return null;
    }
    try {
      const item = Zotero.Items.get(t.itemID);
      const data = item && this.SB.Titles.fromItem(item);
      const text = data ? this.SB.Titles.format(data, t.title, settings) : null;
      return text || null;
    }
    catch (e) {
      return null;
    }
  }

  /** What decides whether a tab element must be built again. */
  signature(t, settings) {
    return JSON.stringify([t.title, t.icon, t.isItemType, t.audioStatus, t.library, settings, this.labelText(t, settings)]);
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
    const custom = this.labelText(t, settings);
    let plain;
    if (custom !== null) {
      text.textContent = custom;
      plain = custom;
    }
    else if (t.renderTitle) {
      plain = this.API.renderTitle(t.title, text);
    }
    else {
      text.textContent = t.title;
      plain = t.title;
    }
    name.setAttribute("title", plain || "");
    name.append(text);
    tab.append(name);

    const close = this.h("div", "tab-close");
    close.append(this.cssIcon("x-8", "icon-16"));
    close.addEventListener("click", e => this.onClose(e, t.id));
    tab.append(close);

    tab.addEventListener("mousedown", e => this.onMouseDown(e, t.id));
    tab.addEventListener("contextmenu", e => this.onContextMenu(e, t.id));
    tab.addEventListener("auxclick", (e) => {
      if (e.button === 1 && !t.library) {
        this.API.close(this.win, t.id);
      }
    });
    if (!t.library) {
      tab.addEventListener("dragstart", e => this.onDragStart(e, t.id, tab));
      tab.addEventListener("dragend", () => this.onDragEnd());
    }
    return tab;
  }

  /** After layout: fade for long names, running text, scroll arrows. */
  afterLayout() {
    if (!this.strip || !this.strip.isConnected) {
      return;
    }
    for (const name of this.bar.querySelectorAll(".tab-name")) {
      const over = name.scrollWidth > name.clientWidth + 1;
      name.classList.toggle("overflowing", over);
      const text = name.firstElementChild;
      if (text && over) {
        const shift = name.clientWidth - text.scrollWidth - 8;
        text.style.setProperty("--btabs-shift", Math.min(0, shift) + "px");
        text.style.setProperty("--btabs-dur", Math.max(5, Math.min(20, Math.abs(shift) / 25)) + "s");
      }
    }
    this.updateArrows();
  }

  updateArrows() {
    if (this.lockWidth) {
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
  // Mouse and keyboard
  // -------------------------------------------------------------------
  listen() {
    this.strip.addEventListener("scroll", () => this.updateArrows());
    this.inner.addEventListener("wheel", (e) => {
      let x = e.deltaX || e.deltaY;
      if (x && e.deltaMode) {
        x *= e.deltaMode === 1 ? 20 : 400;
      }
      this.win.requestAnimationFrame(() => {
        this.strip.scrollLeft += x;
      });
    });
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
      clearTimeout(this._resizeTimer);
      this._resizeTimer = this.win.setTimeout(() => this.afterLayout(), 150);
    };
    this.win.addEventListener("resize", this._onResize);
  }

  onMouseDown(e, id) {
    // Middle and right button: closing and context menu, no selection
    if (e.button !== 0 || e.target.closest(".tab-close")) {
      return;
    }
    this.API.select(this.win, id);
    e.stopPropagation();
  }

  onContextMenu(e, id) {
    e.preventDefault();
    const { screenX, screenY } = e;
    // The popup closes at once without the delay (as in Zotero)
    this.win.setTimeout(() => this.API.openMenu(this.win, screenX, screenY, id), 0);
  }

  onClose(e, id) {
    e.stopPropagation();
    // Keep the widths while closing, so that the next “×” ends up under the pointer
    if (!this.lockWidth) {
      const doc = [...this.strip.children].find(n => n.classList.contains("tab") && !n.classList.contains("btabs-lib") && n.offsetWidth);
      this.lockWidth = doc ? doc.offsetWidth : null;
    }
    this.API.close(this.win, id);
  }

  // --- Dragging (reorder; groups follow in G3) ---------------------------

  onDragStart(e, id, tab) {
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

  /** Index in Zotero's order before which the dragged tab lands, and the x position of the line. */
  dropTarget(clientX) {
    const docs = [...this.strip.children].filter(n => n.classList.contains("tab") && !n.classList.contains("btabs-lib"));
    const ids = this.API.tabsForBar(this.win).map(t => t.id);
    const wrapRect = this.wrap.getBoundingClientRect();
    for (const node of docs) {
      const r = node.getBoundingClientRect();
      if (clientX < r.left + r.width / 2) {
        return { index: ids.indexOf(node.dataset.id), x: r.left - wrapRect.left - 2 };
      }
    }
    const last = docs[docs.length - 1];
    const r = last ? last.getBoundingClientRect() : wrapRect;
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

  onDrop(e) {
    if (!this.drag) {
      return;
    }
    e.preventDefault();
    const target = this.dropTarget(e.clientX);
    const id = this.drag.id;
    this.dropLine.hidden = true;
    if (target.index >= 1) {
      try {
        this.API.move(this.win, id, target.index);
      }
      catch (err) {
        this.SB.logError(err);
      }
    }
  }
};

/**
 * One tab bar per main window; follows the setting “Use the tab bar of
 * Better Tabs” and the other visual settings.
 */
BetterTabs.TabBars = {
  bars: new Map(), // window → TabBar
  restorers: new Map(), // window → { button, style }: button that turns the bar on again

  get SB() {
    return BetterTabs;
  },

  init() {
    this._unlisten = this.SB.Store.onChange((what, key) => {
      if (what === "settings") {
        this.onSettings(key);
      }
    });
  },

  shutdown() {
    this._unlisten && this._unlisten();
    for (const win of [...this.bars.keys()]) {
      this.remove(win);
    }
    for (const win of [...this.restorers.keys()]) {
      this.hideRestore(win);
    }
  },

  /** A main window opened: our tab bar, or, while it is off, the button that turns it on. */
  attach(win) {
    if (this.SB.setting("customTabBar")) {
      this.add(win);
    }
    else {
      this.showRestore(win);
    }
  },

  detach(win) {
    this.remove(win);
    this.hideRestore(win);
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
  IGNORED: ["uiTab", "recentColors", "conflictDismissed", "conflictWarned"],

  onSettings(key) {
    if (this.IGNORED.includes(key)) {
      return;
    }
    if (key === "customTabBar" || key === "emergencyButton" || key === "language" || key === null) {
      const on = this.SB.setting("customTabBar");
      for (const win of this.windows()) {
        this.hideRestore(win);
        if (on) {
          this.add(win);
        }
        else {
          this.remove(win);
          this.showRestore(win);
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
   * repeated errors). The setting stays off until it is turned on again.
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
      for (const win of this.windows()) {
        this.showRestore(win);
      }
    }
    this.SB.notify(this.SB.S(reasonKey || (this.SB.setting("emergencyButton") ? "tbSwitchedOff" : "tbSwitchedOffNoButton")));
  },

  /** Turn the tab bar of Better Tabs on again (button in Zotero's toolbar). */
  async switchOn() {
    try {
      await this.SB.Store.setSetting("customTabBar", true);
    }
    catch (e) {
      this.SB.logError(e);
    }
  },

  /**
   * While Zotero's own tab bar is active: a button with the power symbol in
   * Zotero's toolbar next to “List all tabs” that turns the tab bar of
   * Better Tabs on again. Shown together with the button in our tab bar
   * (setting “emergencyButton”), so the switch works in both directions.
   */
  showRestore(win) {
    if (!win || win.closed || this.restorers.has(win) || !this.SB.setting("emergencyButton")) {
      return;
    }
    const doc = win.document;
    const toolbar = doc.getElementById("zotero-tabs-toolbar");
    if (!toolbar) {
      return;
    }
    const HTML = "http://www.w3.org/1999/xhtml";
    const style = doc.createElementNS(HTML, "style");
    style.id = "btabs-restore-style";
    style.textContent = `
.btabs-restore { appearance: none; -moz-appearance: none; display: flex; align-items: center; justify-content: center; width: 28px; height: 28px;
  margin: 0 2px; padding: 0; border: 0; border-radius: 5px; background: transparent; color: var(--fill-secondary); -moz-window-dragging: no-drag; }
.btabs-restore:hover { background-color: var(--fill-quinary); color: var(--accent-blue); }
.btabs-restore:active { background-color: var(--fill-quarternary); }
.btabs-restore:focus-visible { outline: var(--focus-border, 2px solid var(--accent-blue)); outline-offset: -2px; }`;
    doc.documentElement.append(style);
    const label = this.SB.S("tbRestoreTip");
    const button = doc.createElementNS(HTML, "button");
    button.className = "btabs-restore";
    button.id = "btabs-restore";
    button.setAttribute("title", label);
    button.setAttribute("aria-label", label);
    button.append(this.SB.Icons.make(doc, "power", 16));
    button.addEventListener("click", () => this.switchOn());
    toolbar.insertBefore(button, doc.getElementById("zotero-tb-tabs-menu") || toolbar.firstChild);
    this.restorers.set(win, { button, style });
  },

  hideRestore(win) {
    const r = this.restorers.get(win);
    if (r) {
      r.button.remove();
      r.style.remove();
      this.restorers.delete(win);
    }
  },
};
