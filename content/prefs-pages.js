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
  previewCard() {
    const S = (k, a) => this.S(k, a);
    const preview = new BetterTabs.Preview(this);
    this.previews.push(preview);
    const card = this.card(S("secPreview"), S("infoPreview"), null,
      this.h("div", { class: "btabs-box" }, preview.el),
      this.hint(S("previewHint")));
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

  check(key, labelKey, { rerender = false, info = null } = {}) {
    const cb = this.checkbox(this.S(labelKey), this.SB.setting(key) === true, v => this.set(key, v, { rerender }));
    return info ? this.h("span", { class: "btabs-check-info" }, cb, this.info(info)) : cb;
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

    // Pinned tabs (P1–P3)
    const pinRows = [this.field(S("optPinnedGroupShape"), this.seg("pinnedGroupShape", SB.SCHEMA.pinnedGroupShape.values, "pinShape_", { rerender: true }))];
    if (SB.setting("pinnedGroupShape") === "square") {
      pinRows.push(this.field(S("optPinGroupIcon"), this.seg("pinGroupIcon", SB.SCHEMA.pinGroupIcon.values, "pinIcon_")));
    }
    pinRows.push(
      this.field(S("optPinAlign"), this.seg("pinAlign", SB.SCHEMA.pinAlign.values, "align_")),
      this.h("div", { class: "btabs-checks" },
        this.check("separatorLibPinned", "optSeparatorLibPinned"),
        this.check("separatorPinned", "optSeparatorPinned"),
        this.check("pinActiveMark", "optPinActiveMark", { info: S("infoPinActiveMark") })),
      this.h("div", { class: "btabs-checks" },
        this.check("pinHoverExpand", "optPinHoverExpand", { info: S("infoPinHoverExpand"), rerender: true })));
    if (SB.setting("pinHoverExpand")) {
      pinRows.push(
        this.field(S("optPinUnfold"), this.seg("pinUnfold", SB.SCHEMA.pinUnfold.values, "pinUnfold_", { tooltips: true })),
        this.h("div", { class: "btabs-checks" }, this.check("pinUnfoldCount", "optPinUnfoldCount")));
    }

    // Order by relevance: what is used often comes first, the tooltip and planned features last
    panel.append(
      this.previewCard(),
      this.featureCard({ title: S("secLabels"), info: S("infoLabels"), desc: S("cardLabels"),
        keys: ["titleFormat", "titleParts", "titleSeparator", "citationLength", "showIcon", "itemTypeIcon"] },
      this.field(S("optTitleFormat"), this.menu("titleFormat", SB.SCHEMA.titleFormat.values, "fmt_", { rerender: true })),
      ...labelRows,
      this.h("div", { class: "btabs-checks" }, this.check("showIcon", "optShowIcon", { rerender: true }),
        SB.setting("showIcon") ? this.check("itemTypeIcon", "optItemTypeIcon", { info: S("infoItemTypeIcon") }) : null)),
      this.featureCard({ title: S("secShape"), info: S("infoShape"), desc: S("cardShape"),
        keys: ["tabMinWidth", "tabMaxWidth", "tabTextSize", "twoLines"] },
      this.field(S("optTabWidth"), this.rangePair("tabMinWidth", "tabMaxWidth", { sliderMin: 60, sliderMax: 300 }), S("infoTabWidth")),
      this.field(S("optTabTextSize"), this.seg("tabTextSize", SB.SCHEMA.tabTextSize.values, "textSize_")),
      this.h("div", { class: "btabs-checks" }, this.check("twoLines", "optTwoLines"))),
      this.featureCard({ title: S("secLayout"), desc: S("cardLayout"), keys: ["tabAlign", "separatorLibrary"] },
        this.field(S("optTabAlign"), this.seg("tabAlign", SB.SCHEMA.tabAlign.values, "align_")),
        this.h("div", { class: "btabs-checks" }, this.check("separatorLibrary", "optSeparatorLibrary"))),
      this.featureCard({ title: S("secPinned"), info: S("infoPinned"), desc: S("cardPinned"), switchKey: "pinEnabled",
        keys: ["pinnedGroupShape", "pinGroupIcon", "pinAlign", "separatorLibPinned", "separatorPinned", "pinActiveMark", "pinHoverExpand", "pinUnfold", "pinUnfoldCount"] }, ...pinRows),
      this.featureCard({ title: S("secTooltip"), info: S("infoTooltip"), desc: S("cardTooltip"),
        keys: ["instantTooltip", "tooltipDelay", "previewWithTooltip", "tooltipLine1", "tooltipLine2", "tooltipAuthors"] },
      this.field(S("optTooltipKind"), this.segments([
        { value: "plugin", label: S("tipKind_plugin"), tooltip: S("tipKind_pluginTip") },
        { value: "zotero", label: S("tipKind_zotero"), tooltip: S("tipKind_zoteroTip") },
      ], SB.setting("instantTooltip") ? "plugin" : "zotero", v => this.set("instantTooltip", v === "plugin", { rerender: true }), S("optTooltipKind"))),
      SB.setting("instantTooltip") ? this.field(S("optTooltipDelay"), this.rangeSingle("tooltipDelay", { step: 50 }), S("infoTooltipDelay")) : null,
      SB.setting("instantTooltip") ? this.h("div", { class: "btabs-checks" }, this.check("previewWithTooltip", "optPreviewWithTooltip", { info: S("infoPreviewWithTooltip") })) : null,
      this.field(S("optTooltipLine1"), this.partsChips("tooltipLine1", "optTooltipLine1")),
      this.field(S("optTooltipLine2"), this.partsChips("tooltipLine2", "optTooltipLine2"), S("infoTooltipLine2")),
      this.field(S("optTooltipAuthors"), this.seg("tooltipAuthors", SB.SCHEMA.tooltipAuthors.values, "citeLength_", { tooltips: true }))),
      this.featureCard({ title: S("secHoverPreview"), info: S("infoHoverPreview"), desc: S("cardHoverPreview"), switchKey: "hoverPreview",
        keys: ["hoverPreviewSize", "hoverPreviewWidth", "hoverPreviewHeight", "hoverPreviewPageWidth"] },
      ...this.hoverPreviewRows()),
      this.featureCard({ title: S("secWindows"), info: S("infoWindows"), desc: S("cardWindows"), planned: "W1–W3",
        keys: ["windowTearOff", "windowTabBar"] },
      this.h("div", { class: "btabs-checks" },
        this.check("windowTearOff", "optWindowTearOff"),
        this.check("windowTabBar", "optWindowTabBar"))),
    );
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
      rows.push(this.field(this.S(key === "hoverPreviewHeight" ? "optHoverPreviewHeight" : "optHoverPreviewWidth"), range));
    }
    rows.push(this.hint(this.S(custom ? "infoHoverPreviewCustom" : "infoHoverPreviewPage")));
    rows.push(sample);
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

  /** Accent color of Better Tabs' highlights: Tab Teal, Zotero's blue, or a custom color from the plugin's color picker. */
  accentCard() {
    const S = (k, a) => this.S(k, a);
    const SB = this.SB;
    const rows = [this.field(S("optAccent"), this.seg("accentMode", SB.SCHEMA.accentMode.values, "accent_", { rerender: true, tooltips: true }))];
    if (SB.setting("accentMode") === "custom") {
      const color = SB.setting("accentColor");
      const h = (tag, cls) => this.h(tag, cls ? { class: cls } : {});
      const box = this.h("div", { class: "btabs-accent-picker" });
      const swatch = BetterTabs.Swatches.make(h, this.doc, color, {
        label: S("optAccentColor"),
        onPick: () => {
          if (box.firstChild) {
            box.replaceChildren();
            return;
          }
          const picker = new BetterTabs.ColorPicker({ h, S, doc: this.doc }, {
            color: SB.setting("accentColor"),
            onInput: (c) => {
              swatch.style.setProperty("--c", c);
              this.win.clearTimeout(this._accentTimer);
              this._accentTimer = this.win.setTimeout(() => this.set("accentColor", c), 80);
            },
            onDone: () => box.replaceChildren(),
          });
          box.append(picker.el);
        },
      });
      swatch.classList.add("btabs-accent-swatch");
      rows.push(this.field(S("optAccentColor"), swatch), box);
    }
    return this.featureCard({ title: S("secAccent"), info: S("infoAccent"), desc: S("cardAccent"), keys: ["accentMode", "accentColor"] }, ...rows);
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

    // Look: one style for the group tab (another one while collapsed, if wanted) and one for its tabs (D1, D3, D5)
    const differs = SB.setting("headCollapsedDiffers");
    const lookRows = [
      this.field(S(differs ? "optHeadStyleExpanded" : "optHeadStyle"), this.styleMenu("headStyle", true)),
      this.h("div", { class: "btabs-checks" }, this.check("headCollapsedDiffers", "optHeadCollapsedDiffers", { rerender: true })),
    ];
    if (differs) {
      lookRows.push(this.field(S("optHeadStyleCollapsed"), this.styleMenu("headStyleCollapsed", true)));
    }
    lookRows.push(
      this.field(S("optMemberStyle"), this.styleMenu("memberStyle", false), S("infoMemberStyle")),
      this.field(S("optMarkSize"), this.rangeSingle("markSize", { step: 1 }), S("infoMarkSize")),
      this.field(S("optMarkOpacity"), this.rangeSingle("markOpacity", { step: 5, unit: "%" }), S("infoMarkOpacity")),
      this.h("div", { class: "btabs-checks" }, this.check("groupSpacing", "optGroupSpacing")));

    const colorRows = [this.field(S("optPalette"), paletteBtn)];
    if (pal.custom) {
      colorRows.push(...this.customPaletteRows());
    }
    const countRows = [this.h("div", { class: "btabs-checks" }, this.check("groupCount", "optGroupCount", { rerender: true }))];
    if (SB.setting("groupCount")) {
      countRows.push(this.field(S("optGroupCountPosition"), this.seg("groupCountPosition", SB.SCHEMA.groupCountPosition.values, "count_")));
    }

    panel.append(
      this.previewCard(),
      // Behavior: the switch for all of groups, how groups are made and how they move
      this.featureCard({ title: S("secGroupBehavior"), info: S("infoGroups"), desc: S("cardGroupBehavior"), switchKey: "groupsEnabled",
        keys: ["dragToGroup", "animations", "ignoreReducedMotion"] },
        this.h("div", { class: "btabs-checks" },
          this.check("dragToGroup", "optDragToGroup", { info: S("hintDragToGroup") }),
          this.check("animations", "optAnimations", { info: S("infoAnimations"), rerender: true })),
        // The system asks for reduced motion: say so, and offer to animate anyway
        SB.setting("animations") && SB.systemReducesMotion(this.win)
          ? this.h("div", { class: "btabs-notice" }, S("hintReducedMotion"),
            this.h("div", { class: "btabs-checks btabs-notice-check" }, this.check("ignoreReducedMotion", "optIgnoreReducedMotion")))
          : null),
      // Look: markings, icon, colors, number of tabs
      this.featureCard({ title: S("secGroupLook"), info: S("infoGroupLook"), desc: S("cardGroupLook"),
        keys: ["headStyle", "headCollapsedDiffers", "headStyleCollapsed", "memberStyle", "markSize", "markOpacity", "groupSpacing",
          "groupHeadIcon", "groupIcon", "groupPalette", "customPalette", "groupCount", "groupCountPosition"] },
      ...lookRows,
      this.subsection([S("subGroupIcon"), S("infoGroupIcon")],
        this.h("div", { class: "btabs-segrow" }, this.groupIconSegs()),
        this.h("div", { class: "btabs-checks" }, this.check("groupHeadIcon", "optGroupHeadIcon"))),
      this.subsection([S("secGroupColors"), S("infoGroupColors")], ...colorRows),
      this.subsection(S("secGroupCount"), ...countRows)),
      this.featureCard({ title: S("secPopout"), info: S("infoPopout"), desc: S("cardPopout"), switchKey: "popoutEnabled",
        keys: ["popoutDelay", "popoutSize", "popoutWidth", "popoutOverflow", "popoutTooltip"] },
        this.field(S("optPopoutDelay"), this.rangeSingle("popoutDelay", { step: 50 })),
        this.field(S("optPopoutSize"), this.seg("popoutSize", SB.SCHEMA.popoutSize.values, "size_")),
        this.field(S("optPopoutWidth"), this.rangeSingle("popoutWidth", { step: 10, unit: "px" })),
        this.field(S("optPopoutOverflow"), this.seg("popoutOverflow", SB.SCHEMA.popoutOverflow.values, "overflow_"), S("infoPopoutOverflow")),
        this.h("div", { class: "btabs-checks" }, this.check("popoutTooltip", "optPopoutTooltip"))),
      this.featureCard({ title: S("secCollectionMenu"), info: S("infoCollectionMenu"), desc: S("cardCollectionMenu"), switchKey: "collectionMenu",
        keys: ["collectionSubcollections"] },
        this.h("div", { class: "btabs-checks" }, this.check("collectionSubcollections", "optCollectionSubcollections")),
        this.hint(S("hintCollectionMenu"))),
      this.featureCard({ title: S("secSavedGroups"), info: S("infoSavedGroups"), desc: S("cardSavedGroups"), switchKey: "savedGroupsEnabled", keys: ["saveOnClose"] },
        this.h("div", { class: "btabs-checks" }, this.check("saveOnClose", "optSaveOnClose"))),
      this.featureCard({ title: S("secAutoGroup"), info: S("infoAutoGroupCard"), desc: S("cardAutoGroup"), keys: ["autoGroup", "autoGroupTags"] }, ...this.autoGroupRows()),
    );
  },

  /** Choice of the group icon: the icons with their names. */
  groupIconSegs() {
    const SB = this.SB;
    return this.segments(SB.SCHEMA.groupIcon.values.map(v => ({
      value: v,
      tooltip: this.S("gicon_" + v + "Tip"),
      label: this.h("span", { class: "btabs-seg-ico" }, SB.Icons.group(this.doc, 16, v), this.h("span", { text: this.S("gicon_" + v) })),
    })), SB.setting("groupIcon"), v => this.set("groupIcon", v), this.S("optGroupIcon"));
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
          await this.set("customPalette", list);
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
        class: "btabs-textin",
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

  /** Dropdown of the styles of the group tab or of its tabs, in groups of related styles. */
  styleMenu(key, head) {
    const groups = head
      ? [["none"], ["dot", "square"], ["barLeft", "barBottom"], ["border", "borderOuter"], ["lightFill", "fill"], ["glow", "icon"], ["tintText"]]
      : [["none"], ["dot", "square"], ["barLeft", "barBottom", "line"], ["border", "borderOuter", "borderGroup"], ["lightFill", "fill", "area"], ["glow", "icon"],
        ["tintText", "selected", "joined"]];
    const items = [];
    groups.forEach((g, i) => {
      if (i) {
        items.push("-");
      }
      for (const v of g) {
        const label = v === "icon" ? (head ? "style_iconHead" : "style_iconMember") : v === "fill" && !head ? "style_fillGroup" : "style_" + v;
        items.push({ value: v, label: this.S(label) });
      }
    });
    return this.menulist(items, this.SB.setting(key), v => this.set(key, v, { rerender: key === "memberStyle" }));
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
        },
      }, this.h("span", { class: "btabs-pal-title", text: this.S(pal.key) }), this.paletteDots(pal.colors, pal.custom)));
    }
    this.openPopover(el, anchor);
  },

  // --- Tab “Buttons” (key “organize”, the stored tab keeps working) ---------

  renderOrganizePage(panel) {
    const S = (k, a) => this.S(k, a);
    const SB = this.SB;

    // Library tab (T8): its own size, the path of the collection, or a square button
    const libSquare = SB.setting("libMode") === "square";
    const libRows = [this.field(S("optLibMode"), this.seg("libMode", SB.SCHEMA.libMode.values, "libMode_", { rerender: true }))];
    if (libSquare) {
      libRows.push(this.h("div", { class: "btabs-checks" }, this.check("libHoverExpand", "optLibHoverExpand", { rerender: true })));
      if (SB.setting("libHoverExpand")) {
        libRows.push(this.field(S("optLibUnfold"), this.seg("libUnfold", SB.SCHEMA.libUnfold.values, "pinUnfold_", { tooltips: true })));
      }
    }
    else {
      libRows.push(this.field(S("optLibWidthMode"), this.seg("libWidthMode", SB.SCHEMA.libWidthMode.values, "libWidth_", { rerender: true, tooltips: true }), S("infoLibWidthMode")));
      if (SB.setting("libWidthMode") === "fixed") {
        libRows.push(this.field(S("optLibWidth"), this.rangeSingle("libWidth", { step: 10, unit: "px" })));
      }
    }
    libRows.push(this.h("div", { class: "btabs-checks" }, this.check("libPath", "optLibPath", { rerender: true })), this.hint(S("hintLibPath")));

    panel.append(
      this.previewCard(),
      this.featureCard({ title: S("secLibraryTab"), info: S("infoLibraryTab"), desc: S("cardLibraryTab"),
        keys: ["libMode", "libWidthMode", "libWidth", "libPath", "libHoverExpand", "libUnfold"] }, ...libRows),
      // Better Tabs' button with the list of open tabs, or Zotero's “List All Tabs” in its place
      this.featureCard({ title: S("secOverview"), info: S("infoOverview"), desc: S("cardOverview"),
        keys: ["overviewEnabled", "overviewPosition", "overviewWidth"] },
      this.field(S("optOverviewButton"), this.segments([
        { value: "plugin", label: S("ovBtn_plugin"), tooltip: S("ovBtn_pluginTip") },
        { value: "zotero", label: S("ovBtn_zotero"), tooltip: S("ovBtn_zoteroTip") },
      ], SB.setting("overviewEnabled") ? "plugin" : "zotero", v => this.set("overviewEnabled", v === "plugin", { rerender: true }), S("optOverviewButton"))),
      SB.setting("overviewEnabled") ? this.field(S("optOverviewPosition"), this.seg("overviewPosition", SB.SCHEMA.overviewPosition.values, "ovpos_")) : null,
      SB.setting("overviewEnabled") ? this.subsection(S("subOverviewList"),
        this.field(S("optOverviewWidth"), this.rangeSingle("overviewWidth", { step: 10, unit: "px" }), S("infoOverviewWidth")),
        this.hint(S("hintOverview"))) : null),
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
      this.accentCard(),
      this.featureCard({ title: S("secTimes"), desc: S("cardTimes"), keys: ["animationDuration", "dragDwell", "pinnedNameDelay", "hoverPreviewDelay"] },
        this.field(S("optAnimationDuration"), this.rangeSingle("animationDuration", { step: 10 }), S("infoAnimationDuration")),
        this.field(S("optDragDwell"), this.rangeSingle("dragDwell", { step: 50 })),
        this.field(S("optPinnedNameDelay"), this.rangeSingle("pinnedNameDelay", { step: 50 })),
        this.field(S("optHoverPreviewDelay"), this.rangeSingle("hoverPreviewDelay", { step: 50 }), S("infoHoverPreviewDelay"))),
      this.featureCard({ title: S("secLimits"), desc: S("cardLimits"), keys: ["collectionOpenLimit", "undoSteps"] },
        this.number("collectionOpenLimit", "optCollectionOpenLimit", 1),
        this.number("undoSteps", "optUndoSteps", 5)),
      this.featureCard({ title: S("secShortcuts"), info: S("infoShortcuts"), desc: S("cardShortcuts"), keys: ["shortcuts"] }, this.shortcutRows()),
      this.featureCard({ title: S("secBackup"), info: S("infoBackup"), desc: S("cardBackup") },
        this.h("div", { class: "btabs-actions" },
          this.button(S("btnExportSettings"), () => this.exportSettings()),
          this.button(S("btnImportSettings"), () => this.importSettings()))),
      this.featureCard({ title: S("secReset"), desc: S("cardReset") },
        this.h("div", { class: "btabs-actions" }, this.button(S("btnReset"), () => this.onReset()))),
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
    if (!this.confirm(this.S("secReset"), this.S("resetConfirm"), this.S("btnReset"))) {
      return;
    }
    await this.own(() => this.Store.resetSettings());
    this.notice = this.S("resetDone");
    this.render();
  },
});
