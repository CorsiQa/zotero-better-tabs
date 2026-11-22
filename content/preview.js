/* Better Tabs – live preview of the tab bar in the settings (WYSIWYG)
 *
 * Draws a small tab bar with sample documents, pinned tabs and groups in
 * Zotero's tab shape (28 px high, radius 5 px) and follows every visual
 * setting right away: labels, sizes, icons, lines, alignment, separators,
 * group styles collapsed and expanded, member tabs, counts, pinned groups
 * and the vertical list. It does not touch Zotero's real tab bar.
 */

/* global BetterTabs */

BetterTabs.Preview = class {
  /**
   * pane: the PaneController; mode: "bar" (tab bar) or "popout"
   * (a collapsed group with its vertical list).
   */
  constructor(pane, mode = "bar") {
    this.pane = pane;
    this.mode = mode;
    this.el = pane.h("div", { class: "btabs-pv-wrap" });
    this.legend = pane.h("div", { class: "btabs-pv-legend" });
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

  settings() {
    const SB = BetterTabs;
    const out = {};
    for (const key of Object.keys(SB.SCHEMA)) {
      out[key] = SB.setting(key);
    }
    return out;
  }

  update() {
    const s = this.settings();
    this.s = s;
    this.colors = BetterTabs.palette(s.groupPalette).colors;
    const bar = this.mode === "popout" ? this.renderPopout(s) : this.renderBar(s);
    this.el.replaceChildren(bar);
    this.bindTargets(bar);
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
      el.classList.add("btabs-pv-target");
      el.addEventListener("mouseenter", (e) => {
        e.stopPropagation();
        p.showPvTip(el, targets);
      });
      el.addEventListener("mouseleave", () => p.hidePvTip());
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        const [tab, key] = targets[0].split(":");
        p.goToCard(tab, key);
      });
    }
  }

  // --- Pieces ------------------------------------------------------------

  label(doc) {
    return BetterTabs.Titles.format(doc, doc.title, this.s);
  }

  /** Label as element: separators of the parts in bold, as in the tab bar. */
  labelEl(doc) {
    const span = this.pane.h("span");
    const pieces = BetterTabs.Titles.pieces(doc, doc.title, this.s);
    if (pieces) {
      BetterTabs.Titles.fill(span, pieces);
    }
    else {
      span.textContent = doc.title;
    }
    return span;
  }

  /** Group color as CSS variables (--g and the text color on it). */
  colorVars(el, slot) {
    const c = this.colors[slot] || this.colors[0];
    el.style.setProperty("--g", c);
    el.style.setProperty("--g-text", BetterTabs.textOn(c));
  }

  /** Zotero's own icon (as in the tab bar): kind "pdf", "library" or "collection". */
  zicon(kind) {
    return this.pane.h("span", { class: "btabs-pv-icon btabs-pv-zicon btabs-pv-z-" + kind, "aria-hidden": "true" });
  }

  tab(doc, { selected = false, member = null, pinned = false, first = false, last = false, inner = false, row = false } = {}) {
    const p = this.pane;
    let icon;
    if (member !== null && this.s.tintIcon && this.s.groupsEnabled) {
      icon = BetterTabs.Icons.make(p.doc, "documentFilled", 16);
      icon.setAttribute("class", "btabs-pv-icon btabs-tint-icon");
    }
    else {
      icon = this.zicon("pdf");
    }
    const text = this.label(doc);
    const el = p.h("div", {
      class: "btabs-pv-tab btabs-pv-doc" + (selected ? " btabs-pv-sel" : "") + (pinned ? " btabs-pv-pin" : ""),
      "aria-label": text,
    }, icon, p.h("span", { class: "btabs-pv-name" }, this.labelEl(doc)));
    if (!pinned) {
      const close = BetterTabs.Icons.make(p.doc, "close", 16);
      close.setAttribute("class", "btabs-pv-close");
      el.append(close);
    }
    if (member !== null) {
      this.colorVars(el, member);
    }
    if (member !== null && !row) {
      inner && el.classList.add("btabs-mb-in");
      last && el.classList.add("btabs-mb-last");
    }
    // Rows of the vertical list carry only the (tinted) icon, as in the real list
    if (member !== null && !row && this.s.memberStyle !== "none") {
      if (this.s.memberStyle === "dot") {
        el.insertBefore(p.h("span", { class: "btabs-mk btabs-mk-dot" }), el.firstChild);
      }
      else if (this.s.memberStyle === "edge") {
        el.insertBefore(p.h("span", { class: "btabs-edge" }), el.firstChild);
      }
      else {
        el.classList.add("btabs-mb-" + this.s.memberStyle);
        first && el.classList.add("btabs-mb-first");
        last && el.classList.add("btabs-mb-last");
      }
    }
    if (pinned) {
      this.target(el, "tabs:secPinned");
    }
    else if (member !== null) {
      this.target(el, "groups:secHeadExpanded", "tabs:secLabels", "tabs:secShape", "tabs:secTooltip");
    }
    else {
      this.target(el, "tabs:secLabels", "tabs:secShape", "tabs:secTooltip");
    }
    return el;
  }

  /** The tab of a group: name, count, surface and marker for its state. */
  head(name, slot, count, collapsed, { pinned = false } = {}) {
    const p = this.pane;
    const s = this.s;
    const surface = collapsed ? s.headCollapsedSurface : s.headExpandedSurface;
    const marker = collapsed ? s.headCollapsedMarker : s.headExpandedMarker;
    const el = p.h("div", {
      class: "btabs-pv-tab btabs-pv-head btabs-sf-" + surface + (pinned ? " btabs-pv-pin" : "")
        + (pinned && s.pinnedGroupShape === "named" ? " btabs-pv-named" : "")
        + (marker === "edge" ? " btabs-mk-edge-on" : "")
        + (!collapsed && !pinned && s.memberStyle === "line" ? " btabs-line-head" : ""),
    });
    this.colorVars(el, slot);
    if (marker === "edge" && !(pinned && s.pinnedGroupShape === "square")) {
      el.append(p.h("span", { class: "btabs-edge" }));
    }
    else if (marker === "dot" || marker === "square") {
      el.append(p.h("span", { class: "btabs-mk btabs-mk-" + marker }));
    }
    if (pinned) {
      this.target(el, "tabs:secPinned", "groups:secGroupColors");
    }
    else {
      this.target(el, collapsed ? "groups:secHeadCollapsed" : "groups:secHeadExpanded", "groups:secGroupColors", "groups:secGroupCount");
    }
    if (pinned && s.pinnedGroupShape === "square") {
      // A pinned square shows the first letter of the name
      el.append(p.h("span", { class: "btabs-pv-initial", text: name.slice(0, 1) }));
    }
    el.append(p.h("span", { class: "btabs-pv-name", text: name }));
    if (s.groupCount && !(pinned && s.pinnedGroupShape === "square" && s.groupCountPosition !== "badge")) {
      if (s.groupCountPosition === "badge") {
        el.append(p.h("span", { class: "btabs-pv-badge", text: String(count) }));
      }
      else {
        el.append(p.h("span", { class: "btabs-pv-count", text: "· " + count }));
      }
    }
    return el;
  }

  /** Library tab (T8): as in Zotero, fixed, fitting its label, or a square that expands on hover. */
  libraryTab(selected) {
    const p = this.pane;
    const s = this.s;
    // As in Zotero, the tab shows the selected collection with Zotero's own icon
    const icon = () => this.zicon("collection");
    const path = s.libPath ? [p.S("pvLibrary"), p.S("pvCollection"), p.S("pvSubcollection")] : [p.S("pvSubcollection")];
    const text = () => {
      const span = p.h("span", { class: "btabs-pv-name" });
      path.forEach((part, i) => {
        if (i) {
          span.append(p.h("span", { class: "btabs-pv-pathsep", text: "›" }));
        }
        span.append(p.doc.createTextNode(part));
      });
      return span;
    };
    const square = s.libMode === "square";
    const el = p.h("div", {
      class: "btabs-pv-tab btabs-pv-lib" + (selected ? " btabs-pv-sel" : "") + (square ? " btabs-pv-libsq" : " btabs-pv-lib-" + s.libWidthMode),
    }, icon(), square ? null : text());
    // Not in the real size: the preview only shows the difference between the settings
    if (!square && s.libWidthMode === "fixed") {
      el.style.width = Math.round(Math.max(60, Math.min(200, s.libWidth * 0.6))) + "px";
    }
    this.target(el, "tabs:secLibraryTab");
    if (square && s.libHoverExpand) {
      el.style.setProperty("--pv-delay", s.pinnedNameDelay + "ms");
      el.append(p.h("span", { class: "btabs-pv-libpop" }, icon(), text()));
    }
    return el;
  }

  sep() {
    return this.target(this.pane.h("span", { class: "btabs-pv-sep", "aria-hidden": "true" }), "tabs:secLayout");
  }

  overviewButton(n) {
    const p = this.pane;
    const chev = BetterTabs.Icons.make(p.doc, "chevron", 8);
    return this.target(p.h("span", { class: "btabs-pv-btn btabs-pv-ov" }, p.h("span", { text: String(n) }), chev), "organize:secOverview");
  }

  powerButton() {
    const p = this.pane;
    return this.target(p.h("span", { class: "btabs-pv-btn btabs-pv-power" }, BetterTabs.Icons.make(p.doc, "power", 14)), "advanced:secTabBar");
  }

  /** Classes and variables of the tab settings; the vertical list takes them over too. */
  scope(s) {
    return {
      class: "btabs-pv-scope btabs-pv-size-" + s.tabTextSize + (s.twoLines ? " btabs-pv-two" : "") + (s.showIcon ? "" : " btabs-pv-noicon")
        + (s.groupSpacing && s.groupsEnabled ? " btabs-pv-spacing" : ""),
      style: "--pv-min:" + s.tabMinWidth + "px;--pv-max:" + s.tabMaxWidth + "px;" + BetterTabs.Marks.style(s),
    };
  }

  frame(s, ...children) {
    const p = this.pane;
    const sc = this.scope(s);
    return p.h("div", {
      class: "btabs-pv " + sc.class + (s.tabAlign === "end" ? " btabs-pv-end" : ""),
      style: sc.style,
      role: "img",
      "aria-label": p.S("pvTitle"),
    }, ...children);
  }

  // --- The tab bar ---------------------------------------------------------

  renderBar(s) {
    const D = this.DOCS;
    const groups = s.groupsEnabled;
    const pinsOn = s.pinEnabled;
    // Pinned: one document and (with groups) one group
    const pins = [];
    if (pinsOn) {
      pins.push(this.tab(D.wc, { pinned: true }));
      if (groups) {
        pins.push(this.head(this.pane.S("pvGroupMethods"), 4, 2, true, { pinned: true }));
      }
    }
    const main = [];
    if (!pinsOn) {
      main.push(this.tab(D.wc));
    }
    if (groups) {
      main.push(this.head(this.pane.S("pvGroupTheory"), 1, 3, true));
      const open = [
        this.head(this.pane.S("pvGroupReading"), 6, 2, false),
        this.tab(D.kt, { member: 6, selected: true, first: true }),
        this.tab(D.gr, { member: 6, last: true, inner: true }),
      ];
      if (s.groupArea) {
        // Area behind the group
        const area = this.pane.h("div", { class: "btabs-pv-garea" }, ...open);
        this.colorVars(area, 6);
        main.push(area);
      }
      else {
        main.push(...open);
      }
    }
    else {
      main.push(this.tab(D.kt, { selected: true }), this.tab(D.gr), this.tab(D.ba));
    }
    main.push(this.tab(D.va), this.tab(D.ei));

    const p = this.pane;
    const pinBox = p.h("div", { class: "btabs-pv-pins" + (s.pinAlign === "end" ? " btabs-pv-pins-end" : "") }, ...pins);
    const strip = p.h("div", { class: "btabs-pv-strip btabs-pv-main" }, ...main);
    const parts = [];
    const total = 9;
    if (s.overviewEnabled && s.overviewPosition === "start") {
      parts.push(this.overviewButton(total));
    }
    parts.push(this.libraryTab(false));
    if (s.separatorLibrary) {
      parts.push(this.sep());
    }
    if (pins.length && s.pinAlign === "start") {
      parts.push(pinBox);
      if (s.separatorPinned) {
        parts.push(this.sep());
      }
    }
    parts.push(strip);
    if (pins.length && s.pinAlign === "end") {
      if (s.separatorPinned) {
        parts.push(this.sep());
      }
      parts.push(pinBox);
    }
    if (s.overviewEnabled && s.overviewPosition === "end") {
      parts.push(this.overviewButton(total));
    }
    if (s.customTabBar && s.emergencyButton) {
      parts.push(this.powerButton());
    }
    return this.frame(s, ...parts);
  }

  /** A collapsed group with its vertical list, as when hovering it. */
  renderPopout(s) {
    const p = this.pane;
    const D = this.DOCS;
    const docs = [D.ba, D.co, D.ar, D.ei, D.sh, D.va];
    const head = this.head(p.S("pvGroupTheory"), 1, docs.length, true);
    const list = p.h("div", {
      class: "btabs-pv-pop" + (s.popoutSize === "small" ? " btabs-pv-small" : "") + (s.popoutOverflow === "matrix" ? " btabs-pv-matrix" : ""),
      style: "--pv-pop-w:" + s.popoutWidth + "px",
    }, docs.map((d, i) => this.tab(d, { member: 1, selected: i === 1, row: true })));
    this.target(list, "vertical:secPopout");
    const bar = this.frame(s, this.libraryTab(false), s.separatorLibrary ? this.sep() : null, head, this.tab(D.kt), this.tab(D.gr));
    const sc = this.scope(s);
    const stage = p.h("div", { class: "btabs-pv-stage " + sc.class, style: sc.style }, bar, s.popoutEnabled ? list : null);
    // The list starts below the group tab, as in the tab bar
    p.win.requestAnimationFrame(() => {
      if (stage.isConnected) {
        const x = head.getBoundingClientRect().left - stage.getBoundingClientRect().left;
        list.style.setProperty("--pv-pop-x", Math.max(0, Math.round(x)) + "px");
      }
    });
    return stage;
  }
};
