/* Better Tabs – settings page: content of the tabs
 *
 * Structure agreed on 2026-11-21 (see ROADMAP.md): Tabs, Groups, Vertical
 * Tabs, Organize, Advanced, About. Every card belongs to one or more
 * functions of the roadmap; while a function has no effect yet, its card
 * shows “Planned” with the roadmap ID. All values are saved already, so the
 * defaults can be checked and kept.
 */

/* global Zotero, BetterTabs */

Object.assign(BetterTabs.PaneController.prototype, {
  renderPage(id, panel) {
    this._pageKeys = new Set();
    const out = this.renderPageContent(id, panel);
    if (id !== "about" && id !== "advanced") {
      const title = (this.TABS.find(([t]) => t === id) || [])[1];
      const row = this.pageResetRow(title ? this.S(title) : "");
      row && panel.append(row);
    }
    this._pageKeys = null;
    return out;
  },

  renderPageContent(id, panel) {
    switch (id) {
      case "tabs":
        return this.renderTabsPage(panel);
      case "groups":
        return this.renderGroupsPage(panel);
      case "vertical":
        return this.renderVerticalPage(panel);
      case "organize":
        return this.renderOrganizePage(panel);
      case "advanced":
        return this.renderAdvancedPage(panel);
      case "about":
        return this.renderAbout(panel);
    }
    return null;
  },

  // --- Shared pieces -------------------------------------------------------

  /** Card with the live preview; stays at the top while scrolling. */
  previewCard(mode = "bar") {
    const S = (k, a) => this.S(k, a);
    const preview = new BetterTabs.Preview(this, mode);
    this.previews.push(preview);
    const card = this.card(S("secPreview"), S("infoPreview"), null,
      this.h("div", { class: "btabs-box" }, preview.el),
      this.hint(S(mode === "popout" ? "previewPopoutHint" : "previewHint")));
    card.classList.add("btabs-pv-card");
    return card;
  },

  seg(key, values, labelPrefix, { rerender = false, tooltips = false } = {}) {
    return this.segments(
      values.map(v => ({ value: v, label: this.S(labelPrefix + v), tooltip: tooltips ? this.S(labelPrefix + v + "Tip") : null })),
      this.SB.setting(key),
      v => this.set(key, v, { rerender }),
    );
  },

  check(key, labelKey, { rerender = false } = {}) {
    return this.checkbox(this.S(labelKey), this.SB.setting(key) === true, v => this.set(key, v, { rerender }));
  },

  number(key, labelKey, step = 1) {
    const rule = this.SB.SCHEMA[key];
    return this.field(this.S(labelKey), this.stepper(this.SB.setting(key), rule.min, rule.max, this.S(labelKey),
      v => this.set(key, v), rule.def, step));
  },

  menu(key, values, labelPrefix, { rerender = false } = {}) {
    return this.menulist(values.map(v => ({ value: v, label: this.S(labelPrefix + v) })), this.SB.setting(key),
      v => this.set(key, v, { rerender }));
  },

  /** Parts as buttons, switched on in the order of the clicks; the number shows the position. */
  partsChips(key, labelKey) {
    const SB = this.SB;
    const parts = SB.setting(key) || [];
    return this.h("div", { class: "btabs-parts", role: "group", "aria-label": this.S(labelKey) },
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
      }));
  },

  // --- Tab “Tabs” ----------------------------------------------------------

  renderTabsPage(panel) {
    const S = (k, a) => this.S(k, a);
    const SB = this.SB;
    const format = SB.setting("titleFormat");

    // Labels: parts are toggled in the order of the clicks; the number shows the position
    let labelRows = [];
    if (format === "parts") {
      const chips = this.partsChips("titleParts", "optTitleParts");
      labelRows = [
        this.field(S("optTitleParts"), chips, S("infoTitleParts")),
        this.field(S("optTitleSeparator"), (() => {
          const segs = this.seg("titleSeparator", SB.SCHEMA.titleSeparator.values, "sep_");
          segs.classList.add("btabs-sepsegs");
          return segs;
        })()),
      ];
    }
    else if (format === "citation") {
      labelRows = [this.field(S("optCitationLength"), this.seg("citationLength", SB.SCHEMA.citationLength.values, "citeLength_", { tooltips: true }))];
    }

    // Library tab (T8): its own size, the path of the collection, or a square button
    const libSquare = SB.setting("libMode") === "square";
    const libRows = [this.field(S("optLibMode"), this.seg("libMode", SB.SCHEMA.libMode.values, "libMode_", { rerender: true }))];
    if (libSquare) {
      libRows.push(this.h("div", { class: "btabs-checks" }, this.check("libHoverExpand", "optLibHoverExpand")));
    }
    else {
      libRows.push(this.field(S("optLibWidthMode"), this.seg("libWidthMode", SB.SCHEMA.libWidthMode.values, "libWidth_", { rerender: true, tooltips: true })));
      if (SB.setting("libWidthMode") === "fixed") {
        libRows.push(this.number("libWidth", "optLibWidth", 10));
      }
      else if (SB.setting("libWidthMode") === "range") {
        const pair = SB.setting("libPath") ? ["libPathMinWidth", "libPathMaxWidth"] : ["libMinWidth", "libMaxWidth"];
        libRows.push(this.field(S(SB.setting("libPath") ? "optLibRangePath" : "optLibRange"),
          this.rangePair(pair[0], pair[1], { sliderMin: 60, sliderMax: 400 }), S("infoLibRange")));
      }
    }
    libRows.push(this.h("div", { class: "btabs-checks" }, this.check("libPath", "optLibPath", { rerender: true })), this.hint(S("hintLibPath")));

    panel.append(
      this.previewCard("bar"),
      this.featureCard({ title: S("secLabels"), info: S("infoLabels"), desc: S("cardLabels"),
        keys: ["titleFormat", "titleParts", "titleSeparator", "citationLength"] },
      this.field(S("optTitleFormat"), this.menu("titleFormat", SB.SCHEMA.titleFormat.values, "fmt_", { rerender: true })),
      ...labelRows),
      this.featureCard({ title: S("secShape"), info: S("infoShape"), desc: S("cardShape"),
        keys: ["tabMinWidth", "tabMaxWidth", "tabTextSize", "showIcon", "twoLines"] },
      this.field(S("optTabWidth"), this.rangePair("tabMinWidth", "tabMaxWidth", { sliderMin: 60, sliderMax: 300 }), S("infoTabWidth")),
      this.field(S("optTabTextSize"), this.seg("tabTextSize", SB.SCHEMA.tabTextSize.values, "textSize_")),
      this.h("div", { class: "btabs-checks" },
        this.check("showIcon", "optShowIcon"),
        this.check("twoLines", "optTwoLines"))),
      this.featureCard({ title: S("secTooltip"), info: S("infoTooltip"), desc: S("cardTooltip"),
        keys: ["instantTooltip", "tooltipLine1", "tooltipLine2", "tooltipAuthors"] },
      this.field(S("optTooltipKind"), this.segments([
        { value: "plugin", label: S("tipKind_plugin"), tooltip: S("tipKind_pluginTip") },
        { value: "zotero", label: S("tipKind_zotero"), tooltip: S("tipKind_zoteroTip") },
      ], SB.setting("instantTooltip") ? "plugin" : "zotero", v => this.set("instantTooltip", v === "plugin"), S("optTooltipKind"))),
      this.field(S("optTooltipLine1"), this.partsChips("tooltipLine1", "optTooltipLine1")),
      this.field(S("optTooltipLine2"), this.partsChips("tooltipLine2", "optTooltipLine2"), S("infoTooltipLine2")),
      this.field(S("optTooltipAuthors"), this.seg("tooltipAuthors", SB.SCHEMA.tooltipAuthors.values, "citeLength_", { tooltips: true }))),
      this.featureCard({ title: S("secLibraryTab"), info: S("infoLibraryTab"), desc: S("cardLibraryTab"),
        keys: ["libMode", "libWidthMode", "libWidth", "libMinWidth", "libMaxWidth", "libPathMinWidth", "libPathMaxWidth", "libPath", "libHoverExpand"] }, ...libRows),
      this.featureCard({ title: S("secLayout"), desc: S("cardLayout"), keys: ["tabAlign", "separatorLibrary"] },
        this.field(S("optTabAlign"), this.seg("tabAlign", SB.SCHEMA.tabAlign.values, "align_")),
        this.h("div", { class: "btabs-checks" }, this.check("separatorLibrary", "optSeparatorLibrary"))),
      this.featureCard({ title: S("secPinned"), info: S("infoPinned"), desc: S("cardPinned"), planned: "P1–P3", switchKey: "pinEnabled",
        keys: ["pinnedGroupShape", "pinAlign", "separatorPinned"] },
      this.field(S("optPinnedGroupShape"), this.seg("pinnedGroupShape", SB.SCHEMA.pinnedGroupShape.values, "pinShape_")),
      this.field(S("optPinAlign"), this.seg("pinAlign", SB.SCHEMA.pinAlign.values, "align_")),
      this.h("div", { class: "btabs-checks" }, this.check("separatorPinned", "optSeparatorPinned"))),
      this.featureCard({ title: S("secHoverPreview"), info: S("infoHoverPreview"), desc: S("cardHoverPreview"), planned: "H1–H2", switchKey: "hoverPreview",
        keys: ["hoverPreviewSize"] },
      this.field(S("optHoverPreviewSize"), this.seg("hoverPreviewSize", SB.SCHEMA.hoverPreviewSize.values, "size_"))),
      this.featureCard({ title: S("secWindows"), info: S("infoWindows"), desc: S("cardWindows"), planned: "W1–W3",
        keys: ["windowTearOff", "windowTabBar"] },
      this.h("div", { class: "btabs-checks" },
        this.check("windowTearOff", "optWindowTearOff"),
        this.check("windowTabBar", "optWindowTabBar"))),
    );
  },

  // --- Tab “Groups” --------------------------------------------------------

  renderGroupsPage(panel) {
    const S = (k, a) => this.S(k, a);
    const SB = this.SB;
    const surfaces = SB.SCHEMA.headCollapsedSurface.values;
    const markers = SB.SCHEMA.headCollapsedMarker.values;

    const paletteBtn = this.h("button", {
      class: "btabs-pal-row btabs-pal-pick",
      "aria-haspopup": "true",
      title: S("optPaletteTip"),
      on: { click: () => this.openPaletteMenu(paletteBtn) },
    }, this.h("span", { class: "btabs-pal-title", text: S(SB.palette(SB.setting("groupPalette")).key) }),
    this.paletteDots(SB.palette(SB.setting("groupPalette")).colors));

    panel.append(
      this.previewCard("bar"),
      this.featureCard({ title: S("secGroups"), info: S("infoGroups"), desc: S("cardGroups"), switchKey: "groupsEnabled", keys: ["dragToGroup"] },
        this.h("div", {}, this.hint(S("hintGroupsUse"))),
        this.subsection(S("subDragToGroup"),
          this.h("div", { class: "btabs-checks" }, this.check("dragToGroup", "optDragToGroup")),
          this.hint(S("hintDragToGroup")))),
      this.featureCard({ title: S("secHeadCollapsed"), info: S("infoHeadStyle"), desc: S("cardHeadCollapsed"),
        keys: ["headCollapsedSurface", "headCollapsedMarker"] },
        this.field(S("optSurface"), this.seg("headCollapsedSurface", surfaces, "surface_")),
        this.field(S("optMarker"), this.seg("headCollapsedMarker", markers, "marker_"))),
      this.featureCard({ title: S("secHeadExpanded"), desc: S("cardHeadExpanded"),
        keys: ["headExpandedSurface", "headExpandedMarker", "memberStyle"] },
        this.field(S("optSurface"), this.seg("headExpandedSurface", surfaces, "surface_")),
        this.field(S("optMarker"), this.seg("headExpandedMarker", markers, "marker_")),
        this.field(S("optMemberStyle"), this.menu("memberStyle", SB.SCHEMA.memberStyle.values, "member_"), S("infoMemberStyle"))),
      this.featureCard({ title: S("secMarks"), info: S("infoMarks"), desc: S("cardMarks"), keys: ["markerStrength", "animations"] },
        this.field(S("optMarkerStrength"), this.rangeSingle("markerStrength", { step: 5, unit: "%" }), S("infoMarkerStrength")),
        this.h("div", { class: "btabs-checks" }, this.check("animations", "optAnimations"))),
      this.featureCard({ title: S("secGroupColors"), info: S("infoGroupColors"), desc: S("cardGroupColors"), keys: ["groupPalette"] },
        this.field(S("optPalette"), paletteBtn)),
      this.featureCard({ title: S("secGroupCount"), desc: S("cardGroupCount"), switchKey: "groupCount", keys: ["groupCountPosition"] },
        this.field(S("optGroupCountPosition"), this.seg("groupCountPosition", SB.SCHEMA.groupCountPosition.values, "count_"))),
      this.featureCard({ title: S("secCollectionMenu"), info: S("infoCollectionMenu"), desc: S("cardCollectionMenu"), planned: "A1", switchKey: "collectionMenu" }),
    );
  },

  paletteDots(colors) {
    const box = this.h("span", { class: "btabs-mini" });
    for (const c of colors) {
      const dot = this.h("span");
      dot.style.background = c;
      box.append(dot);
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
        },
      }, this.h("span", { class: "btabs-pal-title", text: this.S(pal.key) }), this.paletteDots(pal.colors)));
    }
    el.append(this.h("div", { class: "btabs-hint btabs-pop-hint", text: this.S("paletteMenuHint") }));
    this.openPopover(el, anchor);
  },

  // --- Tab “Vertical Tabs” -------------------------------------------------

  renderVerticalPage(panel) {
    const S = (k, a) => this.S(k, a);
    const SB = this.SB;
    panel.append(
      this.previewCard("popout"),
      this.featureCard({ title: S("secPopout"), info: S("infoPopout"), desc: S("cardPopout"), planned: "V1–V3", switchKey: "popoutEnabled",
        keys: ["popoutDelay", "popoutSize", "popoutWidth", "popoutOverflow"] },
        this.number("popoutDelay", "optPopoutDelay", 50),
        this.field(S("optPopoutSize"), this.seg("popoutSize", SB.SCHEMA.popoutSize.values, "size_")),
        this.number("popoutWidth", "optPopoutWidth", 10),
        this.field(S("optPopoutOverflow"), this.seg("popoutOverflow", SB.SCHEMA.popoutOverflow.values, "overflow_"), S("infoPopoutOverflow"))),
      this.featureCard({ title: S("secPinnedTwoStage"), info: S("infoPinnedTwoStage"), desc: S("cardPinnedTwoStage"), planned: "V4", switchKey: "pinnedTwoStage" }),
    );
  },

  // --- Tab “Organize” ------------------------------------------------------

  renderOrganizePage(panel) {
    const S = (k, a) => this.S(k, a);
    const SB = this.SB;
    const auto = SB.setting("autoGroup");
    const autoRows = [this.field(S("optAutoGroup"), this.menu("autoGroup", SB.SCHEMA.autoGroup.values, "auto_", { rerender: true }), S("infoAutoGroup"))];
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
      autoRows.push(this.field(S("optAutoGroupTags"), input));
    }
    if ((auto === "baProfile" || auto === "baLabel") && !Zotero.BetterAnnotations) {
      autoRows.push(this.h("div", { class: "btabs-notice", text: S("hintBANotActive") }));
    }
    panel.append(
      this.featureCard({ title: S("secOverview"), info: S("infoOverview"), desc: S("cardOverview"), switchKey: "overviewEnabled",
        keys: ["overviewPosition", "zoteroTabsMenu"] },
        this.field(S("optOverviewPosition"), this.seg("overviewPosition", SB.SCHEMA.overviewPosition.values, "ovpos_")),
        this.h("div", { class: "btabs-checks" }, this.check("zoteroTabsMenu", "optZoteroTabsMenu")),
        this.hint(S("hintOverview")),
        this.subsection(S("subOverviewLater"), this.hint(S("hintOverviewLater")))),
      this.featureCard({ title: S("secSavedGroups"), info: S("infoSavedGroups"), desc: S("cardSavedGroups"), planned: "S1", switchKey: "savedGroupsEnabled" }),
      this.featureCard({ title: S("secAutoGroup"), info: S("infoAutoGroupCard"), desc: S("cardAutoGroup"), planned: "A2–A4", keys: ["autoGroup", "autoGroupTags"] }, ...autoRows),
    );
  },

  // --- Tab “Advanced” ------------------------------------------------------

  renderAdvancedPage(panel) {
    const S = (k, a) => this.S(k, a);
    panel.append(
      this.h("div", { class: "btabs-hint btabs-tab-intro", text: S("advancedIntro") }),
      this.featureCard({ title: S("secTabBar"), info: S("infoTabBar"), desc: S("cardTabBar"), keys: ["customTabBar", "emergencyButton"] },
        this.h("div", { class: "btabs-checks" },
          this.check("customTabBar", "optCustomTabBar"),
          this.check("emergencyButton", "optEmergencyButton"))),
      this.featureCard({ title: S("secTimes"), desc: S("cardTimes"), keys: ["dragDwell", "pinnedNameDelay", "hoverPreviewDelay"] },
        this.number("dragDwell", "optDragDwell", 50),
        this.number("pinnedNameDelay", "optPinnedNameDelay", 50),
        this.number("hoverPreviewDelay", "optHoverPreviewDelay", 50)),
      this.featureCard({ title: S("secLimits"), desc: S("cardLimits"), keys: ["collectionOpenLimit", "fillStrength", "undoSteps"] },
        this.number("collectionOpenLimit", "optCollectionOpenLimit", 1),
        this.number("fillStrength", "optFillStrength", 5),
        this.number("undoSteps", "optUndoSteps", 5)),
      this.featureCard({ title: S("secShortcuts"), info: S("infoShortcuts"), desc: S("cardShortcuts") }, this.shortcutRows()),
      this.featureCard({ title: S("secBackup"), info: S("infoBackup"), desc: S("cardBackup") },
        this.h("div", { class: "btabs-bar" },
          this.button(S("btnExportSettings"), () => this.exportSettings()),
          this.button(S("btnImportSettings"), () => this.importSettings()))),
      this.featureCard({ title: S("secReset"), desc: S("cardReset") },
        this.h("div", { class: "btabs-bar" }, this.button(S("btnReset"), () => this.onReset()))),
    );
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
      }, combo ? K.format(combo) : S("keyNone"));
      const clear = this.h("button", {
        class: "btabs-key-clear",
        title: S("keyClear"),
        "aria-label": S("keyClear"),
        on: { click: () => this.own(() => K.set(action, "")).then(() => this.render()) },
      }, "×");
      clear.hidden = !combo;
      const reset = this.h("button", {
        class: "btabs-key-clear",
        title: S("keyDefault", { key: def.def ? K.format(def.def) : S("keyNone") }),
        "aria-label": S("keyDefault", { key: def.def ? K.format(def.def) : S("keyNone") }),
        on: { click: () => this.own(() => K.set(action, def.def)).then(() => this.render()) },
      }, "↺");
      reset.hidden = combo === def.def;
      rows.append(this.h("div", { class: "btabs-key-row" },
        this.h("span", { class: "btabs-key-label", text: S(def.label) }),
        this.h("span", { class: "btabs-key-ctl" }, keyBtn, clear, reset),
        conflict ? this.h("div", { class: "btabs-key-note", text: S("keyConflict", { name: conflict }) }) : null));
    }
    rows.append(this.hint(S("hintShortcuts")));
    return rows;
  },

  /** Wait for a key combination; Esc cancels, Backspace or Delete removes the shortcut. */
  recordShortcut(action, btn) {
    const K = this.SB.Shortcuts;
    const S = (k, a) => this.S(k, a);
    btn.textContent = S("keyPress");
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
        btn.textContent = S("keyNeedsModifier");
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
    if (!this.confirm(this.S("secReset"), this.S("resetConfirm"), this.S("btnReset"))) {
      return;
    }
    await this.own(() => this.Store.resetSettings());
    this.notice = this.S("resetDone");
    this.render();
  },
});
