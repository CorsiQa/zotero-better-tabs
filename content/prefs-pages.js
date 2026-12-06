/* Better Tabs – settings page: content of the tabs
 *
 * Structure agreed on 2026-11-24 and rearranged on 2026-12-01 (see
 * ROADMAP.md and the design system “Better for Zotero”, section “Settings
 * and controls”): Tabs, Groups, Pop-ups (“Einblendungen”), General, About.
 * All delays and animations are in one card under General. Tabs are families of functions; every card is one
 * function with its switch in the head. Inside a card: the main choice
 * first, then the options that depend on it, and at the end the block
 * “Advanced” with fine values and rare variants (keys with advanced: true in
 * SB.SCHEMA). While a function has no effect yet, its card shows “Planned”
 * with the roadmap ID. All values are saved already, so the defaults can be
 * checked and kept.
 */

/* global Zotero, BetterTabs */

Object.assign(BetterTabs.PaneController.prototype, {
  renderPage(id, panel) {
    this._pageKeys = new Set();
    const out = this.renderPageContent(id, panel);
    if (id !== "about" && id !== "general") {
      const title = (this.TABS.find(([t]) => t === id) || [])[1];
      const row = this.pageResetRow(title ? this.S(title) : "");
      row && panel.append(row);
    }
    this.applyAdvancedMode(panel);
    this._pageKeys = null;
    return out;
  },

  renderPageContent(id, panel) {
    switch (id) {
      case "tabs":
        return this.renderTabsPage(panel);
      case "groups":
        return this.renderGroupsPage(panel);
      case "popups":
        return this.renderPopupsPage(panel);
      case "general":
        return this.renderGeneralPage(panel);
      case "about":
        return this.renderAbout(panel);
    }
    return null;
  },

  // --- Shared pieces -------------------------------------------------------

  /**
   * Card with the live preview; stays at the top while scrolling. All tabs
   * of the settings show the same preview: one instance, moved into the
   * open tab (showTab), so that it is measured while visible and keeps its
   * state (collapsed groups) from tab to tab.
   */
  previewCard() {
    const S = (k, a) => this.S(k, a);
    if (!this.sharedPreview || !this.previews.includes(this.sharedPreview)) {
      this.sharedPreview = new BetterTabs.Preview(this);
      this.previews.push(this.sharedPreview);
    }
    const slot = this.h("div", { class: "btabs-box btabs-pv-slot" });
    const card = this.card(S("secPreview"), S("infoPreview"), null, slot, this.hint(S("previewHint")));
    card.classList.add("btabs-pv-card");
    if (!this.sharedPreview.el.parentNode) {
      slot.append(this.sharedPreview.el);
    }
    // The card stays at the top inside a square box in the color of the page: content scrolled up below it
    // does not show beside its rounded corners
    return this.h("div", { class: "btabs-pv-sticky" }, card);
  },

  /**
   * Block “Advanced” at the end of a card or of a part of a card: fine values
   * and rare variants. Its keys have advanced: true in SB.SCHEMA; a later
   * version shows the block only with “Show advanced settings”.
   */
  advanced(...rows) {
    const list = rows.flat().filter(Boolean);
    if (!list.length) {
      return null;
    }
    const el = this.subsection([this.S("subAdvanced"), this.S("infoSubAdvanced")], ...list);
    el.classList.add("btabs-adv");
    return el;
  },

  /**
   * The variants of a choice that are shown: all with the advanced
   * settings, otherwise the basic ones of the rule (SCHEMA[key].basic) and
   * the current value, if it is another one.
   */
  levelValues(key, values) {
    const rule = this.SB.SCHEMA[key];
    if (this.SB.setting("uiAdvanced") || !rule || !Array.isArray(rule.basic)) {
      return values;
    }
    const cur = this.SB.rawSetting(key);
    return values.filter(v => rule.basic.includes(v) || v === cur || v === "-");
  },

  seg(key, values, labelPrefix, { rerender = false, tooltips = false } = {}) {
    values = this.levelValues(key, values);
    return this.keyed(this.segments(
      values.map(v => ({ value: v, label: this.S(labelPrefix + v), tooltip: tooltips ? this.S(labelPrefix + v + "Tip") : null })),
      this.SB.setting(key),
      v => this.set(key, v, { rerender }),
    ), key);
  },

  check(key, labelKey, { rerender = false, info = null } = {}) {
    const cb = this.checkbox(this.S(labelKey), this.SB.setting(key) === true, v => this.set(key, v, { rerender }));
    return this.keyed(info ? this.h("span", { class: "btabs-check-info" }, cb, this.info(info)) : cb, key);
  },

  number(key, labelKey, step = 1) {
    const rule = this.SB.SCHEMA[key];
    return this.keyed(this.field(this.S(labelKey), this.stepper(this.SB.setting(key), rule.min, rule.max, this.S(labelKey),
      v => this.set(key, v), rule.def, step)), key);
  },

  menu(key, values, labelPrefix, { rerender = false } = {}) {
    values = this.levelValues(key, values);
    return this.keyed(this.menulist(values.map(v => ({ value: v, label: this.S(labelPrefix + v) })), this.SB.setting(key),
      v => this.set(key, v, { rerender }), key), key);
  },

  /** Parts as buttons, switched on in the order of the clicks; the number shows the position. */
  partsChips(key, labelKey) {
    const SB = this.SB;
    const parts = SB.setting(key) || [];
    return this.keyed(this.h("div", { class: "btabs-parts", role: "group", "aria-label": this.S(labelKey) },
      SB.SCHEMA[key].values.map((p) => {
        const pos = parts.indexOf(p);
        return this.h("button", {
          class: "btabs-part" + (pos >= 0 ? " btabs-part-on" : ""),
          "aria-pressed": pos >= 0 ? "true" : "false",
          on: {
            click: () => {
              const list = SB.setting(key) || [];
              const next = list.includes(p) ? list.filter(x => x !== p) : [...list, p];
              this.set(key, next, { rerender: true });
            },
          },
        }, pos >= 0 ? this.h("span", { class: "btabs-part-n", text: String(pos + 1) }) : null, this.S("part_" + p));
      })), key);
  },

  // --- Tab “Tabs” ----------------------------------------------------------

  renderTabsPage(panel) {
    const S = (k, a) => this.S(k, a);
    const SB = this.SB;
    const format = SB.setting("titleFormat");
    const pinOn = SB.setting("pinEnabled");

    // Labels (T1, T3): parts are toggled in the order of the clicks; the number shows the position
    const labelRows = [this.field(S("optTitleFormat"), this.menu("titleFormat", SB.SCHEMA.titleFormat.values, "fmt_", { rerender: true }))];
    const labelAdv = [];
    if (format === "parts") {
      labelRows.push(this.field(S("optTitleParts"), this.partsChips("titleParts", "optTitleParts"), S("infoTitleParts")));
      const segs = this.seg("titleSeparator", SB.SCHEMA.titleSeparator.values, "sep_");
      segs.classList.add("btabs-sepsegs");
      labelAdv.push(this.field(S("optTitleSeparator"), segs));
    }
    else if (format === "citation") {
      labelRows.push(this.field(S("optCitationLength"), this.seg("citationLength", SB.SCHEMA.citationLength.values, "citeLength_", { tooltips: true })));
    }
    // Icon of the tabs: item type, file type or none (one setting instead of two switches)
    labelRows.push(this.field(S("optTabIcon"), this.seg("tabIcon", SB.SCHEMA.tabIcon.values, "tabIcon_", { tooltips: true }), S("infoTabIcon")));

    // Layout (T6, T7, P3): alignment and all separators; those of pinned tabs only while pinning is on
    const layoutAdv = [];
    if (pinOn) {
      layoutAdv.push(this.field(S("optPinAlign"), this.seg("pinAlign", SB.SCHEMA.pinAlign.values, "align_")));
    }
    layoutAdv.push(this.h("div", { class: "btabs-checks" },
      this.check("separatorLibrary", "optSeparatorLibrary"),
      pinOn ? this.check("separatorLibPinned", "optSeparatorLibPinned") : null));

    // Width of the tabs: flexible (limits of Better Tabs for the size of the tab bar) or a range of one's own
    const range = SB.setting("tabWidthMode") === "range";
    // The widths of “Flexible” for the current size are named in the explanation, not below the row
    const flexWidths = BetterTabs.TabBar.tabWidths(k => (k === "tabWidthMode" ? "flex" : SB.setting(k)));
    const widthRows = [this.field(S("optTabWidthMode"), this.seg("tabWidthMode", SB.SCHEMA.tabWidthMode.values, "tabWidth_", { rerender: true, tooltips: true }),
      S("infoTabWidthMode", { min: flexWidths.min, max: flexWidths.max, scroll: flexWidths.scroll }))];
    if (range) {
      widthRows.push(this.field(S("optTabWidth"), this.rangePair("tabMinWidth", "tabMaxWidth", { sliderMin: 60, sliderMax: 300 }), S("infoTabWidth")));
    }

    // Order by relevance: what is used often comes first
    panel.append(
      this.previewCard(),
      this.featureCard({ title: S("secLabels"), info: S("infoLabels"), desc: S("cardLabels"),
        keys: ["titleFormat", "titleParts", "titleSeparator", "citationLength", "tabIcon"] },
      ...labelRows, this.advanced(labelAdv)),
      this.featureCard({ title: S("secShape"), info: S("infoShape"), desc: S("cardShape"),
        keys: ["tabWidthMode", "tabMinWidth", "tabMaxWidth", "tabTextSize", "twoLines", "tabFrame", "tabFrameWidth", "tabFrameStrength", "selectedShadow"] },
      this.field(S("optTabTextSize"), this.seg("tabTextSize", SB.SCHEMA.tabTextSize.values, "textSize_", { rerender: true })),
      ...widthRows,
      this.h("div", { class: "btabs-checks" }, this.check("twoLines", "optTwoLines"),
        // Gray frame around every tab (in the color of Zotero's hover); markings of groups that use the edge replace it
        this.check("tabFrame", "optTabFrame", { rerender: true, info: S("infoTabFrame") }),
        this.check("selectedShadow", "optSelectedShadow", { info: S("infoSelectedShadow") })),
      SB.setting("tabFrame") ? this.advanced(
        this.field(S("optTabFrameWidth"), this.rangeSingle("tabFrameWidth", { step: 1, unit: "px" })),
        this.field(S("optTabFrameStrength"), this.rangeSingle("tabFrameStrength", { step: 5, unit: "%" }), S("infoTabFrameStrength"))) : null),
      this.featureCard({ title: S("secLayout"), desc: S("cardLayout"),
        keys: ["tabAlign", "pinAlign", "separatorLibrary", "separatorLibPinned", "separatorPinned"] },
      this.field(S("optTabAlign"), this.seg("tabAlign", SB.SCHEMA.tabAlign.values, "align_")),
      // The line after the pinned tabs is on by default and visible, so it is a basic setting
      pinOn ? this.h("div", { class: "btabs-checks" }, this.check("separatorPinned", "optSeparatorPinned")) : null,
      this.advanced(layoutAdv)),
      // Pinned tabs (P1): the function and its unfolding on hover; how pinned groups look is under “Groups”
      this.featureCard({ title: S("secPinned"), info: S("infoPinned"), desc: S("cardPinned"), switchKey: "pinEnabled", keys: ["pinUnfold"] },
        this.field(S("optPinUnfold"), this.seg("pinUnfold", SB.SCHEMA.pinUnfold.values, "unfold_", { tooltips: true }), S("infoPinUnfold")),
        this.hint(S("hintPinned"))),
      this.featureCard({ title: S("secWindows"), info: S("infoWindows"), desc: S("cardWindows"), switchKey: "windowsEnabled",
        keys: ["windowTearOff", "windowTabBar"] },
      this.h("div", { class: "btabs-checks" },
        this.check("windowTearOff", "optWindowTearOff"),
        this.check("windowTabBar", "optWindowTabBar")),
      this.hint(S("hintWindowTabBar"))),
      this.progressCard(),
    );
  },

  /**
   * T8: library tab – its own size, the path of the collection, or a square
   * button; unfolding on hover with every width (tab “Pop-ups”).
   */
  libraryCard() {
    const S = (k, a) => this.S(k, a);
    const SB = this.SB;
    const libSquare = SB.setting("libMode") === "square";
    const libAdv = [];
    if (!libSquare) {
      libAdv.push(this.field(S("optLibWidthMode"), this.seg("libWidthMode", SB.SCHEMA.libWidthMode.values, "libWidth_", { rerender: true, tooltips: true }), S("infoLibWidthMode")));
      if (SB.setting("libWidthMode") === "fixed") {
        libAdv.push(this.field(S("optLibWidth"), this.rangeSingle("libWidth", { step: 10, unit: "px" })));
      }
    }
    return this.featureCard({ title: S("secLibraryTab"), info: S("infoLibraryTab"), desc: S("cardLibraryTab"),
      keys: ["libMode", "libUnfold", "libWidthMode", "libWidth", "libPath"] },
    this.field(S("optLibMode"), this.seg("libMode", SB.SCHEMA.libMode.values, "libMode_", { rerender: true })),
    this.field(S("optLibUnfold"), this.seg("libUnfold", SB.SCHEMA.libUnfold.values, "unfold_", { tooltips: true }), S(libSquare ? "infoLibUnfoldSquare" : "infoLibUnfold")),
    this.h("div", { class: "btabs-checks" }, this.check("libPath", "optLibPath", { rerender: true })), this.hint(S("hintLibPath")),
    this.advanced(libAdv));
  },

  /**
   * T14 (advanced function): reading progress in the tab as a bar, a dot,
   * the visible part on the line, or a tint of the tab.
   */
  progressCard() {
    const S = (k, a) => this.S(k, a);
    const SB = this.SB;
    const style = SB.setting("progressStyle");
    const tint = style === "fill";
    const rows = [this.field(S("optProgressStyle"), this.seg("progressStyle", SB.SCHEMA.progressStyle.values, "progStyle_", { rerender: true, tooltips: true }))];
    if (tint) {
      rows.push(this.field(S("optProgressFill"), this.seg("progressFill", SB.SCHEMA.progressFill.values, "progFill_", { rerender: true, tooltips: true })));
    }
    else {
      rows.push(this.field(S("optProgressPosition"), this.seg("progressPosition", SB.SCHEMA.progressPosition.values, "progPos_")),
        this.field(S("optProgressThickness"), this.rangeSingle("progressThickness", { step: 1, unit: "px" }), S("infoProgressThickness")),
        this.h("div", { class: "btabs-checks" }, this.check("progressTrack", "optProgressTrack")));
    }
    rows.push(this.field(S("optProgressColor"), this.seg("progressColorMode", SB.SCHEMA.progressColorMode.values, "progColor_", { rerender: true, tooltips: true })));
    if (SB.setting("progressColorMode") === "custom") {
      rows.push(...this.colorRow("progressColor", S("optProgressColorPick")));
    }
    rows.push(this.field(S("optProgressOpacity"), this.rangeSingle("progressOpacity", { step: 5, unit: "%" })));
    // The visible part (on the line or in the tab) has a smallest size
    if (style === "segment" || (tint && SB.setting("progressFill") === "window")) {
      rows.push(this.field(S("optProgressMinSize"), this.rangeSingle("progressMinSize", { step: 1, unit: "px" }), S("infoProgressMinSize")));
    }
    return this.featureCard({ title: S("secProgress"), info: S("infoReadingProgress"), desc: S("cardProgress"), switchKey: "readingProgress",
      keys: ["progressStyle", "progressFill", "progressPosition", "progressThickness", "progressTrack", "progressColorMode", "progressColor", "progressOpacity", "progressMinSize"] },
    ...rows);
  },

  /** A swatch for a color setting that opens the color picker of the plugin below it. */
  colorRow(key, label) {
    const SB = this.SB;
    const S = (k, a) => this.S(k, a);
    const h = (tag, cls) => this.h(tag, cls ? { class: cls } : {});
    const box = this.h("div", { class: "btabs-accent-picker" });
    const swatch = BetterTabs.Swatches.make(h, this.doc, SB.setting(key), {
      label,
      onPick: () => {
        if (box.firstChild) {
          box.replaceChildren();
          return;
        }
        const picker = new BetterTabs.ColorPicker({ h, S, doc: this.doc }, {
          color: SB.setting(key),
          onInput: (c) => {
            swatch.style.setProperty("--c", c);
            this.win.clearTimeout(this._colorTimer);
            this._colorTimer = this.win.setTimeout(() => this.set(key, c), 80);
          },
          onDone: () => box.replaceChildren(),
        });
        box.append(picker.el);
      },
    });
    swatch.classList.add("btabs-accent-swatch");
    return [this.keyed(this.field(label, swatch), key), box];
  },

  /** Better Tabs' button with the list of open tabs (O1–O5), or Zotero's “List All Tabs” in its place. */
  overviewCard() {
    const S = (k, a) => this.S(k, a);
    const SB = this.SB;
    const on = SB.setting("overviewEnabled");
    const searchOn = SB.setting("overviewSearch");
    // O6: search field pulled out of the button (basic); whether it is pulled out and its width are advanced
    const searchRows = on ? [
      this.h("div", { class: "btabs-checks" }, this.check("overviewSearch", "optOverviewSearch", { rerender: true, info: S("infoOverviewSearch") })),
      searchOn ? this.advanced(this.h("div", { class: "btabs-checks" }, this.check("overviewSearchOpen", "optOverviewSearchOpen", { rerender: true })),
        SB.setting("overviewSearchOpen")
          ? this.field(S("optOverviewSearchWidth"), this.rangeSingle("overviewSearchWidth", { step: 10, unit: "px" }), S("infoOverviewSearchWidth"))
          : null) : null,
    ] : [];
    // Switched off: Zotero's own button with its list of tabs
    return this.featureCard({ title: S("secOverview"), info: S("infoOverview"), desc: S("cardOverview"), switchKey: "overviewEnabled",
      keys: ["overviewPosition", "overviewWidth", "sortReading", "sortRanking", "searchScope", "overviewSearch", "overviewSearchOpen", "overviewSearchWidth", "overviewInlineWidth"] },
    on ? this.field(S("optOverviewPosition"), this.seg("overviewPosition", SB.SCHEMA.overviewPosition.values, "ovpos_")) : null,
    on ? this.subsection(S("subOverviewList"), this.hint(S("hintOverview")),
      // O8: where the search looks (also with the magnifier of the search field)
      this.field(S("optSearchScope"), this.menu("searchScope", SB.SCHEMA.searchScope.values, "scope_"), S("infoSearchScope")),
      this.advanced(this.h("div", { class: "btabs-checks" }, ...this.sourceChecks()),
        this.field(S("optOverviewWidth"), this.rangeSingle("overviewWidth", { step: 10, unit: "px" }), S("infoOverviewWidth")))) : null,
    ...searchRows);
  },

  /**
   * O5: sorting and filtering by reading time (Ethereal Style) and ranking
   * (Publication Rankings) appear in the menus of the list only when switched
   * on here. Without the plugin the box is grayed out with a note.
   */
  sourceChecks() {
    const S = (k, a) => this.S(k, a);
    const I = this.SB.Integrations;
    const es = I.Ethereal.state();
    const rows = [];
    const add = (key, label, info, ok, note) => {
      const cb = this.check(key, label, { info: S(info) });
      if (!ok) {
        const box = cb.localName === "checkbox" ? cb : cb.querySelector("checkbox");
        box && box.setAttribute("disabled", "true");
      }
      rows.push(cb);
      if (!ok) {
        rows.push(this.hint(S(note)));
      }
    };
    add("sortReading", "optSortReading", "infoSortReading", es === "ok", es === "off" ? "needEtherealOff" : "needEthereal");
    add("sortRanking", "optSortRanking", "infoSortRanking", I.Rankings.available(), "needRankings");
    return rows;
  },

  /**
   * Size of the preview on hover: a part from the title down (width and
   * height) or a whole page (width; the height follows the page), with a
   * sample that follows at once.
   */
  hoverPreviewRows() {
    const SB = this.SB;
    const custom = SB.setting("hoverPreviewSize") === "custom";
    const rows = [this.field(this.S("optHoverPreviewSize"), this.seg("hoverPreviewSize", SB.SCHEMA.hoverPreviewSize.values, "hpSize_", { rerender: true, tooltips: true }))];
    const adv = [];
    const sample = this.hoverPreviewSample();
    const box = sample.firstChild;
    const keys = custom ? ["hoverPreviewWidth", "hoverPreviewHeight"] : ["hoverPreviewPageWidth"];
    const sync = () => {
      box.style.width = SB.setting(custom ? "hoverPreviewWidth" : "hoverPreviewPageWidth") + "px";
      custom && (box.style.height = SB.setting("hoverPreviewHeight") + "px");
    };
    for (const key of keys) {
      const range = this.rangeSingle(key, { step: 10, unit: "px" });
      const follow = () => {
        const v = Number(range.querySelector("input[type=range]").value) || SB.setting(key);
        box.style[key === "hoverPreviewHeight" ? "height" : "width"] = v + "px";
      };
      range.addEventListener("input", follow);
      range.addEventListener("click", () => this.win.setTimeout(sync, 100));
      adv.push(this.field(this.S(key === "hoverPreviewHeight" ? "optHoverPreviewHeight" : "optHoverPreviewWidth"), range));
    }
    // H3: scroll through the document in the preview (an additional function); the page number is an advanced option
    const scroll = SB.setting("hoverPreviewScroll");
    const scrollRow = this.h("div", { class: "btabs-checks" }, this.check("hoverPreviewScroll", "optHoverPreviewScroll", { rerender: true, info: this.S("infoHoverPreviewScroll") }));
    scroll && adv.push(this.h("div", { class: "btabs-checks" }, this.check("hoverPreviewPageNumber", "optHoverPreviewPageNumber")),
      this.field(this.S("optHoverPreviewGrow"), this.seg("hoverPreviewGrow", SB.SCHEMA.hoverPreviewGrow.values, "hpGrow_"), this.S("infoHoverPreviewGrow")));
    rows.push(this.hint(this.S(custom ? "infoHoverPreviewCustom" : "infoHoverPreviewPage")), sample, scrollRow, this.advanced(adv));
    return rows;
  },

  /** A sample of the preview on hover: a whole page, or the part with title and authors in the chosen size. */
  hoverPreviewSample() {
    const SB = this.SB;
    const custom = SB.setting("hoverPreviewSize") === "custom";
    const box = this.h("div", { class: "btabs-hp-sample" + (custom ? " btabs-hp-custom" : " btabs-hp-whole"), "aria-hidden": "true" });
    box.style.width = (custom ? SB.setting("hoverPreviewWidth") : SB.setting("hoverPreviewPageWidth")) + "px";
    if (custom) {
      box.style.height = SB.setting("hoverPreviewHeight") + "px";
    }
    const page = this.h("div", { class: "btabs-hp-page" },
      this.h("div", { class: "btabs-hp-l btabs-hp-journal" }),
      this.h("div", { class: "btabs-hp-l btabs-hp-title" }),
      this.h("div", { class: "btabs-hp-l btabs-hp-title btabs-hp-short" }),
      this.h("div", { class: "btabs-hp-l btabs-hp-authors" }),
      ...Array.from({ length: custom ? 6 : 16 }, (_, i) => this.h("div", { class: "btabs-hp-l btabs-hp-text" + (i % 5 === 4 ? " btabs-hp-short" : "") })));
    box.append(page);
    return this.h("div", { class: "btabs-hp-row" }, box);
  },

  /**
   * Accent color of Better Tabs (highlights, drop line, reading progress):
   * Zotero's blue by default, Tab Teal, gray or a custom color. The icons
   * (library, stack) follow it or get a color of their own. An advanced card
   * (design system 1.6).
   */
  accentCard() {
    const S = (k, a) => this.S(k, a);
    const SB = this.SB;
    const rows = [this.field(S("optAccent"), this.seg("accentMode", SB.SCHEMA.accentMode.values, "accent_", { rerender: true, tooltips: true }), S("infoAccentMode"))];
    if (SB.setting("accentMode") === "custom") {
      rows.push(...this.colorRow("accentColor", S("optAccentColor")));
    }
    // The card is advanced as a whole: the color of the icons is a row of it, without a block “Advanced” of its own
    rows.push(this.field(S("optIconColor"), this.seg("iconColor", SB.SCHEMA.iconColor.values, "iconColor_", { rerender: true, tooltips: true }), S("infoIconColor")));
    if (SB.setting("iconColor") === "custom") {
      rows.push(...this.colorRow("iconColorCustom", S("optIconColorCustom")));
    }
    return this.featureCard({ title: S("secAccent"), info: S("infoAccent"), desc: S("cardAccent"), keys: ["accentMode", "accentColor", "iconColor", "iconColorCustom"] },
      ...rows);
  },

  // --- Tab “Groups” --------------------------------------------------------

  renderGroupsPage(panel) {
    const S = (k, a) => this.S(k, a);
    const SB = this.SB;

    const pal = SB.palette(SB.setting("groupPalette"));
    const paletteBtn = this.h("button", {
      class: "btabs-pal-row btabs-pal-pick",
      "aria-haspopup": "true",
      title: S("optPaletteTip"),
      on: { click: () => this.openPaletteMenu(paletteBtn) },
    }, this.h("span", { class: "btabs-pal-title", text: S(pal.key) }), this.paletteDots(pal.colors, pal.custom));

    // Look (D1, D3, D5), in the order of the design system: the main choices (style of the group tab and of its tabs), then
    // what else the group shows (icon, colors, number of tabs, a tab shown alone), each one row with its label and no
    // heading of its own; the block “Advanced”: strength and opacity of these markings, a style of its own while
    // collapsed and the space between groups
    const differs = SB.setting("headStyleCollapsed") !== "same";
    const lookRows = [
      this.field(S(differs ? "optHeadStyleExpanded" : "optHeadStyle"), this.styleMenu("headStyle", true)),
      this.field(S("optMemberStyle"), this.styleMenu("memberStyle", false), S("infoMemberStyle")),
      this.field(S("optGroupIcon"), this.groupIconSegs(), S("infoGroupIcon")),
      this.field(S("optPalette"), paletteBtn, S("infoGroupColors")),
    ];
    if (pal.custom) {
      lookRows.push(...this.customPaletteRows());
    }
    lookRows.push(
      // Number of tabs: one choice of three (off by default)
      this.field(S("optGroupCount"), this.seg("groupCount", SB.SCHEMA.groupCount.values, "count_")),
      // A tab shown alone: beside its collapsed group tab, or of a pinned group
      this.field(S("optGuestStyle"), this.seg("guestStyle", SB.SCHEMA.guestStyle.values, "guest_", { tooltips: true }), S("infoGuest")));
    const lookAdv = [
      this.field(S("optMarkSize"), this.rangeSingle("markSize", { step: 1 }), S("infoMarkSize")),
      this.field(S("optMarkOpacity"), this.rangeSingle("markOpacity", { step: 5, unit: "%" }), S("infoMarkOpacity")),
      this.field(S("optHeadStyleCollapsed"), this.styleMenu("headStyleCollapsed", true), S("infoHeadStyleCollapsed")),
      this.h("div", { class: "btabs-checks" }, this.check("groupSpacing", "optGroupSpacing")),
    ];

    // Close button after dwelling on a group tab or a pinned element (its delay is in the card “Timing and Animations”); one
    // row without a heading (design system: a heading only for a part with two rows or a block “Advanced” of its own),
    // the question before closing only while the button is on
    const dwellRow = this.h("div", { class: "btabs-checks" },
      this.check("dwellClose", "optDwellClose", { rerender: true, info: S("infoDwellClose") + "\n\n" + S("infoDwellCloseTiming") }),
      SB.setting("dwellClose") ? this.check("dwellCloseConfirm", "optDwellCloseConfirm", { info: S("infoDwellCloseConfirm") }) : null);

    panel.append(
      this.previewCard(),
      // Groups: the switch for all of groups, how groups are made and how they move (G1, G3, D3)
      this.featureCard({ title: S("secGroupBehavior"), info: S("infoGroups"), desc: S("cardGroupBehavior"), switchKey: "groupsEnabled",
        keys: ["dragToGroup", "dwellClose", "dwellCloseConfirm", "guestTab"] },
        this.h("div", { class: "btabs-checks" },
          this.check("dragToGroup", "optDragToGroup", { info: S("hintDragToGroup") }),
          this.check("guestTab", "optGuestTab", { info: S("infoGuestTab") })),
        dwellRow),
      // Look: markings, icon, colors, number of tabs
      this.featureCard({ title: S("secGroupLook"), info: S("infoGroupLook"), desc: S("cardGroupLook"),
        keys: ["headStyle", "headStyleCollapsed", "memberStyle", "markSize", "markOpacity", "groupSpacing",
          "groupIcon", "groupPalette", "customPalette", "groupCount", "guestStyle"] },
      ...lookRows,
      this.advanced(lookAdv)),
      this.pinnedGroupsCard(),
      this.featureCard({ title: S("secAutoGroup"), info: S("infoAutoGroupCard"), desc: S("cardAutoGroup"), switchKey: "autoGroupEnabled", keys: ["autoGroup", "autoGroupTags"] }, ...this.autoGroupRows()),
      this.featureCard({ title: S("secSavedGroups"), info: S("infoSavedGroups"), desc: S("cardSavedGroups"), switchKey: "savedGroupsEnabled", keys: ["saveOnClose"] },
        this.h("div", { class: "btabs-checks" }, this.check("saveOnClose", "optSaveOnClose"))),
    );
  },

  /**
   * P2: how a pinned group looks (a square with an icon, or its group tab
   * with the name) and how the square unfolds on hover. Only while pinning
   * is on (card “Pinned Tabs”).
   */
  pinnedGroupsCard() {
    const S = (k, a) => this.S(k, a);
    const SB = this.SB;
    if (!SB.setting("pinEnabled")) {
      return this.featureCard({ title: S("secPinnedGroups"), info: S("infoPinnedGroups"), desc: S("cardPinnedGroups"), keys: ["pinnedGroupShape", "pinGroupUnfold", "pinUnfoldCount", "pinGroupIcon", "pinActiveMark"] },
        this.hint(S("hintPinnedGroupsOff")));
    }
    const square = SB.setting("pinnedGroupShape") === "square";
    const rows = [this.field(S("optPinnedGroupShape"), this.seg("pinnedGroupShape", SB.SCHEMA.pinnedGroupShape.values, "pinShape_", { rerender: true, tooltips: true }))];
    const adv = [];
    if (square) {
      // Only the square unfolds; with its name a pinned group is as wide as its group tab already
      rows.push(this.field(S("optPinGroupUnfold"), this.seg("pinGroupUnfold", SB.SCHEMA.pinGroupUnfold.values, "unfold_", { rerender: true, tooltips: true }), S("infoPinGroupUnfold")));
      if (SB.setting("pinGroupUnfold") !== "off") {
        rows.push(this.h("div", { class: "btabs-checks" }, this.check("pinUnfoldCount", "optPinUnfoldCount")));
      }
      adv.push(this.field(S("optPinGroupIcon"), this.seg("pinGroupIcon", SB.SCHEMA.pinGroupIcon.values, "pinIcon_")));
    }
    rows.push(this.field(S("optPinActiveMark"), this.seg("pinActiveMark", SB.SCHEMA.pinActiveMark.values, "pinActive_", { tooltips: true }), S("infoPinActiveMark")));
    return this.featureCard({ title: S("secPinnedGroups"), info: S("infoPinnedGroups"), desc: S("cardPinnedGroups"), keys: ["pinnedGroupShape", "pinGroupUnfold", "pinUnfoldCount", "pinGroupIcon", "pinActiveMark"] },
      ...rows, this.advanced(adv));
  },

  /** Choice of the group icon: the icons with their names. */
  groupIconSegs() {
    const SB = this.SB;
    return this.keyed(this.segments(SB.SCHEMA.groupIcon.values.map(v => ({
      value: v,
      tooltip: this.S("gicon_" + v + "Tip"),
      label: v === "off" ? this.S("gicon_off")
        : this.h("span", { class: "btabs-seg-ico" }, SB.Icons.group(this.doc, 16, v), this.h("span", { text: this.S("gicon_" + v) })),
    })), SB.setting("groupIcon"), v => this.set("groupIcon", v), this.S("optGroupIcon")), "groupIcon");
  },

  /**
   * Palette “Custom”: eight places; the colors stand from the left, free places
   * are gray with a “+”. A click on a color or a free place opens the color
   * picker of Better Annotations below; a color can be removed there.
   */
  customPaletteRows() {
    const S = (k, a) => this.S(k, a);
    const SB = this.SB;
    const colors = (SB.setting("customPalette") || []).slice(0, 8);
    const h = (tag, cls) => this.h(tag, cls ? { class: cls } : {});
    const box = this.h("div", { class: "btabs-accent-picker btabs-cpal-picker" });
    const row = this.h("div", { class: "btabs-sws btabs-cpal" });
    // An empty custom palette is no palette: the default palette is chosen again
    const wipe = () => this.own(() => SB.Store.setSettings({ customPalette: [], groupPalette: SB.SCHEMA.groupPalette.def }));
    const open = (index) => {
      if (this._cpalIndex === index && box.firstChild) {
        box.replaceChildren();
        this._cpalIndex = null;
        return;
      }
      this._cpalIndex = index;
      box.replaceChildren();
      const adding = index >= colors.length;
      // A new color starts from Better Tabs' color for this place
      const start = adding ? SB.PALETTES[0].colors[colors.length] : colors[index];
      let pos = adding ? -1 : index;
      const write = (c) => {
        const list = (SB.setting("customPalette") || []).slice(0, 8);
        if (pos < 0) {
          list.push(c);
          pos = list.length - 1;
        }
        else {
          list[pos] = c;
        }
        return this.set("customPalette", list);
      };
      const picker = new SB.ColorPicker({ h, S, doc: this.doc }, {
        color: start,
        onInput: (c) => {
          this.win.clearTimeout(this._cpalTimer);
          this._cpalTimer = this.win.setTimeout(() => write(c), 80);
        },
        onDone: async () => {
          this.win.clearTimeout(this._cpalTimer);
          await write(picker.color);
          this._cpalIndex = null;
          this.render();
        },
        onRemove: adding ? null : async () => {
          this.win.clearTimeout(this._cpalTimer);
          const list = (SB.setting("customPalette") || []).slice(0, 8);
          list.splice(index, 1);
          await (list.length ? this.set("customPalette", list) : wipe());
          this._cpalIndex = null;
          this.render();
        },
      });
      box.append(picker.el);
    };
    for (let i = 0; i < 8; i++) {
      if (i < colors.length) {
        row.append(SB.Swatches.make(h, this.doc, colors[i], { label: S("colorN", { n: i + 1 }), onPick: () => open(i) }));
      }
      else {
        row.append(SB.Swatches.custom(h, this.doc, S("cpalAdd"), () => open(i)));
      }
    }
    // Delete all own colors: a button after the last place
    const del = this.h("button", {
      class: "btabs-icon-btn btabs-cpal-del",
      title: S("cpalClear"),
      "aria-label": S("cpalClear"),
      on: {
        click: async () => {
          this.win.clearTimeout(this._cpalTimer);
          this._cpalIndex = null;
          await wipe();
          this.render();
        },
      },
    }, SB.Icons.make(this.doc, "trash", 14));
    del.disabled = !colors.length;
    row.append(del);
    return [this.field(S("optCustomPalette"), row, S("infoCustomPalette")), box];
  },

  /** Automatic grouping (A2–A4): what decides the group, the tags for “Chosen tags”. */
  autoGroupRows() {
    const S = (k, a) => this.S(k, a);
    const SB = this.SB;
    const auto = SB.setting("autoGroup");
    const rows = [this.field(S("optAutoGroup"), this.menu("autoGroup", SB.SCHEMA.autoGroup.values, "auto_", { rerender: true }), S("infoAutoGroup"))];
    if (auto === "tags") {
      const input = this.h("input", {
        type: "text",
        class: "btabs-text",
        value: (SB.setting("autoGroupTags") || []).join(", "),
        placeholder: S("optAutoGroupTagsPlaceholder"),
        on: {
          change: () => this.set("autoGroupTags", input.value.split(",").map(t => t.trim()).filter(Boolean)),
        },
      });
      rows.push(this.field(S("optAutoGroupTags"), input));
    }
    if ((auto === "baProfile" || auto === "baLabel") && !SB.BAIntegration.available()) {
      rows.push(this.h("div", { class: "btabs-notice", text: S("hintBANotActive") }));
    }
    return rows;
  },

  /**
   * Dropdown of the styles of the group tab or of its tabs, in groups of
   * related styles: the group with the default first, “None” last.
   */
  styleMenu(key, head) {
    const groups = head
      ? [["lightFill", "fill"], ["dot", "square"], ["barLeft", "barBottom"], ["border", "borderOuter"], ["glow", "icon"], ["tintText"], ["none"]]
      : [["barLeft", "barBottom", "line"], ["dot", "square"], ["border", "borderOuter", "borderGroup"], ["lightFill", "fill", "area"], ["glow", "icon"],
        ["tintText", "selected", "joined"], ["none"]];
    // A collapsed group tab looks like the expanded one unless it gets a style of its own (default first, design system)
    if (key === "headStyleCollapsed") {
      groups.unshift(["same"]);
    }
    const items = [];
    const shown = new Set(this.levelValues(key, groups.flat()));
    groups.map(g => g.filter(v => shown.has(v))).filter(g => g.length).forEach((g, i) => {
      if (i) {
        items.push("-");
      }
      for (const v of g) {
        const label = v === "icon" ? (head ? "style_iconHead" : "style_iconMember") : v === "fill" && !head ? "style_fillGroup" : "style_" + v;
        items.push({ value: v, label: this.S(label) });
      }
    });
    return this.keyed(this.menulist(items, this.SB.rawSetting(key), v => this.set(key, v, { rerender: key === "memberStyle" || key === "headStyleCollapsed" }), key), key);
  },

  /** Small colors of a palette; the free places of the custom palette as gray squares. */
  paletteDots(colors, custom = false) {
    const box = this.h("span", { class: "btabs-mini" });
    for (const c of colors) {
      const dot = this.h("span");
      dot.style.background = c;
      box.append(dot);
    }
    for (let i = colors.length; custom && i < 8; i++) {
      box.append(this.h("span", { class: "btabs-mini-free" }));
    }
    return box;
  },

  /** Popover with the group palettes (as “Apply Palette” in Better Annotations). */
  openPaletteMenu(anchor) {
    if (this.popover) {
      this.closePopover();
      return;
    }
    const SB = this.SB;
    const current = SB.setting("groupPalette");
    const el = this.h("div", { class: "btabs-popover btabs-palmenu", role: "menu" });
    for (const pal of SB.PALETTES) {
      el.append(this.h("button", {
        class: "btabs-pal-row" + (pal.key === current ? " btabs-pal-on" : ""),
        role: "menuitemradio",
        "aria-checked": pal.key === current ? "true" : "false",
        on: {
          click: () => {
            this.closePopover();
            this.set("groupPalette", pal.key, { rerender: true });
          },
          // The preview shows the palette under the pointer
          mouseenter: () => this.previewChoice("groupPalette", pal.key),
          focus: () => this.previewChoice("groupPalette", pal.key),
        },
      }, this.h("span", { class: "btabs-pal-title", text: this.S(pal.key) }), this.paletteDots(pal.colors, pal.custom)));
    }
    this.openPopover(el, anchor);
  },

  // --- Tab “Pop-ups” -------------------------------------------------------
  // Everything that appears on hover or on a click in the tab bar: tooltip, preview, the list of a group, the tab
  // overview and the library tab with its unfolding. Their delays are under General → Timing and Animations.

  renderPopupsPage(panel) {
    const S = (k, a) => this.S(k, a);
    const SB = this.SB;
    const instant = SB.setting("instantTooltip");

    // Tooltip (T10): Better Tabs' own or Zotero's; two lines of parts for both
    const tipAdv = [];
    if (instant) {
      tipAdv.push(this.h("div", { class: "btabs-checks" }, this.check("previewWithTooltip", "optPreviewWithTooltip", { info: S("infoPreviewWithTooltip"), rerender: true })));
    }
    tipAdv.push(this.field(S("optTooltipAuthors"), this.seg("tooltipAuthors", SB.SCHEMA.tooltipAuthors.values, "citeLength_", { tooltips: true })));

    panel.append(
      this.previewCard(),
      this.featureCard({ title: S("secTooltip"), info: S("infoTooltip"), desc: S("cardTooltip"), switchKey: "tooltipEnabled",
        keys: ["instantTooltip", "previewWithTooltip", "tooltipLine1", "tooltipLine2", "tooltipAuthors"] },
      this.field(S("optTooltipKind"), this.keyed(this.segments([
        { value: "plugin", label: S("tipKind_plugin"), tooltip: S("tipKind_pluginTip") },
        { value: "zotero", label: S("tipKind_zotero"), tooltip: S("tipKind_zoteroTip") },
      ], instant ? "plugin" : "zotero", v => this.set("instantTooltip", v === "plugin", { rerender: true }), S("optTooltipKind")), "instantTooltip")),
      this.field(S("optTooltipLine1"), this.partsChips("tooltipLine1", "optTooltipLine1")),
      this.field(S("optTooltipLine2"), this.partsChips("tooltipLine2", "optTooltipLine2"), S("infoTooltipLine2")),
      this.advanced(tipAdv)),
      this.featureCard({ title: S("secHoverPreview"), info: S("infoHoverPreview"), desc: S("cardHoverPreview"), switchKey: "hoverPreview",
        keys: ["hoverPreviewSize", "hoverPreviewWidth", "hoverPreviewHeight", "hoverPreviewPageWidth", "hoverPreviewScroll", "hoverPreviewPageNumber", "hoverPreviewGrow"] },
      ...this.hoverPreviewRows()),
      this.featureCard({ title: S("secPopout"), info: S("infoPopout"), desc: S("cardPopout"), switchKey: "popoutEnabled",
        keys: ["popoutSize", "popoutWidthMode", "popoutWidth", "popoutOverflow", "popoutTooltip"] },
        this.field(S("optPopoutSize"), this.seg("popoutSize", SB.SCHEMA.popoutSize.values, "size_")),
        this.advanced(
          this.field(S("optPopoutWidthMode"), this.seg("popoutWidthMode", SB.SCHEMA.popoutWidthMode.values, "popWidth_", { rerender: true, tooltips: true }),
            S("infoPopoutWidthMode")),
          SB.setting("popoutWidthMode") === "fixed" ? this.field(S("optPopoutWidth"), this.rangeSingle("popoutWidth", { step: 10, unit: "px" })) : null,
          this.field(S("optPopoutOverflow"), this.seg("popoutOverflow", SB.SCHEMA.popoutOverflow.values, "overflow_"), S("infoPopoutOverflow")),
          this.h("div", { class: "btabs-checks" }, this.check("popoutTooltip", "optPopoutTooltip")))),
      this.overviewCard(),
      this.libraryCard(),
    );
  },

  // --- Tab “General” -------------------------------------------------------
  // Settings that belong to no single function

  renderGeneralPage(panel) {
    const S = (k, a) => this.S(k, a);
    // The preview here too: colors, timing and the switch of the tab bar change what it shows
    panel.append(
      this.previewCard(),
      this.accentCard(),
      this.timingCard(),
      this.featureCard({ title: S("secShortcuts"), info: S("infoShortcuts"), desc: S("cardShortcuts"), switchKey: "shortcutsEnabled", keys: ["shortcuts"] }, this.shortcutRows()),
      this.menusCard(),
      this.featureCard({ title: S("secUndo"), desc: S("cardUndo"), switchKey: "undoEnabled", keys: ["undoSteps"] },
        this.advanced(this.number("undoSteps", "optUndoSteps", 5))),
      this.featureCard({ title: S("secTabBar"), info: S("infoTabBar"), desc: S("cardTabBar"), switchKey: "customTabBar", keys: ["emergencyButton"] },
        this.h("div", { class: "btabs-checks" }, this.check("emergencyButton", "optEmergencyButton"))),
      this.featureCard({ title: S("secBackup"), info: S("infoBackup"), desc: S("cardBackup") },
        this.h("div", { class: "btabs-bar" },
          this.button(S("btnExportSettings"), () => this.exportSettings()),
          this.button(S("btnImportSettings"), () => this.importSettings()))),
      // Reset all settings: last card of the page General in every plugin (design system 1.8, texts of the kit)
      this.featureCard({ title: S("secReset"), info: S("infoResetAll"), desc: S("cardReset") },
        this.h("div", { class: "btabs-bar" }, this.h("span", { class: "btabs-spacer" }),
          this.button(S("btnResetAll"), () => this.onReset()))),
    );
  },

  /**
   * All delays and animations in one place (agreed on 2026-12-01): one delay
   * for everything that appears on hover, the close button after dwelling,
   * animations. Advanced: a delay per element, the time before something
   * disappears, the waiting time when dragging onto a tab, the duration.
   */
  timingCard() {
    const S = (k, a) => this.S(k, a);
    const SB = this.SB;
    const separate = SB.setting("delaysSeparate");
    const anim = SB.setting("animations");
    const ms = (key, label, info, step = 50) => this.field(S(label), this.rangeSingle(key, { step, unit: "ms" }), info ? S(info) : null);
    const rows = [];
    if (!separate) {
      rows.push(ms("hoverDelay", "optHoverDelay", "infoHoverDelay"));
    }
    rows.push(ms("dwellCloseDelay", "optDwellCloseDelay", "infoDwellCloseDelay", 250),
      this.h("div", { class: "btabs-checks" }, this.check("animations", "optAnimations", { rerender: true, info: S("infoAnimations") })));
    // The system asks for reduced motion: say what Better Tabs does, with the choice to follow the system
    if (anim && SB.systemReducesMotion(this.win)) {
      rows.push(this.h("div", { class: "btabs-notice" }, S(SB.setting("ignoreReducedMotion") ? "hintReducedMotionOn" : "hintReducedMotion"),
        this.h("div", { class: "btabs-checks btabs-notice-check" }, this.check("ignoreReducedMotion", "optIgnoreReducedMotion", { rerender: true }))));
    }
    const adv = [this.h("div", { class: "btabs-checks" }, this.check("delaysSeparate", "optDelaysSeparate", { rerender: true, info: S("infoDelaysSeparate") }))];
    if (separate) {
      adv.push(ms("tooltipDelay", "optDelayTooltip", "infoDelayTooltip"),
        ms("hoverPreviewDelay", "optDelayPreview", "infoDelayPreview"),
        ms("popoutDelay", "optDelayPopout"),
        ms("pinnedNameDelay", "optDelayUnfold", "infoDelayUnfold"));
    }
    adv.push(ms("hideDelay", "optHideDelay", "infoHideDelay"), ms("dragDwell", "optDragDwell", "infoDragDwell"));
    if (anim) {
      adv.push(ms("animationDuration", "optAnimationDuration", "infoAnimationDuration", 10));
    }
    return this.featureCard({ title: S("secTiming"), info: S("infoTiming"), desc: S("cardTiming"),
      keys: ["hoverDelay", "dwellCloseDelay", "animations", "ignoreReducedMotion", "delaysSeparate", "tooltipDelay", "hoverPreviewDelay", "popoutDelay",
        "pinnedNameDelay", "hideDelay", "dragDwell", "animationDuration"] },
    ...rows, this.advanced(adv));
  },

  /**
   * Menus (agreed on 2026-12-01): every entry Better Tabs adds to Zotero's
   * menus, each on by default and removable; the properties of the entries
   * of collections (subcollections, the question before many documents)
   * are advanced. A separator of Better Tabs goes when all its entries go.
   */
  menusCard() {
    const S = (k, a) => this.S(k, a);
    const SB = this.SB;
    const checks = (...list) => this.h("div", { class: "btabs-checks" }, ...list);
    const collAny = SB.setting("menuCollectionOpenAll") || SB.setting("menuCollectionOpenGroup");
    return this.featureCard({ title: S("secMenus"), info: S("infoMenus"), desc: S("cardMenus"),
      keys: ["menuTabPin", "menuTabNewGroup", "menuTabAddToGroup", "menuTabRemoveFromGroup", "menuTabCloseMarked", "menuTabUndo", "menuTabPreview",
        "menuCollectionOpenAll", "menuCollectionOpenGroup", "collectionSubcollections", "collectionOpenLimit", "menuViewActions", "menuViewSettings"] },
    this.subsection([S("subMenuTab"), S("infoMenuTab")], checks(
      this.check("menuTabPin", "optMenuTabPin"),
      this.check("menuTabNewGroup", "optMenuTabNewGroup"),
      this.check("menuTabAddToGroup", "optMenuTabAddToGroup"),
      this.check("menuTabRemoveFromGroup", "optMenuTabRemoveFromGroup"),
      this.check("menuTabCloseMarked", "optMenuTabCloseMarked", { info: S("infoMenuTabCloseMarked") }),
      this.check("menuTabUndo", "optMenuTabUndo"),
      this.check("menuTabPreview", "optMenuTabPreview", { info: S("infoMenuTabPreview") }))),
    this.subsection([S("subMenuCollection"), S("infoMenuCollection")],
      checks(
        this.check("menuCollectionOpenAll", "optMenuCollectionOpenAll", { rerender: true }),
        this.check("menuCollectionOpenGroup", "optMenuCollectionOpenGroup", { rerender: true, info: S("infoMenuCollectionOpenGroup") })),
      collAny ? this.advanced(
        checks(this.check("collectionSubcollections", "optCollectionSubcollections")),
        this.number("collectionOpenLimit", "optCollectionOpenLimit", 1)) : null),
    this.subsection([S("subMenuView"), S("infoMenuView")], checks(
      this.check("menuViewActions", "optMenuViewActions"),
      this.check("menuViewSettings", "optMenuViewSettings", { info: S("infoMenuViewSettings") }))));
  },

  // --- Shortcuts (K1) -------------------------------------------------------

  /** One row per action: name, button with the shortcut (click to record), clear, warning. */
  shortcutRows() {
    const SB = this.SB;
    const K = SB.Shortcuts;
    const S = (k, a) => this.S(k, a);
    const mainWin = Zotero.getMainWindow && Zotero.getMainWindow();
    const rows = this.h("div", { class: "btabs-keys" });
    for (const [action, def] of Object.entries(K.ACTIONS)) {
      const combo = K.get(action);
      const conflict = K.conflict(mainWin, action, combo);
      const keyBtn = this.h("button", {
        class: "btabs-key" + (combo ? "" : " btabs-key-empty") + (conflict ? " btabs-key-warn" : ""),
        title: S("keyRecordTip"),
        on: { click: () => this.recordShortcut(action, keyBtn) },
      }, this.h("span", { class: "btabs-key-text", text: combo ? K.format(combo) : S("keyNone") }));
      // × inside the field, right-aligned, as the close buttons of Better Annotations
      const clear = this.h("button", {
        class: "btabs-x btabs-key-clear",
        title: S("keyClear"),
        "aria-label": S("keyClear"),
        on: { click: () => this.own(() => K.set(action, "")).then(() => this.render()) },
      }, this.SB.Icons.make(this.doc, "close", 14));
      clear.hidden = !combo;
      rows.append(this.h("div", { class: "btabs-key-row" },
        this.h("span", { class: "btabs-key-label", text: S(def.label) }),
        this.h("span", { class: "btabs-key-ctl" }, keyBtn, clear),
        conflict ? this.h("div", { class: "btabs-key-note", text: S("keyConflict", { name: conflict }) }) : null));
    }
    rows.append(this.hint(S("hintShortcuts")));
    return rows;
  },

  /** Wait for a key combination; Esc cancels, Backspace or Delete removes the shortcut. */
  recordShortcut(action, btn) {
    const K = this.SB.Shortcuts;
    const S = (k, a) => this.S(k, a);
    const label = btn.querySelector(".btabs-key-text") || btn;
    label.textContent = S("keyPress");
    btn.classList.add("btabs-key-rec");
    const done = () => {
      this.win.removeEventListener("keydown", onKey, true);
      btn.removeEventListener("blur", onBlur);
    };
    const onBlur = () => {
      done();
      this.render();
    };
    const onKey = async (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.key === "Escape") {
        onBlur();
        return;
      }
      if ((e.key === "Backspace" || e.key === "Delete") && !e.ctrlKey && !e.metaKey && !e.altKey) {
        done();
        await this.own(() => K.set(action, ""));
        this.render();
        return;
      }
      const combo = K.fromEvent(e);
      if (!combo) {
        return; // a modifier alone: keep waiting
      }
      if (!K.valid(combo)) {
        label.textContent = S("keyNeedsModifier");
        return;
      }
      done();
      await this.own(() => K.set(action, combo));
      this.render();
    };
    this.win.addEventListener("keydown", onKey, true);
    btn.addEventListener("blur", onBlur);
    btn.focus();
  },

  // --- Export and import of the settings (E1) ---------------------------------

  async pickFile(save, defaultName) {
    let FilePicker = null;
    try {
      FilePicker = ChromeUtils.importESModule("chrome://zotero/content/modules/filePicker.mjs").FilePicker;
    }
    catch (e) {
      this.SB.logError(e);
    }
    if (!FilePicker) {
      return null;
    }
    const fp = new FilePicker();
    fp.init(this.win, save ? this.S("btnExportSettings") : this.S("btnImportSettings"), save ? fp.modeSave : fp.modeOpen);
    fp.appendFilter("JSON", "*.json");
    if (save) {
      fp.defaultString = defaultName;
    }
    const rv = await fp.show();
    return rv === fp.returnOK || rv === fp.returnReplace ? fp.file : null;
  },

  async exportSettings() {
    try {
      const date = new Date().toISOString().slice(0, 10);
      const path = await this.pickFile(true, "Better Tabs - " + this.S("exportFileName") + " " + date + ".json");
      if (!path) {
        return;
      }
      await Zotero.File.putContentsAsync(path, JSON.stringify(this.Store.exportSettings(), null, 2));
      this.notice = this.S("exportDone");
      this.render();
    }
    catch (e) {
      this.SB.logError(e);
      this.alert(this.S("saveError", { msg: e.message }));
    }
  },

  async importSettings() {
    try {
      const path = await this.pickFile(false);
      if (!path) {
        return;
      }
      const obj = JSON.parse(await Zotero.File.getContentsAsync(path));
      if (!this.confirm(this.S("btnImportSettings"), this.S("importConfirm"), this.S("btnImportShort"))) {
        return;
      }
      const n = await this.own(() => this.Store.importSettings(obj));
      this.notice = this.S("importDone", { n });
      this.render();
    }
    catch (e) {
      this.SB.logError(e);
      this.alert(this.S("importError", { msg: e.message }));
    }
  },

  async onReset() {
    if (!this.confirm(this.S("btnResetAll").replace("…", ""), this.S("resetAllConfirm"), this.S("secReset"))) {
      return;
    }
    await this.own(() => this.Store.resetSettings());
    this.notice = this.S("resetAllDone");
    this.render();
  },
});
