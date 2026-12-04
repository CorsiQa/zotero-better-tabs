/* Better Tabs – live preview of the tab bar in the settings (WYSIWYG)
 *
 * The preview is built from the same elements and the same CSS as the real
 * tab bar (content/tabbar.js, content/marks.js): same classes, same rules,
 * Zotero's tab shape and the gray background of Zotero's tab bar. Only the
 * rules that Zotero itself gives its tabs in the main window are repeated
 * here (ZOTERO_CSS), in a CSS layer below the rules of Better Tabs, as in
 * the main window. It shows sample documents, pinned tabs, a collapsed and
 * an expanded group; hovering the collapsed group opens its vertical list.
 * It does not touch Zotero's real tab bar.
 */

/* global BetterTabs */

BetterTabs.Preview = class {
  /** pane: the PaneController. */
  constructor(pane) {
    this.pane = pane;
    this.el = pane.h("div", { class: "btabs-pv-wrap" });
    // Groups of the preview that are collapsed (a click on a group tab changes it, as in the tab bar);
    // kept by the settings window, so that a new drawing of the page keeps them
    this.collapsed = pane.pvCollapsed || (pane.pvCollapsed = new Set(["pv1"]));
    this.update();
  }

  isConnected() {
    return this.el.isConnected;
  }

  /** Sample documents (classic papers of several fields). */
  get DOCS() {
    return {
      kt: { title: "Prospect Theory: An Analysis of Decision under Risk", year: "1979", publication: "Econometrica", creators: [{ lastName: "Kahneman" }, { lastName: "Tversky" }] },
      wc: { title: "Molecular Structure of Nucleic Acids", year: "1953", publication: "Nature", creators: [{ lastName: "Watson" }, { lastName: "Crick" }] },
      gr: { title: "The Strength of Weak Ties", year: "1973", publication: "American Journal of Sociology", creators: [{ lastName: "Granovetter" }] },
      ba: { title: "Firm Resources and Sustained Competitive Advantage", year: "1991", publication: "Journal of Management", creators: [{ lastName: "Barney" }] },
      va: { title: "Attention Is All You Need", year: "2017", publication: "Advances in Neural Information Processing Systems", creators: [{ lastName: "Vaswani" }, { lastName: "Shazeer" }, { lastName: "Parmar" }] },
      ei: { title: "Building Theories from Case Study Research", year: "1989", publication: "Academy of Management Review", creators: [{ lastName: "Eisenhardt" }] },
      ar: { title: "Market for “Lemons”: Quality Uncertainty and the Market Mechanism", shortTitle: "The Market for Lemons", year: "1970", publication: "Quarterly Journal of Economics", creators: [{ lastName: "Akerlof" }] },
      co: { title: "The Nature of the Firm", year: "1937", publication: "Economica", creators: [{ lastName: "Coase" }] },
      sh: { title: "A Mathematical Theory of Communication", year: "1948", publication: "Bell System Technical Journal", creators: [{ lastName: "Shannon" }] },
    };
  }

  /**
   * What Zotero gives its tab bar and tabs in the main window
   * (scss/components/_tabBar.scss), for the settings window.
   */
  static ZOTERO_CSS(scope) {
    return `@layer btabs-zotero {
${scope} { display: flex; position: relative; box-sizing: border-box; background: var(--material-tabbar, #f2f2f2); border-radius: 6px;
  border: 1px solid var(--btabs-line, rgba(0,0,0,.1)); color: var(--fill-primary, #1a1a1a); font: message-box; -moz-window-dragging: no-drag; }
${scope} > .btabs-tabbar { flex-grow: 1; min-width: 0; }
${scope} .tab-bar-inner-container { display: flex; }
${scope} .tab { box-sizing: border-box; max-width: 200px; flex: 1 1 200px; position: relative; color: var(--fill-primary); text-align: center; min-width: 100px;
  height: 28px; line-height: 16px; padding-inline-end: 22px; padding-inline-start: 6px; display: flex; align-items: center; border-radius: 5px;
  transition: background-color .1s ease-out; cursor: default; }
${scope} .tab.selected { background: var(--material-button, #fff); box-shadow: ${BetterTabs.Marks.SEL}; }
${scope} .tab:not(.selected):hover { background-color: var(--fill-quinary, rgba(0,0,0,.05)); }
${scope} .tab:first-child { padding: 6px; }
${scope} .tab:first-child .tab-close { display: none; }
${scope} .tab .tab-name { flex: 1 1 100%; line-height: 1.38461538em; margin-inline-start: 4px; overflow: hidden; text-align: start; white-space: nowrap; }
${scope} .tab .tab-name.overflowing { mask-image: linear-gradient(to left, transparent 0px, var(--fill-primary, #000) 20px); }
${scope} .tab .tab-icon { flex: 0 0 16px; height: 16px; }
${scope} .tab .tab-close { position: absolute; inset-inline-end: 6px; width: 16px; height: 16px; text-align: center; line-height: 16px; border-radius: 3px;
  transition: background-color .1s ease-out; }
${scope} .tab .tab-close:hover { background-color: var(--fill-quinary, rgba(0,0,0,.05)); }
${scope} .tab .tab-close > .btabs-pv-x { display: block; width: 16px; height: 16px; fill: var(--fill-secondary, #666); -moz-context-properties: fill, fill-opacity;
  background: url("chrome://zotero/skin/16/universal/x-8.svg") center no-repeat; }
}`;
  }

  /** The rules of the real tab bar for the current settings (as in the main window). */
  static barCSS() {
    const fake = Object.create(BetterTabs.TabBar.prototype);
    fake.SB = BetterTabs;
    return fake.css();
  }

  /** One stylesheet per settings window, renewed with every change. */
  applyStyle() {
    const doc = this.pane.doc;
    let style = doc.getElementById("btabs-pv-barstyle");
    if (!style) {
      style = doc.createElementNS("http://www.w3.org/1999/xhtml", "style");
      style.id = "btabs-pv-barstyle";
      doc.documentElement.append(style);
    }
    let css;
    try {
      css = BetterTabs.Preview.barCSS();
    }
    catch (e) {
      BetterTabs.logError(e);
      css = "";
    }
    // The rules of the tab bar apply only inside the preview (CSS nesting), so that
    // they never reach elements of the settings page with the same class names
    const text = BetterTabs.Preview.ZOTERO_CSS("#btabs-root .btabs-pvframe") + "\n#btabs-root .btabs-pvframe {\n" + css + "\n}\n" + `
/* Zotero's icons in the preview (the real bar uses Zotero's CSS icons) */
.btabs-pvframe .btabs-pv-zicon { display: block; width: 16px; height: 16px; background: center / 16px 16px no-repeat; -moz-context-properties: fill, fill-opacity; fill: var(--fill-secondary); }
.btabs-pvframe .btabs-pv-z-pdf { background-image: url("chrome://zotero/skin/item-type/16/light/attachment-pdf.svg"); }
.btabs-pvframe .btabs-pv-z-collection { background-image: url("chrome://zotero/skin/collection-tree/16/light/collection.svg"); }
.btabs-pvframe .btabs-pv-z-article { background-image: url("chrome://zotero/skin/item-type/16/light/journal-article.svg"); }
/* Color of the icons (setting): the library icon recolored as in the tab bar */
.btabs-pvframe .btabs-tabbar:not([data-icon-color="zotero"]) .btabs-lib .btabs-pv-z-collection { background: var(--btabs-icon-color) !important;
  mask: url("chrome://zotero/skin/collection-tree/16/light/collection.svg") center / contain no-repeat; }
/* Without the shadow of the selected tab (setting) */
.btabs-pvframe .btabs-tabbar.btabs-nosel { --btabs-sel: 0 0 transparent; }
.btabs-pvframe .btabs-tabbar.btabs-nosel:not(.btabs-frame) .tab.selected:not([class*='btabs-st-']) { box-shadow: none; }
/* Space before the library tab as in Zotero's tab bar */
#btabs-root .btabs-pvframe .btabs-fixed { padding-inline-start: 6px; }
@media (prefers-color-scheme: dark) {
  .btabs-pvframe .btabs-pv-z-article { background-image: url("chrome://zotero/skin/item-type/16/dark/journal-article.svg"); }
  .btabs-pvframe .btabs-pv-z-pdf { background-image: url("chrome://zotero/skin/item-type/16/dark/attachment-pdf.svg"); }
  .btabs-pvframe .btabs-pv-z-collection { background-image: url("chrome://zotero/skin/collection-tree/16/dark/collection.svg"); }
}
#btabs-root .btabs-pvframe .btabs-pop { position: absolute; }
`;
    if (style.textContent !== text) {
      style.textContent = text;
    }
  }

  settings() {
    const SB = BetterTabs;
    const out = {};
    for (const key of Object.keys(SB.SCHEMA)) {
      out[key] = SB.setting(key);
    }
    return out;
  }

  /** A stand-in for the tab bar, so that the preview can use its drawing methods. */
  fakeBar(barEl) {
    const fake = Object.create(BetterTabs.TabBar.prototype);
    fake.SB = BetterTabs;
    fake.G = BetterTabs.Groups;
    fake.doc = this.pane.doc;
    fake.bar = barEl;
    return fake;
  }

  update() {
    // A value under the pointer in a list of the settings is drawn as if it were chosen (design system, preview pattern);
    // only while this preview draws, the real tab bar keeps the stored values
    BetterTabs.previewValues = this.pane.previewValues || null;
    try {
      this.draw();
    }
    finally {
      BetterTabs.previewValues = null;
    }
  }

  draw() {
    const s = this.settings();
    this.s = s;
    this.colors = BetterTabs.palette(s.groupPalette).colors;
    this.applyStyle();
    this.closePop();
    const frame = this.renderBar(s);
    this.el.replaceChildren(frame);
    this.bindTargets(frame);
    const values = this.pane.previewValues || null;
    this.pane.win.requestAnimationFrame(() => {
      BetterTabs.previewValues = values;
      try {
        this.afterLayout();
      }
      finally {
        BetterTabs.previewValues = null;
      }
    });
  }

  /** Mark an element with the cards that change it ("tab:titleKey"). */
  target(el, ...targets) {
    el.dataset.targets = targets.join("|");
    return el;
  }

  /** Hover: which cards change the element; click: go to the first one. */
  bindTargets(root) {
    const p = this.pane;
    for (const el of root.querySelectorAll("[data-targets]")) {
      const targets = el.dataset.targets.split("|");
      const toggle = el.dataset.toggle;
      el.classList.add("btabs-pv-target");
      el.addEventListener("mouseenter", (e) => {
        e.stopPropagation();
        p.showPvTip(el, targets, toggle ? "pvTipToggle" : "pvTipClick");
      });
      el.addEventListener("mouseleave", () => p.hidePvTip());
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        if (toggle) {
          // As in the tab bar: a click on a group tab collapses or expands the group
          p.hidePvTip();
          this.toggleGroup(toggle);
          return;
        }
        const [tab, path] = targets[0].split(":");
        p.goToCard(tab, path.split(">")[0]);
      });
    }
  }

  animationsOn() {
    return BetterTabs.motionAllowed(this.pane.win);
  }

  /** Collapse or expand a group of the preview with the animation of the tab bar. */
  toggleGroup(id) {
    if (this.animating) {
      return;
    }
    const TB = BetterTabs.TabBar;
    const duration = this.s.animationDuration;
    const collapse = !this.collapsed.has(id);
    this.closePop();
    // As in the tab bar, the list opens only when the pointer comes back to the group tab
    this.justToggled = id;
    if (collapse) {
      this.collapsed.add(id);
    }
    else {
      this.collapsed.delete(id);
    }
    if (!this.animationsOn()) {
      this.update();
      return;
    }
    if (collapse) {
      const nodes = this.members.filter(m => m.group.id === id).map(m => m.el);
      this.animating = true;
      for (const span of this.strip.querySelectorAll(".btabs-span")) {
        span.remove();
      }
      TB.fold(nodes, true, duration).then(() => {
        this.animating = false;
        this.update();
      });
      return;
    }
    this.update();
    const nodes = this.members.filter(m => m.group.id === id).map(m => m.el);
    this.animating = true;
    TB.fold(nodes, false, duration).then(() => {
      this.animating = false;
      this.afterLayout();
    });
  }

  // --- Pieces ------------------------------------------------------------

  h(tag, cls, text) {
    const el = this.pane.h(tag, cls ? { class: cls } : {});
    if (text !== undefined) {
      el.textContent = text;
    }
    return el;
  }

  /** Zotero's own icon: kind "pdf" or "collection". */
  zicon(kind, cls = "tab-icon") {
    if (kind === "pdf" && this.s.tabIcon === "itemType") {
      kind = "article"; // icon of the item type (journal article) instead of the file type
    }
    return this.pane.h("span", { class: cls + " btabs-pv-zicon btabs-pv-z-" + kind, "aria-hidden": "true" });
  }

  /** A group of the preview (slot of the palette, name). */
  group(slot, name, docs) {
    const id = "pv" + slot;
    return { id, color: slot, name, collapsed: this.collapsed.has(id), docs };
  }

  /** A document tab as in the real bar. */
  tab(doc, { selected = false, pinned = false, group = null, first = false, last = false, inner = false } = {}) {
    const s = this.s;
    const el = this.h("div", "tab" + (selected ? " selected" : "") + (pinned ? " btabs-pin" : ""));
    let icon;
    if (group && s.memberStyle === "icon" && s.groupsEnabled && !pinned) {
      icon = BetterTabs.Icons.make(this.pane.doc, "documentFilled", 16);
      icon.setAttribute("class", "tab-icon btabs-tint-icon");
    }
    else if (pinned && s.tabIcon === "none") {
      icon = this.h("span", "tab-icon btabs-pin-ph");
    }
    else {
      icon = this.zicon("pdf");
    }
    el.append(icon);
    const name = this.h("div", "tab-name");
    const text = this.h("span", "btabs-tab-text");
    const pieces = BetterTabs.Titles.pieces(doc, doc.title, s);
    if (pieces) {
      BetterTabs.Titles.fill(text, pieces);
    }
    else {
      text.textContent = doc.title;
    }
    name.append(text);
    el.append(name);
    if (pinned) {
      const pop = this.h("div", "btabs-libpop btabs-pinpop");
      pop.append(icon.cloneNode(true), this.h("span", "btabs-libpop-text", text.textContent));
      el.append(pop);
    }
    const close = this.h("div", "tab-close");
    close.append(this.h("span", "btabs-pv-x"));
    el.append(close);
    // T14: reading progress with a sample position per document
    if (s.readingProgress) {
      const n = [...String(doc.title || "")].reduce((x, c) => (x * 31 + c.charCodeAt(0)) % 997, 7);
      const p = 0.15 + (n % 70) / 100;
      BetterTabs.Progress.place((tag, cls) => this.h(tag, cls), el, BetterTabs.Progress.look(k => s[k]), { p, a: Math.max(0, p - 0.08), b: Math.min(1, p + 0.04) });
    }
    if (group) {
      this.bar.styleMember(el, group, { first, last, inner, style: s.memberStyle });
      this.members.push({ el, group });
    }
    // Every card whose settings change this tab (in the order of relevance); “card>subsection” names a part of a card
    if (pinned) {
      this.target(el, "tabs:secPinned", "tabs:secLabels", "tabs:secLayout", "popups:secTooltip", "general:secTiming");
    }
    else if (group) {
      // A tab leads to the settings of tabs, its group tab to the look of the group
      this.target(el, "tabs:secLabels", "groups:secGroupLook", "tabs:secShape", "popups:secTooltip");
    }
    else {
      this.target(el, "tabs:secLabels", "tabs:secShape", "tabs:secLayout", "popups:secTooltip");
    }
    if (s.readingProgress) {
      el.dataset.targets += "|tabs:secProgress";
    }
    return el;
  }

  /** The tab of a group, drawn by the tab bar's own method for its style. */
  head(group, count) {
    const s = this.s;
    const el = this.h("div", "btabs-head" + (group.collapsed ? " btabs-collapsed" : ""));
    el.style.setProperty("--g", BetterTabs.Groups.colorOf(group));
    el.style.setProperty("--g-text", BetterTabs.textOn(BetterTabs.Groups.colorOf(group)));
    el.append(this.h("span", "btabs-head-name", group.name));
    this.bar.appendCount(el, count);
    this.bar.decorateHead(el, group, BetterTabs.Marks.headStyle(k => s[k], group.collapsed));
    this.target(el, "groups:secGroupLook", "groups:secGroupLook>secGroupColors", "groups:secGroupLook>secGroupCount",
      "groups:secGroupLook>subGroupIcon", "groups:secGroupBehavior", "popups:secPopout", "general:secTiming");
    this.heads.push({ el, group });
    return el;
  }

  /** A pinned group: square (group icon, initial or nothing) or with its name. */
  pinnedGroup(group, count) {
    const s = this.s;
    const square = s.pinnedGroupShape === "square";
    const iconOff = s.groupIcon === "off";
    // Group icon “Off”: the square with “Icon” stays empty (as in the tab bar)
    const iconKind = s.pinGroupIcon === "folder" && iconOff ? "none" : s.pinGroupIcon;
    const el = this.h("div", "btabs-head btabs-pin-group btabs-collapsed" + (square ? " btabs-pin-square" : ""));
    const color = BetterTabs.Groups.colorOf(group);
    el.style.setProperty("--g", color);
    el.style.setProperty("--g-text", BetterTabs.textOn(color));
    let style = BetterTabs.Marks.headStyle(k => s[k], true);
    if (square && iconKind === "none" && ["dot", "square", "icon", "tintText", "none"].includes(style)) {
      style = "border";
    }
    if (square) {
      if (iconKind === "folder") {
        const f = BetterTabs.Icons.group(this.pane.doc, 16, s.groupIcon);
        f.setAttribute("class", "btabs-pin-folder");
        el.append(f);
      }
      else if (iconKind === "initial") {
        el.append(this.h("span", "btabs-pin-initial", group.name.slice(0, 1).toUpperCase()));
      }
      else if (iconKind === "count") {
        el.append(this.h("span", "btabs-pin-initial btabs-pin-num", String(count)));
      }
      const pop = this.h("div", "btabs-libpop btabs-pinpop");
      if (!iconOff) {
        const f = BetterTabs.Icons.group(this.pane.doc, 16, s.groupIcon);
        f.setAttribute("class", "btabs-pin-folder");
        pop.append(f);
      }
      pop.append(this.h("span", "btabs-libpop-text", group.name));
      s.pinUnfoldCount && !(s.groupCount === "badge") && pop.append(this.h("span", "btabs-count", "· " + count));
      el.append(pop);
      if (s.groupCount === "badge") {
        el.append(this.h("span", "btabs-count-badge", String(count)));
      }
    }
    else {
      el.append(this.h("span", "btabs-head-name", group.name));
      this.bar.appendCount(el, count);
    }
    this.bar.decorateHead(el, group, style, { pinnedSquare: square });
    this.target(el, "groups:secPinnedGroups", "groups:secGroupLook", "groups:secGroupLook>subGroupIcon", "popups:secPopout", "general:secTiming");
    return el;
  }

  /** Library tab (T8), as in the real bar. */
  libraryTab() {
    const p = this.pane;
    const s = this.s;
    const path = s.libPath ? [p.S("pvLibrary"), p.S("pvCollection"), p.S("pvSubcollection")] : [p.S("pvSubcollection")];
    const el = this.h("div", "tab btabs-lib");
    const icon = this.zicon("collection");
    const name = this.h("div", "tab-name");
    const text = this.h("span", "btabs-tab-text");
    path.forEach((part, i) => {
      if (i) {
        text.append(this.h("span", "btabs-pathsep", "›"));
      }
      text.append(p.doc.createTextNode(part));
    });
    name.append(text);
    el.append(icon, name);
    if (s.libUnfold !== "off") {
      const pop = this.h("div", "btabs-libpop");
      pop.append(icon.cloneNode(true), this.h("span", "btabs-libpop-text", path.join(" › ")));
      el.append(pop);
    }
    // Its card is under “Pop-ups” (with its unfolding on hover); the color of its icon is under General → Colors,
    // the line after it under Layout
    s.libUnfold !== "off"
      ? this.target(el, "popups:secLibraryTab", "general:secAccent", "tabs:secLayout", "general:secTiming")
      : this.target(el, "popups:secLibraryTab", "general:secAccent", "tabs:secLayout");
    return el;
  }

  sep() {
    const el = this.h("div", "btabs-sep");
    el.setAttribute("aria-hidden", "true");
    return this.target(el, "tabs:secLayout");
  }

  overviewButton(n) {
    const s = this.s;
    const start = s.overviewPosition === "start";
    const search = s.overviewSearch;
    const doc = this.pane.doc;
    // Two parts as in the tab bar: the stack (actions) and the number with the arrow (list)
    const b = this.h("span", "btabs-ov" + (start && !search ? " btabs-ov-start" : ""));
    const stack = BetterTabs.Icons.make(doc, "gStack", 16);
    stack.classList.add("btabs-ov-stack");
    const actions = this.h("span", "btabs-ov-part btabs-ov-actions");
    actions.append(stack);
    const list = this.h("span", "btabs-ov-part btabs-ov-list");
    list.append(this.h("span", "btabs-ov-count", n > 50 ? "xD" : String(n)), BetterTabs.Icons.make(doc, "chevron", 8));
    b.append(actions, this.h("span", "btabs-ov-sep"), list);
    if (!search) {
      return this.target(b, "popups:secOverview", "general:secAccent");
    }
    // O6: the search field pulled out of the button
    const group = this.h("span", "btabs-ovs" + (s.overviewSearchOpen ? " btabs-ovs-open" : "") + (start ? " btabs-ovs-start" : ""));
    const field = this.h("span", "btabs-ovs-field");
    field.style.width = s.overviewSearchWidth + "px";
    field.classList.toggle("btabs-ovs-collapsed", !s.overviewSearchOpen);
    // The magnifier with its arrow in the box of the scope button, so that it stands where it stands in the tab bar
    const scope = this.h("span", "btabs-scope");
    scope.append(BetterTabs.Icons.make(doc, "search", 16), BetterTabs.Icons.make(doc, "chevron", 8));
    field.append(scope, this.h("span", "btabs-ovs-ph", BetterTabs.S("scope_" + (s.searchScope || "label"))));
    if (start) {
      group.append(b, field);
    }
    else {
      group.append(field, b);
    }
    return this.target(group, "popups:secOverview", "general:secAccent");
  }

  powerButton() {
    const b = this.h("span", "btabs-tool btabs-power");
    b.append(BetterTabs.Icons.make(this.pane.doc, "power", 16));
    return this.target(b, "general:secTabBar");
  }

  // --- The tab bar ---------------------------------------------------------

  renderBar(s) {
    const p = this.pane;
    const D = this.DOCS;
    const SIZES = BetterTabs.TabBar.prototype.SIZES;
    const size = SIZES[s.tabTextSize] || SIZES.normal;
    const tabH = s.twoLines ? size.two : size.tab;

    // The same classes as the real bar after applySettings()
    const bar = this.h("div", "btabs-tabbar btabs-pvbar");
    const cls = {
      "btabs-noicon": s.tabIcon === "none", "btabs-two": s.twoLines, "btabs-align-end": s.tabAlign === "end",
      "btabs-sep-lib": s.separatorLibrary, "btabs-sep-pin": s.separatorPinned, "btabs-lib-square": s.libMode === "square",
      "btabs-spacing": s.groupSpacing && s.groupsEnabled, "btabs-pins-end": s.pinAlign === "end", "btabs-sep-libpin": s.separatorLibPinned,
      "btabs-lib-pins": s.pinEnabled && s.pinAlign !== "end",
      "btabs-nosel": !s.selectedShadow,
    };
    for (const [c, on] of Object.entries(cls)) {
      on && bar.classList.add(c);
    }
    BetterTabs.TabBar.unfoldClasses(k => s[k], (c, on) => on && bar.classList.add(c));
    const marks = { markSize: s.markSize, markOpacity: s.markOpacity };
    bar.style.cssText = BetterTabs.Marks.style(marks);
    bar.classList.toggle("btabs-strongfill", BetterTabs.Marks.values(marks).strongFill);
    BetterTabs.Marks.applyBar(bar, k => s[k], this.pane.win);
    bar.style.setProperty("--btabs-anim", (BetterTabs.motionAllowed(this.pane.win) ? s.animationDuration : 0) + "ms");
    bar.dataset.libWidth = s.libWidthMode;
    const icon = BetterTabs.iconLook(k => s[k]);
    bar.dataset.iconColor = icon.mode;
    bar.dataset.size = s.tabTextSize;
    this.bar = this.fakeBar(bar);
    this.heads = [];
    this.members = [];

    const inner = this.h("div", "tab-bar-inner-container btabs-inner");
    const startTools = this.h("div", "btabs-tools btabs-tools-start");
    const fixed = this.h("div", "btabs-fixed");
    const pins = this.h("div", "btabs-pins");
    const wrap = this.h("div", "btabs-wrap");
    const strip = this.h("div", "btabs-strip");
    const tools = this.h("div", "btabs-tools");
    wrap.append(strip);
    this.strip = strip;

    fixed.append(this.libraryTab(), this.sep());
    if (s.pinEnabled) {
      pins.append(this.tab(D.wc, { pinned: true }));
      if (s.groupsEnabled) {
        const methods = Object.assign(this.group(4, p.S("pvGroupMethods"), [D.sh, D.co]), { collapsed: true });
        const pinned = this.pinnedGroup(methods, methods.docs.length);
        this.bindPop(pinned, methods, true);
        pins.append(pinned);
      }
      pins.append(this.sep());
    }
    else {
      strip.append(this.tab(D.wc));
    }
    if (s.groupsEnabled) {
      // A collapsed and an expanded group; a click on a group tab collapses or expands it
      const groups = [this.group(1, p.S("pvGroupTheory"), [D.ba, D.ar, D.ei]), this.group(6, p.S("pvGroupReading"), [D.kt, D.gr])];
      for (const g of groups) {
        const head = this.head(g, g.docs.length);
        strip.append(head);
        this.bindPop(head, g, false);
        g.docs.forEach((d, i) => {
          const el = this.tab(d, { group: g, selected: d === D.kt, first: i === 0, last: i === g.docs.length - 1, inner: i > 0 });
          el.hidden = g.collapsed;
          strip.append(el);
        });
      }
    }
    else {
      strip.append(this.tab(D.kt, { selected: true }), this.tab(D.gr));
    }
    strip.append(this.tab(D.va), this.h("div", "btabs-strip-spacer"));
    const firstEl = strip.firstChild;
    firstEl && firstEl.classList.add("btabs-first-doc");

    const total = 9;
    if (s.overviewEnabled) {
      (s.overviewPosition === "start" ? startTools : tools).append(this.overviewButton(total));
    }
    if (s.customTabBar && s.emergencyButton) {
      tools.append(this.powerButton());
    }
    inner.append(startTools, fixed);
    if (s.pinAlign === "end") {
      inner.append(wrap, pins, tools);
    }
    else {
      inner.append(pins, wrap, tools);
    }
    bar.append(inner);
    const frame = this.pane.h("div", { class: "btabs-pvframe", role: "img", "aria-label": p.S("pvTitle") });
    frame.style.height = (tabH + 8) + "px";
    frame.style.setProperty("--btabs-h", tabH + "px");
    frame.append(bar);
    // As in the tab bar: measure an unfolding element when the pointer reaches it
    // (the page of the settings may have been hidden while it was drawn)
    frame.addEventListener("mouseover", (e) => {
      const el = e.target.closest && e.target.closest(".btabs-pins > *, .btabs-fixed > .tab.btabs-lib");
      if (el && el !== this._measured) {
        this._measured = el;
        BetterTabs.TabBar.measureOne(el, k => this.s[k]);
      }
    });
    this.frame = frame;
    return frame;
  }

  /**
   * The preview is much narrower than Zotero's window. Its parts of fixed
   * width (library tab, pinned tabs, the tab overview with its search field,
   * power button) would leave the tabs no room or run over each other: the
   * bar is drawn smaller (down to 70 %), so that the tabs keep at least
   * STRIP_MIN; what is still too wide is the library tab, which shrinks.
   */
  fitToFrame() {
    const frame = this.frame;
    const bar = frame && frame.querySelector(".btabs-pvbar");
    if (!bar) {
      return;
    }
    const STRIP_MIN = 260;
    const MIN_ZOOM = 0.7;
    frame.style.zoom = "";
    const lib = bar.querySelector(".btabs-fixed > .tab.btabs-lib");
    lib && lib.style.removeProperty("max-width");
    const frameW = frame.clientWidth;
    if (!frameW) {
      return;
    }
    const width = el => (el ? el.getBoundingClientRect().width : 0);
    // As in the tab bar, a flexible library tab gets only the room the document tabs leave at their smallest widths
    bar.style.removeProperty("--btabs-lib-room");
    if (lib && this.s.libMode !== "square" && this.s.libWidthMode === "flexible") {
      const win = this.pane.win;
      const strip = bar.querySelector(".btabs-strip");
      const widths = BetterTabs.TabBar.tabWidths(k => this.s[k]);
      let need = 0;
      let n = 0;
      for (const el of strip ? strip.children : []) {
        const st = win.getComputedStyle(el);
        if (st.display === "none" || st.position === "absolute" || el.classList.contains("btabs-strip-spacer")) {
          continue;
        }
        const min = widths.flex ? widths.min : parseFloat(st.minWidth);
        need += (el.classList.contains("tab") && (widths.flex || parseFloat(st.flexShrink) > 0) && Number.isFinite(min) ? min : width(el))
          + (parseFloat(st.marginLeft) || 0) + (parseFloat(st.marginRight) || 0);
        n++;
      }
      need += Math.max(0, n - 1) * (strip ? parseFloat(win.getComputedStyle(strip).columnGap) || 0 : 0);
      const others = [".btabs-tools-start", ".btabs-pins", ".btabs-tools:not(.btabs-tools-start)"].reduce((sum, sel) => sum + width(bar.querySelector(sel)), 0)
        + width(bar.querySelector(".btabs-fixed")) - width(lib);
      bar.style.setProperty("--btabs-lib-room", Math.max(0, Math.floor(frameW - others - need - 2)) + "px");
    }
    // As in the tab bar, the search field is never narrower than its placeholder “Tab label”
    const field = bar.querySelector(".btabs-ovs-field:not(.btabs-ovs-collapsed)");
    const ph = field && field.querySelector(".btabs-ovs-ph");
    if (ph) {
      const cs = this.pane.win.getComputedStyle(field);
      const px = v => parseFloat(v) || 0;
      field.style.minWidth = Math.ceil(px(cs.paddingInlineStart) + px(cs.paddingInlineEnd) + px(cs.borderInlineEndWidth) + px(cs.borderInlineStartWidth)
        + width(field.querySelector(".btabs-scope")) + px(cs.columnGap) + ph.scrollWidth + 2) + "px";
    }
    const fixed = [".btabs-tools-start", ".btabs-fixed", ".btabs-pins", ".btabs-tools:not(.btabs-tools-start)"]
      .reduce((sum, sel) => sum + width(bar.querySelector(sel)), 0);
    const zoom = Math.max(MIN_ZOOM, Math.min(1, frameW / (fixed + STRIP_MIN)));
    if (zoom < 1) {
      frame.style.zoom = String(Math.floor(zoom * 100) / 100);
    }
    // Still too wide at the smallest zoom: the library tab gives up room (its label fades out)
    const inner = frameW / (zoom < 1 ? Math.floor(zoom * 100) / 100 : 1);
    const over = fixed + STRIP_MIN - inner;
    if (over > 0 && lib) {
      lib.style.maxWidth = Math.max(lib.classList.contains("btabs-lib") && this.s.libMode === "square" ? 0 : 90, width(lib) - over) + "px";
      lib.style.minWidth = "0";
    }
  }

  /** After the layout: fitting the bar into the preview, fading long names and the styles that span a whole group. */
  afterLayout() {
    if (!this.frame || !this.frame.isConnected) {
      return;
    }
    if (!this.animating) {
      this.fitToFrame();
      // As in the tab bar: flexible tabs that no longer fit scroll at a larger width
      const bar = this.frame.querySelector(".btabs-pvbar");
      const strip = bar && bar.querySelector(".btabs-strip");
      const widths = BetterTabs.TabBar.tabWidths(k => this.s[k]);
      bar && strip && bar.classList.toggle("btabs-flex-scroll", widths.flex && BetterTabs.TabBar.needsScroll(strip, widths.min));
    }
    // As in the tab bar, the wheel scrolls tabs that do not fit
    const strip = this.frame.querySelector(".btabs-strip");
    if (strip && !strip.btabsWheel) {
      strip.btabsWheel = true;
      strip.addEventListener("wheel", (e) => {
        if (strip.scrollWidth <= strip.clientWidth + 1) {
          return;
        }
        e.preventDefault();
        strip.scrollLeft += (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * (e.deltaMode === 1 ? 20 : 1);
      }, { passive: false });
    }
    if (!this._resizeBound) {
      this._resizeBound = true;
      this.pane.win.addEventListener("resize", () => this.frame && this.frame.isConnected && !this.animating && this.afterLayout());
    }
    for (const name of this.frame.querySelectorAll(".tab-name")) {
      name.classList.toggle("overflowing", name.scrollWidth > name.clientWidth + 1);
    }
    BetterTabs.TabBar.measureUnfold(this.frame.querySelector(".btabs-pins"), k => this.s[k]);
    BetterTabs.TabBar.measureUnfold(this.frame.querySelector(".btabs-fixed"), k => this.s[k]);
    for (const span of this.strip.querySelectorAll(".btabs-span")) {
      span.remove();
    }
    const style = this.s.memberStyle;
    if (!this.s.groupsEnabled || !BetterTabs.Marks.SPAN_STYLES.includes(style)) {
      return;
    }
    const stripRect = this.strip.getBoundingClientRect();
    const rel = r => ({ left: r.left - stripRect.left, right: r.right - stripRect.left, top: r.top - stripRect.top, bottom: r.bottom - stripRect.top });
    for (const { el, group } of this.heads) {
      if (group.collapsed) {
        continue;
      }
      const members = this.members.filter(m => m.group.id === group.id).map(m => rel(m.el.getBoundingClientRect()));
      if (!members.length) {
        continue;
      }
      const box = BetterTabs.Marks.spanBox(style, rel(el.getBoundingClientRect()), members);
      const span = this.h("div", "btabs-area btabs-span");
      BetterTabs.Marks.placeSpan(span, style, box, el);
      this.strip.insertBefore(span, this.strip.firstChild);
    }
  }

  // --- The vertical list of the collapsed group ------------------------------

  /** Hover over a collapsed or pinned group: its list after the same delays as in the tab bar. */
  bindPop(head, group, pinned) {
    head.addEventListener("mouseenter", () => {
      if (!this.s.popoutEnabled || this.animating || this.justToggled === group.id || (!pinned && !this.collapsed.has(group.id))) {
        return;
      }
      this.cancelPopClose();
      if (this.pop && this.popGroup === group.id) {
        return;
      }
      // A pinned group unfolds (CSS, after the delay of unfolding) and shows its tabs at the same time
      const get = k => this.s[k];
      const delay = pinned && this.s.pinGroupUnfold !== "off" ? BetterTabs.delay("unfold", get) + 60 : BetterTabs.delay("popout", get);
      this.popTimer = this.pane.win.setTimeout(() => this.showPop(head, group), delay);
    });
    head.addEventListener("mouseleave", () => {
      this.justToggled = null;
      this.leavePop();
    });
  }

  showPop(head, group) {
    this.closePop();
    this.pane.hidePvTip();
    const s = this.s;
    const D = this.DOCS;
    const docs = group.docs || [D.ba, D.ar, D.ei];
    const pop = this.h("div", "btabs-pop" + (s.popoutSize === "small" ? " btabs-pop-small" : ""));
    const color = BetterTabs.Groups.colorOf(group);
    pop.style.setProperty("--g", color);
    pop.style.width = s.popoutWidth + "px";
    const title = this.h("div", "btabs-pop-head");
    const dot = this.h("span", "btabs-ovp-dot");
    title.append(dot, this.h("span", null, group.name));
    pop.append(title);
    docs.forEach((d, i) => {
      const row = this.h("div", "btabs-pop-row" + (i === 1 ? " btabs-cur" : ""));
      let icon;
      if (s.memberStyle === "icon") {
        icon = BetterTabs.Icons.make(this.pane.doc, "documentFilled", 16);
        icon.setAttribute("class", "btabs-tint-icon");
      }
      else {
        icon = this.zicon("pdf", "tab-icon");
      }
      const text = this.h("span", "btabs-pop-text");
      const pieces = BetterTabs.Titles.pieces(d, d.title, s);
      if (pieces) {
        BetterTabs.Titles.fill(text, pieces);
      }
      else {
        text.textContent = d.title;
      }
      row.append(icon, text);
      pop.append(row);
    });
    const frameRect = this.frame.getBoundingClientRect();
    const r = head.getBoundingClientRect();
    pop.style.left = Math.max(0, r.left - frameRect.left) + "px";
    pop.style.top = (r.bottom - frameRect.top + 4) + "px";
    pop.addEventListener("mouseenter", () => this.cancelPopClose());
    pop.addEventListener("mouseleave", () => this.leavePop());
    this.frame.append(pop);
    pop.classList.add("btabs-pv-target");
    const popTargets = ["popups:secPopout", "tabs:secLabels", "groups:secGroupLook"];
    pop.addEventListener("mouseenter", () => this.pane.showPvTip(pop, popTargets));
    pop.addEventListener("mouseleave", () => this.pane.hidePvTip());
    pop.addEventListener("click", () => this.pane.goToCard("popups", "secPopout"));
    this.pop = pop;
    this.popGroup = group.id;
    // A pinned group grows while it unfolds: place the list again when it has its full width
    const onEnd = (e) => {
      if (e.propertyName === "width") {
        head.removeEventListener("transitionend", onEnd);
        if (this.pop === pop) {
          const fr = this.frame.getBoundingClientRect();
          pop.style.left = Math.max(0, head.getBoundingClientRect().left - fr.left) + "px";
        }
      }
    };
    head.addEventListener("transitionend", onEnd);
  }

  leavePop() {
    if (this.popTimer) {
      this.pane.win.clearTimeout(this.popTimer);
      this.popTimer = null;
    }
    if (this.pop) {
      this.cancelPopClose();
      this.popClose = this.pane.win.setTimeout(() => this.closePop(), this.s.hideDelay);
    }
  }

  cancelPopClose() {
    if (this.popClose) {
      this.pane.win.clearTimeout(this.popClose);
      this.popClose = null;
    }
  }

  closePop() {
    this.cancelPopClose();
    if (this.popTimer) {
      this.pane.win.clearTimeout(this.popTimer);
      this.popTimer = null;
    }
    this.pop?.remove();
    this.pop = null;
    this.popGroup = null;
  }
};
