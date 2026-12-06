/* Better Tabs – settings page: frame and controls
 *
 * Adapted from Better Annotations (content/prefs-ui.js, commit 775e8db):
 * DOM helpers, cards with switches, fields, stepper, “i”, tabs, header with
 * version, update status and language, conflict warning and the tab “About”.
 * The parts of Better Annotations for profiles, colors, library and export
 * were removed. The content of the tabs is in content/prefs-pages.js.
 */

/* global Zotero, Services, ChromeUtils, BetterTabs */

BetterTabs.Prefs = {
  init(win) {
    try {
      const doc = win.document;
      const root = doc.getElementById("btabs-root");
      if (!root || root.hasAttribute("data-ready")) {
        return;
      }
      const pane = new BetterTabs.PaneController(win, doc, root);
      this.current = pane; // for debugging
      pane.start();
    }
    catch (e) {
      BetterTabs.logError(e);
    }
  },
};

BetterTabs.PaneController = class {
  constructor(win, doc, root) {
    this.win = win;
    this.doc = doc;
    this.root = root;
    this.SB = BetterTabs;
    this.Store = BetterTabs.Store;
    this.popover = null;
    this.previews = [];
  }

  S(key, args) {
    return this.SB.S(key, args);
  }

  // -------------------------------------------------------------------
  // DOM helpers
  // -------------------------------------------------------------------

  /** HTML element: h("div", { class, text, title, style, on: {click} }, ...children) */
  h(tag, attrs, ...children) {
    const el = this.doc.createElementNS("http://www.w3.org/1999/xhtml", tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === undefined || v === null || v === false) {
        continue;
      }
      if (k === "class") {
        el.className = v;
      }
      else if (k === "text") {
        el.textContent = v;
      }
      else if (k === "style") {
        el.style.cssText = v;
      }
      else if (k === "on") {
        for (const [type, fn] of Object.entries(v)) {
          el.addEventListener(type, fn);
        }
      }
      else if (k === "value") {
        el.value = v;
      }
      else if (k === "checked") {
        el.checked = !!v;
      }
      else if (k === "disabled") {
        el.disabled = true;
      }
      else {
        el.setAttribute(k, v === true ? "" : String(v));
      }
    }
    for (const c of children.flat()) {
      if (c === null || c === undefined || c === false) {
        continue;
      }
      el.append(typeof c === "string" ? this.doc.createTextNode(c) : c);
    }
    return el;
  }

  /** Native Zotero button (XUL), matching the rest of the settings. */
  button(label, onCommand, { disabled = false, tooltip = null } = {}) {
    const b = this.doc.createXULElement("button");
    b.classList.add("btabs-xbtn");
    b.setAttribute("label", label);
    if (tooltip) {
      b.setAttribute("tooltiptext", tooltip);
    }
    if (disabled) {
      b.setAttribute("disabled", "true");
    }
    b.addEventListener("command", () => onCommand());
    return b;
  }

  setDisabled(el, disabled) {
    if (disabled) {
      el.setAttribute("disabled", "true");
    }
    else {
      el.removeAttribute("disabled");
    }
  }

  checkbox(label, checked, onChange) {
    const cb = this.doc.createXULElement("checkbox");
    cb.setAttribute("label", label);
    if (checked) {
      cb.setAttribute("checked", "true");
    }
    cb.addEventListener("command", () => onChange(cb.checked ?? cb.hasAttribute("checked")));
    return cb;
  }

  /** A XUL menulist from [{ value, label }] that calls onSelect with the chosen value. */
  menulist(items, selected, onSelect, previewKey = null) {
    const doc = this.doc;
    const ml = doc.createXULElement("menulist");
    const popup = doc.createXULElement("menupopup");
    ml.append(popup);
    for (const it of items) {
      if (it === "-") {
        popup.append(doc.createXULElement("menuseparator"));
        continue;
      }
      const mi = doc.createXULElement("menuitem");
      mi.setAttribute("label", it.label);
      mi.setAttribute("value", it.value);
      if (it.disabled) {
        mi.setAttribute("disabled", "true");
      }
      if (it.value === selected) {
        mi.setAttribute("selected", "true");
      }
      popup.append(mi);
    }
    ml.addEventListener("command", () => {
      const item = ml.selectedItem;
      onSelect(item ? item.getAttribute("value") : null);
    });
    // The preview shows the entry under the pointer; closed without a choice, the old value stays
    if (previewKey) {
      popup.addEventListener("DOMMenuItemActive", (e) => {
        const mi = e.target && e.target.closest && e.target.closest("menuitem");
        mi && this.previewChoice(previewKey, mi.getAttribute("value"));
      });
      popup.addEventListener("popuphidden", (e) => e.target === popup && this.endPreviewChoice());
    }
    this.SB.setTimeout(() => this.selectMenu(ml, selected), 0);
    return ml;
  }

  /**
   * Preview of a choice before it is made (design system “Better for Zotero”, preview pattern): the previews of the page
   * draw value for key while the pointer is on it in a list; endPreviewChoice() returns to the stored values.
   */
  previewChoice(key, value) {
    const cur = this.previewValues;
    if (cur && cur[key] === value) {
      return;
    }
    this.previewValues = { [key]: value };
    this.refreshPreviews();
  }

  endPreviewChoice() {
    if (this.previewValues) {
      this.previewValues = null;
      this.refreshPreviews();
    }
  }

  selectMenu(ml, value) {
    try {
      const item = Array.from(ml.querySelectorAll("[value]")).find(i => i.getAttribute("value") === value);
      if (item) {
        ml.selectedItem = item;
      }
    }
    catch (e) {
      this.SB.logError(e);
    }
  }

  /**
   * Segmented choice for a few short options (as the palette order in
   * Better Annotations): [{ value, label, tooltip }].
   */
  segments(items, selected, onSelect, label) {
    const box = this.h("span", { class: "btabs-segs", role: "radiogroup", "aria-label": label || null });
    const buttons = items.map(it => this.h("button", {
      class: "btabs-seg" + (it.value === selected ? " btabs-seg-on" : ""),
      role: "radio",
      "aria-checked": it.value === selected ? "true" : "false",
      title: it.tooltip || null,
      "data-value": it.value,
      on: {
        click: () => {
          for (const b of buttons) {
            const on = b.getAttribute("data-value") === it.value;
            b.classList.toggle("btabs-seg-on", on);
            b.setAttribute("aria-checked", on ? "true" : "false");
          }
          onSelect(it.value);
        },
      },
    }, it.label));
    box.append(...buttons);
    return box;
  }

  /**
   * Mark a control with the keys of the settings it changes, so that the
   * switch “Show advanced settings” knows which rows are advanced.
   */
  keyed(el, ...keys) {
    if (el && el.dataset) {
      el.dataset.btabsKeys = keys.join(" ");
    }
    return el;
  }

  /**
   * Basic mode (switch “Advanced settings” off): only visibility changes,
   * never a value. Hidden are the rows of advanced settings (keys with
   * advanced: true in SB.SCHEMA, and everything in a block “Advanced”) and
   * cards whose settings are all advanced, also when a value differs from
   * the default; nothing points to them (a dot at the switch says that
   * hidden values differ). With the advanced settings shown, advanced rows
   * outside a block “Advanced” are marked like the block: a colored line at
   * their start.
   */
  applyAdvancedMode(panel) {
    const SB = this.SB;
    const basic = !SB.setting("uiAdvanced");
    const advKey = k => !!(SB.SCHEMA[k] && SB.SCHEMA[k].advanced);
    const hide = el => el.classList.add("btabs-adv-hidden");
    for (const card of panel.querySelectorAll(".btabs-card")) {
      const sw = card.btabsSwitchKey;
      const ownSwitchOn = !!(sw && advKey(sw) && SB.setting(sw) === true);
      const cardKeys = card.btabsCardKeys || [];
      if (cardKeys.length && cardKeys.every(advKey)) {
        basic ? hide(card) : card.classList.add("btabs-adv-card");
        continue;
      }
      for (const el of card.querySelectorAll("[data-btabs-keys]")) {
        const keys = el.dataset.btabsKeys.split(" ").filter(Boolean);
        const inBlock = !!el.closest(".btabs-adv");
        if (inBlock || !keys.every(advKey) || ownSwitchOn) {
          if (basic && inBlock) {
            hide(el.closest(".btabs-field") || el);
          }
          continue;
        }
        const row = el.closest(".btabs-field") || el;
        if (basic) {
          hide(row);
        }
        else {
          row.classList.add("btabs-adv-row");
          const parent = row.parentElement;
          parent && !parent.classList.contains("btabs-card-body") && !parent.classList.contains("btabs-box") && row.classList.add("btabs-adv-inner");
        }
      }
      if (!basic) {
        continue;
      }
      // Blocks “Advanced” go as a whole, with their hints
      card.querySelectorAll(".btabs-adv").forEach(hide);
      // Containers whose rows are all hidden, the innermost first
      const boxes = [...card.querySelectorAll(".btabs-checks, .btabs-optrow, .btabs-segrow, .btabs-subsec, .btabs-box")].reverse();
      for (const box of boxes) {
        const rows = [...box.children].filter(c => !c.classList.contains("btabs-subhead-row"));
        if (rows.length && rows.every(c => c.classList.contains("btabs-adv-hidden"))) {
          hide(box);
        }
      }
      this.markHiddenChanges(card);
    }
  }

  /**
   * Basic mode: a dot in the head of a card whose hidden advanced settings
   * differ from their defaults, like the dot at the switch in the header.
   * Counted are the card's advanced keys and the keys of its hidden rows;
   * not while the function of the card is off (its options do not count
   * then, as for the reset ↺). Resetting the card draws the page again and
   * so removes the dot.
   */
  markHiddenChanges(card) {
    const SB = this.SB;
    const sw = card.btabsSwitchKey;
    if (sw && SB.setting(sw) !== true) {
      return;
    }
    const skip = new Set(this.constructor.BY_HAND);
    const keys = new Set((card.btabsCardKeys || []).filter(k => SB.SCHEMA[k] && SB.SCHEMA[k].advanced));
    for (const el of card.querySelectorAll(".btabs-adv-hidden[data-btabs-keys], .btabs-adv-hidden [data-btabs-keys]")) {
      el.dataset.btabsKeys.split(" ").filter(Boolean).forEach(k => keys.add(k));
    }
    const changed = [...keys].some(k => SB.SCHEMA[k] && !skip.has(k)
      && JSON.stringify(SB.rawSetting(k)) !== JSON.stringify(SB.DEFAULT_SETTINGS[k]));
    if (!changed) {
      return;
    }
    const row = card.querySelector(":scope > .btabs-card-head > .btabs-card-title");
    if (!row) {
      return;
    }
    const tip = this.S("advHiddenChangedCard");
    const dot = this.h("span", { class: "btabs-adv-dot btabs-card-dot", title: tip, "aria-label": tip, role: "img" });
    const gap = row.querySelector(":scope > .btabs-title-gap");
    gap ? gap.before(dot) : row.append(dot);
  }

  /** Settings set by dragging and the like, not on this page: they do not count as hidden changes. */
  static get BY_HAND() {
    return ["uiAdvanced", "uiTab", "overviewSearchOpen", "overviewInlineWidth", "overviewWidth", "overviewSearchWidth", "popoutWidth", "libWidth", "libWidthMode",
      "recentColors", "conflictDismissed", "conflictWarned", "motionNoticeShown"];
  }

  /** Whether an advanced setting differs from its default (shown as a dot at the switch in basic mode). */
  hiddenChanges() {
    const SB = this.SB;
    const defs = SB.DEFAULT_SETTINGS;
    const skip = new Set(this.constructor.BY_HAND);
    return Object.entries(SB.SCHEMA).some(([k, rule]) => rule.advanced && !skip.has(k)
      && JSON.stringify(SB.rawSetting(k)) !== JSON.stringify(defs[k]));
  }

  /**
   * Light up a card once. The class goes when its animation ends or is
   * cancelled (its settings tab hidden): a class left behind would start the
   * animation again whenever its tab is shown.
   */
  flashCard(card) {
    for (const el of this.root.querySelectorAll(".btabs-flash")) {
      el.classList.remove("btabs-flash");
    }
    const done = (e) => {
      if (e && e.target !== card) {
        return;
      }
      card.classList.remove("btabs-flash");
      card.removeEventListener("animationend", done);
      card.removeEventListener("animationcancel", done);
    };
    card.addEventListener("animationend", done);
    card.addEventListener("animationcancel", done);
    card.classList.add("btabs-flash");
    // Without animations (reduced motion) neither event comes
    this.win.setTimeout(() => done(), 2800);
  }

  /** Switch in the header: show the advanced settings or only the basic ones. */
  advancedToggle() {
    const on = !!this.SB.setting("uiAdvanced");
    const label = this.h("span", { class: "btabs-adv-label", id: this.SB.uid("btabs-adv") }, this.S("optShowAdvanced"));
    const dot = !on && this.hiddenChanges();
    return this.h("div", { class: "btabs-adv-toggle", title: this.S("infoShowAdvanced") + (dot ? "\n\n" + this.S("advHiddenChanged") : "") },
      label,
      dot ? this.h("span", { class: "btabs-adv-dot", "aria-label": this.S("advHiddenChanged") }) : null,
      this.h("button", {
        class: "btabs-switch",
        role: "switch",
        "aria-checked": on ? "true" : "false",
        "aria-labelledby": label.id,
        on: {
          click: async () => {
            await this.own(() => this.Store.setSetting("uiAdvanced", !on));
            this.render();
          },
        },
      }, this.h("span", { class: "btabs-switch-knob", "aria-hidden": "true" })));
  }

  /** Card: head with title, optional “i” and description; body with rows. */
  card(title, infoText, description, ...children) {
    const titleRow = this.h("div", { class: "btabs-card-title" }, this.h("h3", { text: title }), infoText ? this.info(infoText) : null);
    const head = this.h("div", { class: "btabs-card-head" }, titleRow,
      description ? this.h("div", { class: "btabs-card-desc", text: description }) : null);
    const body = this.h("div", { class: "btabs-card-body" });
    for (const child of children.flat().filter(Boolean)) {
      if (child.localName === "div" && !child.className) {
        child.classList.add("btabs-box");
      }
      body.append(this.asRow(child));
    }
    const card = this.h("section", { class: "btabs-card" }, head, body);
    this.syncCardBody(card);
    return card;
  }

  /**
   * Card of a function from the roadmap: “planned” badge with its ID while
   * the function has no effect yet, and an optional on/off switch. The
   * options are shown only while the switch is on.
   */
  featureCard({ title, info, desc, planned, switchKey, keys }, ...children) {
    const on = switchKey ? this.SB.setting(switchKey) === true : true;
    const card = this.card(title, info, desc, ...(on ? children : []));
    card.dataset.title = title;
    const titleRow = card.querySelector(".btabs-card-title");
    titleRow.append(this.h("span", { class: "btabs-title-gap" }));
    // Reset of this card: shown while one of its settings differs from the default
    const cardKeys = [...new Set([...(keys || []), ...(switchKey ? [switchKey] : [])])];
    card.btabsCardKeys = cardKeys;
    card.btabsSwitchKey = switchKey || null;
    if (cardKeys.length) {
      for (const k of cardKeys) {
        this._pageKeys && this._pageKeys.add(k);
      }
      const icon = this.resetIcon(title, cardKeys);
      // While the function is off, its hidden options do not count: the reset shows only for a changed switch
      icon.btabsShowKeys = switchKey && !on ? [switchKey] : cardKeys;
      icon.hidden = this.isDefault(icon.btabsShowKeys);
      titleRow.append(icon);
    }
    if (planned) {
      titleRow.append(this.h("span", {
        class: "btabs-planned",
        title: this.S("plannedTip", { id: planned }),
        text: this.S("planned") + " · " + planned,
      }));
    }
    if (switchKey) {
      const title = titleRow.querySelector("h3");
      title.id = this.SB.uid("btabs-h");
      titleRow.append(this.h("button", {
        class: "btabs-switch",
        role: "switch",
        "aria-checked": on ? "true" : "false",
        "aria-describedby": title.id,
        title: title.textContent,
        on: { click: () => this.set(switchKey, !on, { rerender: true }) },
      }, this.h("span", { class: "btabs-switch-knob", "aria-hidden": "true" })));
      card.classList.toggle("btabs-card-off", !on);
    }
    return card;
  }

  /** Whether all settings of a list have their default values (the stored values, not what a switched-off function makes of them). */
  isDefault(keys) {
    const defs = this.SB.DEFAULT_SETTINGS;
    return keys.every(k => JSON.stringify(this.SB.rawSetting(k)) === JSON.stringify(defs[k]));
  }

  /** Small “↺” button in the head of a card: resets the settings of the card. */
  resetIcon(title, keys) {
    const label = this.S("btnResetCard", { title });
    const NS = "http://www.w3.org/2000/svg";
    const svg = this.doc.createElementNS(NS, "svg");
    svg.setAttribute("width", "14");
    svg.setAttribute("height", "14");
    svg.setAttribute("viewBox", "0 0 16 16");
    svg.setAttribute("aria-hidden", "true");
    const path = this.doc.createElementNS(NS, "path");
    path.setAttribute("d", "M3.5 8a4.5 4.5 0 1 0 1.3-3.2M3.5 2.5v2.8h2.8");
    path.setAttribute("style", "fill:none;stroke:currentColor;stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round");
    svg.append(path);
    const btn = this.h("button", {
      class: "btabs-card-reset",
      title: label,
      "aria-label": label,
      on: {
        click: async () => {
          await this.own(() => this.Store.resetKeys(keys));
          this.render();
        },
      },
    }, svg);
    btn.btabsKeys = keys;
    return btn;
  }

  /** Show the reset buttons only where a setting differs from its default. */
  refreshResets() {
    if (!this.root) {
      return;
    }
    for (const el of this.root.querySelectorAll(".btabs-card-reset")) {
      el.hidden = this.isDefault(el.btabsShowKeys || el.btabsKeys);
    }
    for (const el of this.root.querySelectorAll(".btabs-page-reset > button")) {
      this.setDisabled(el, this.isDefault(el.btabsKeys));
    }
  }

  /** Footer of a settings tab: resets all settings of this tab after a question. */
  pageResetRow(tabTitle) {
    const keys = [...(this._pageKeys || [])];
    if (!keys.length) {
      return null;
    }
    const button = this.button(this.S("btnResetTab"), async () => {
      if (!this.confirm(this.S("btnResetTab"), this.S("resetTabConfirm", { tab: tabTitle }), this.S("btnResetShort"))) {
        return;
      }
      await this.own(() => this.Store.resetKeys(keys));
      this.render();
    });
    button.btabsKeys = keys;
    this.setDisabled(button, this.isDefault(keys));
    return this.h("div", { class: "btabs-page-reset" }, button);
  }

  /**
   * One slider with two handles for a range (e.g. smallest and largest
   * tab width), with a number field for each end.
   */
  rangePair(minKey, maxKey, { step = 10, unit = "px", sliderMin = null, sliderMax = null } = {}) {
    const SB = this.SB;
    const ruleMin = SB.SCHEMA[minKey];
    const ruleMax = SB.SCHEMA[maxKey];
    // The number fields allow the whole range, the slider a sensible part of it
    const fieldLo = Math.min(ruleMin.min, ruleMax.min);
    const fieldHi = Math.max(ruleMin.max, ruleMax.max);
    const lo = sliderMin ?? fieldLo;
    const hi = sliderMax ?? fieldHi;
    let a = SB.setting(minKey);
    let b = SB.setting(maxKey);
    const range = (value, label) => this.h("input", {
      type: "range", class: "btabs-range-input", min: String(lo), max: String(hi), step: String(step),
      value: String(value), "aria-label": label,
    });
    const rMin = range(a, this.S("optTabMinWidth"));
    const rMax = range(b, this.S("optTabMaxWidth"));
    const fillEl = this.h("span", { class: "btabs-range-fill" });
    const track = this.h("div", { class: "btabs-range" }, this.h("span", { class: "btabs-range-track" }), fillEl, rMin, rMax);
    let timer = null;
    const save = (key, value) => {
      if (timer) {
        this.win.clearTimeout(timer);
      }
      timer = this.win.setTimeout(() => this.set(key, value), 60);
    };
    const paint = () => {
      const p = v => ((Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo)) * 100;
      fillEl.style.insetInlineStart = p(a) + "%";
      fillEl.style.insetInlineEnd = (100 - p(b)) + "%";
    };
    const stepMin = this.stepper(a, fieldLo, fieldHi, this.S("optTabMinWidth"), (v) => {
      a = Math.min(v, b);
      rMin.value = String(a);
      paint();
      this.set(minKey, a, { rerender: a !== v });
    }, ruleMin.def, step);
    const stepMax = this.stepper(b, fieldLo, fieldHi, this.S("optTabMaxWidth"), (v) => {
      b = Math.max(v, a);
      rMax.value = String(b);
      paint();
      this.set(maxKey, b, { rerender: b !== v });
    }, ruleMax.def, step);
    const showValue = (stepperEl, v) => {
      const input = stepperEl.querySelector(".btabs-step-val");
      if (input) {
        input.value = String(v);
      }
    };
    rMin.addEventListener("input", () => {
      a = Math.min(Number(rMin.value), b);
      rMin.value = String(a);
      showValue(stepMin, a);
      paint();
      save(minKey, a);
    });
    rMax.addEventListener("input", () => {
      b = Math.max(Number(rMax.value), a);
      rMax.value = String(b);
      showValue(stepMax, b);
      paint();
      save(maxKey, b);
    });
    // After dragging, the number fields get their state (− and + buttons) again
    for (const r of [rMin, rMax]) {
      r.addEventListener("change", () => this.win.setTimeout(() => this.refreshStepper(stepMin, a, fieldLo, fieldHi) || this.refreshStepper(stepMax, b, fieldLo, fieldHi), 0));
    }
    paint();
    return this.keyed(this.h("div", { class: "btabs-rangepair" },
      this.h("span", { class: "btabs-range-end" }, stepMin, this.h("span", { class: "btabs-range-unit", text: unit })),
      track,
      this.h("span", { class: "btabs-range-end" }, stepMax, this.h("span", { class: "btabs-range-unit", text: unit }))), minKey, maxKey);
  }

  /** One slider with a number field (e.g. strength of markings in percent). */
  rangeSingle(key, { step = 1, unit = "" } = {}) {
    const rule = this.SB.SCHEMA[key];
    let value = this.SB.setting(key);
    const input = this.h("input", {
      type: "range", class: "btabs-range-input btabs-range-one", min: String(rule.min), max: String(rule.max), step: String(step),
      value: String(value), "aria-label": key,
    });
    const fillEl = this.h("span", { class: "btabs-range-fill" });
    const track = this.h("div", { class: "btabs-range" }, this.h("span", { class: "btabs-range-track" }), fillEl, input);
    const paint = () => {
      fillEl.style.insetInlineStart = "0%";
      fillEl.style.insetInlineEnd = (100 - ((value - rule.min) / (rule.max - rule.min)) * 100) + "%";
    };
    let timer = null;
    const stepEl = this.stepper(value, rule.min, rule.max, key, (v) => {
      value = v;
      input.value = String(v);
      paint();
      this.set(key, v);
    }, rule.def, step);
    input.addEventListener("input", () => {
      value = Number(input.value);
      const field = stepEl.querySelector(".btabs-step-val");
      if (field) {
        field.value = String(value);
      }
      paint();
      if (timer) {
        this.win.clearTimeout(timer);
      }
      timer = this.win.setTimeout(() => this.set(key, value), 60);
    });
    input.addEventListener("change", () => this.win.setTimeout(() => this.refreshStepper(stepEl, value, rule.min, rule.max), 0));
    paint();
    return this.keyed(this.h("div", { class: "btabs-rangepair btabs-rangesingle" }, track,
      this.h("span", { class: "btabs-range-end" }, stepEl, unit ? this.h("span", { class: "btabs-range-unit", text: unit }) : null)), key);
  }

  /** State of the − and + buttons of a number field after a change from outside. */
  refreshStepper(el, value, min, max) {
    const [dec, inc] = el.querySelectorAll(".btabs-step-btn");
    if (dec && inc) {
      dec.disabled = value <= min;
      inc.disabled = value >= max;
    }
    return false;
  }

  /** Hide the body of a card that has nothing to show (e.g. a function that is off). */
  syncCardBody(card) {
    const body = card && card.querySelector(":scope > .btabs-card-body");
    if (!body) {
      return;
    }
    const empty = ![...body.children].some(c => !c.hidden && !(c.classList.contains("btabs-box") && !c.childElementCount));
    body.hidden = empty;
    card.classList.toggle("btabs-card-nobody", empty);
  }

  /** Replace the content of a box; empty entries (null, false) are left out. */
  fill(box, ...children) {
    box.replaceChildren(...children.flat().filter(Boolean).map(c => this.asRow(c)));
    this.syncCardBody(box.closest(".btabs-card"));
  }

  /**
   * A row of a card is always a block: Zotero's XUL checkboxes and buttons
   * keep the width of their text, so their line would end there.
   */
  asRow(el) {
    const name = el && el.localName;
    if (name === "checkbox" || name === "button" || name === "menulist") {
      return this.h("div", { class: "btabs-optrow" }, el);
    }
    return el;
  }

  /** Part of a card with a heading; title may be [title, text of an “i”]. */
  subsection(title, ...children) {
    const [text, info] = Array.isArray(title) ? title : [title, null];
    return this.h("div", { class: "btabs-subsec" },
      text ? this.h("div", { class: "btabs-subhead-row" }, this.h("h4", { class: "btabs-subhead", text }), info ? this.info(info) : null) : null,
      ...children);
  }

  /** Row with a label on the left and its control on the right; info: text of a small “i”. */
  field(label, control, info) {
    return this.h("div", { class: "btabs-field" },
      this.h("span", { class: "btabs-field-label" }, this.h("label", { text: label }), info ? this.info(info) : null),
      control);
  }

  /**
   * Number with − and + (instead of the system's spin buttons): a field for
   * typing, arrow keys and the two buttons. step: size of one step.
   */
  stepper(value, min, max, label, onChange, fallback, step = 1) {
    let current = Number(value);
    const input = this.h("input", {
      class: "btabs-step-val",
      type: "text",
      inputmode: "numeric",
      role: "spinbutton",
      "aria-label": String(label || "").replace(/:\s*$/, ""),
      "aria-valuemin": String(min),
      "aria-valuemax": String(max),
    });
    if (max >= 1000) {
      input.style.width = "4.4ch";
    }
    const sign = (plus) => {
      const NS = "http://www.w3.org/2000/svg";
      const svg = this.doc.createElementNS(NS, "svg");
      svg.setAttribute("width", "10");
      svg.setAttribute("height", "10");
      svg.setAttribute("viewBox", "0 0 10 10");
      svg.setAttribute("aria-hidden", "true");
      const p = this.doc.createElementNS(NS, "path");
      p.setAttribute("d", plus ? "M1.5 5h7M5 1.5v7" : "M1.5 5h7");
      p.setAttribute("style", "fill:none;stroke:currentColor;stroke-width:1.2;stroke-linecap:round");
      svg.append(p);
      return svg;
    };
    const dec = this.h("button", { class: "btabs-step-btn", tabindex: "-1", "aria-hidden": "true" }, sign(false));
    const inc = this.h("button", { class: "btabs-step-btn", tabindex: "-1", "aria-hidden": "true" }, sign(true));
    const show = () => {
      input.value = String(current);
      input.setAttribute("aria-valuenow", String(current));
      dec.disabled = current <= min;
      inc.disabled = current >= max;
    };
    const commit = (v) => {
      const next = this.Store.clampInt(v, min, max, fallback !== undefined ? fallback : min);
      const changed = next !== current;
      current = next;
      show();
      if (changed) {
        onChange(current);
      }
    };
    dec.addEventListener("click", () => commit(current - step));
    inc.addEventListener("click", () => commit(current + step));
    input.addEventListener("change", () => commit(input.value));
    input.addEventListener("keydown", (e) => {
      if (e.key === "ArrowUp" || e.key === "ArrowDown") {
        e.preventDefault();
        commit(current + (e.key === "ArrowUp" ? step : -step));
      }
      else if (e.key === "Enter") {
        commit(input.value);
      }
    });
    show();
    return this.h("div", { class: "btabs-stepper" }, dec, input, inc);
  }

  /** One sentence below an option. */
  hint(text) {
    return this.h("div", { class: "btabs-hint", text });
  }

  /** Small “i” that shows an explanation on hover or focus. */
  info(text) {
    const pop = this.h("span", { class: "btabs-info-pop", role: "tooltip" },
      String(text).split("\n\n").map(par => this.h("span", { class: "btabs-info-par", text: par })));
    const icon = this.h("span", {
      class: "btabs-info",
      tabindex: "0",
      role: "button",
      "aria-label": this.S("infoTitle"),
    }, "i", pop);
    const place = () => {
      const margin = 8;
      const rootRect = this.root.getBoundingClientRect();
      const iconRect = icon.getBoundingClientRect();
      const viewWidth = this.win.innerWidth;
      const viewHeight = this.win.innerHeight;
      const minLeft = Math.max(rootRect.left, 0) + margin;
      const maxRight = Math.min(rootRect.right, viewWidth) - margin;
      const width = Math.max(200, Math.min(330, maxRight - minLeft));
      const left = Math.min(Math.max(iconRect.left - 10, minLeft), maxRight - width);
      Object.assign(pop.style, { position: "fixed", width: width + "px", left: left + "px", top: (iconRect.bottom + 7) + "px", right: "auto" });
      const height = pop.offsetHeight || 0;
      if (iconRect.bottom + 7 + height > viewHeight - margin && iconRect.top - 7 - height > margin) {
        pop.style.top = (iconRect.top - 7 - height) + "px";
      }
    };
    icon.addEventListener("mouseenter", place);
    icon.addEventListener("focus", place);
    return icon;
  }

  // -------------------------------------------------------------------
  // Settings
  // -------------------------------------------------------------------

  /**
   * Save one setting. rerender: build the page again (for options that
   * show or hide other options); otherwise only the previews follow.
   */
  async set(key, value, { rerender = false } = {}) {
    try {
      await this.own(() => this.Store.setSetting(key, value));
    }
    catch (e) {
      this.SB.logError(e);
      this.alert(this.S("saveError", { msg: e.message }));
      return;
    }
    if (rerender) {
      this.render();
    }
    else {
      this.refreshPreviews();
      this.refreshResets();
    }
  }

  /** Mark own changes to the store so that the observer ignores them. */
  async own(fn) {
    this._self = (this._self || 0) + 1;
    try {
      return await fn();
    }
    finally {
      this._self--;
    }
  }

  onStoreChange(what) {
    if (this._self) {
      return;
    }
    if (what === "settings") {
      this.render();
    }
  }

  refreshPreviews() {
    this.previews = this.previews.filter(p => p.isConnected());
    for (const p of this.previews) {
      try {
        p.update();
      }
      catch (e) {
        this.SB.logError(e);
      }
    }
  }

  // -------------------------------------------------------------------
  // Startup and rendering
  // -------------------------------------------------------------------
  start() {
    // Zotero loads a pane already when the pointer rests on its entry in the list (preferences.js,
    // _handleNavigationMouseOver); the page is built, and the window sized, only once it is shown (family kit 1.3.0)
    this.SB.Kit.whenShown(this.root, () => this.build());
  }

  build() {
    this.root.setAttribute("data-ready", "1");
    this.injectStyle();
    this.render();
    // After the first layout: room for the whole width of the page and three quarters of the screen's height
    this.fitWhenShown();
    this._unlisten = this.Store.onChange(what => this.onStoreChange(what));
    this._unlistenUpdates = this.SB.Updates.onChange(() => this.updateBadge());
    this._unlistenConflicts = this.SB.Conflicts.onChange(() => this.renderConflictWarning());
    this.checkForUpdates();
    this.win.addEventListener("unload", () => {
      this._unlisten();
      this._unlistenUpdates();
      this._unlistenConflicts();
      this.closePopover();
      this.stopEdges();
    });
  }

  /**
   * Lower edge of the head zone (design system 1.4–1.7): the line below the tabs, or below the preview on pages that
   * have one (its last sticky element), while content lies below it.
   */
  watchEdges() {
    this.stopEdges();
    const Kit = this.SB.Kit;
    if (!Kit || !Kit.stickyEdge || !this.navEl) {
      return;
    }
    this._edges = [this.navEl, ...this.root.querySelectorAll(".btabs-pv-sticky")].map(el => Kit.stickyEdge(el));
  }

  stopEdges() {
    for (const stop of this._edges || []) {
      stop();
    }
    this._edges = [];
  }

  /**
   * Zotero's settings window, when it shows Better Tabs: as wide as the
   * page of Better Tabs at its full width (the root's max-width beside
   * Zotero's list of panes) and at least two thirds of the screen high,
   * within the screen. Never smaller than it is; a maximized window stays.
   */
  /** Fits the window once, when the page is shown for the first time (not while Zotero only preloads it). */
  fitWhenShown() {
    const shown = () => this.root.isConnected && this.root.getClientRects().length > 0;
    const fit = () => this.win.requestAnimationFrame(() => this.win.setTimeout(() => this.fitWindow(), 0));
    if (shown()) {
      fit();
      return;
    }
    const onShowing = (e) => {
      if (e.target && e.target.contains && e.target.contains(this.root)) {
        this.win.removeEventListener("showing", onShowing, true);
        fit();
      }
    };
    // Capture: “showing” does not bubble
    this.win.addEventListener("showing", onShowing, true);
  }

  fitWindow() {
    const win = this.win;
    try {
      if (!this.root.isConnected || !this.root.getClientRects().length
        || win.windowState === win.STATE_MAXIMIZED || win.windowState === win.STATE_FULLSCREEN) {
        return;
      }
      const r = this.root.getBoundingClientRect();
      const maxW = this.pageMaxWidth();
      // Room right of the page: padding of Zotero's pane and the scrollbar
      const right = Math.max(24, win.innerWidth - r.right);
      const needInner = Math.ceil(r.left + maxW + right);
      const scr = win.screen;
      const availW = scr.availWidth;
      const availH = scr.availHeight;
      const w = Math.max(win.outerWidth, Math.min(availW, needInner + (win.outerWidth - win.innerWidth)));
      // Always three quarters of the screen's height
      const h = Math.min(availH, Math.round(availH * 3 / 4));
      if (w === win.outerWidth && h === win.outerHeight) {
        return;
      }
      win.resizeTo(w, h);
      // Keep the window on the screen
      const left = scr.availLeft || 0;
      const top = scr.availTop || 0;
      const x = Math.max(left, Math.min(win.screenX, left + availW - w));
      const y = Math.max(top, Math.min(win.screenY, top + availH - h));
      if (x !== win.screenX || y !== win.screenY) {
        win.moveTo(x, y);
      }
    }
    catch (e) {
      this.SB.logError(e);
    }
  }

  /**
   * The widest the page can be: its own max-width, or less if one of Zotero's
   * containers around it is limited (Zotero's pane content has a max-width).
   */
  pageMaxWidth() {
    const win = this.win;
    let max = parseFloat(win.getComputedStyle(this.root).maxWidth) || 820;
    let inner = 0; // margins and paddings between a limited container and the page
    for (let el = this.root.parentElement; el && el !== this.doc.documentElement; el = el.parentElement) {
      const cs = win.getComputedStyle(el);
      const lim = parseFloat(cs.maxWidth);
      if (lim > 0) {
        const pad = cs.boxSizing === "border-box" ? (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0) : 0;
        max = Math.min(max, lim - pad - inner);
      }
      inner += (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
    }
    return Math.max(200, max);
  }

  /** The tabs of the settings page, in this order (agreed structure, see ROADMAP.md). */
  get TABS() {
    return [["tabs", "tabTabs"], ["groups", "tabGroups"], ["popups", "tabPopups"],
      ["general", "tabGeneral"], ["about", "tabAbout"]];
  }

  render() {
    this.closePopover();
    const scroller = this.findScroller();
    const scrollTop = scroller ? scroller.scrollTop : 0;
    const style = this.root.querySelector("style");
    this.root.replaceChildren();
    if (style) {
      this.root.append(style);
    }
    this.previews = [];
    this.sharedPreview = null;
    const S = (k, a) => this.S(k, a);
    const settings = this.Store.data.settings;
    // Font sizes follow Zotero's font size (family kit 1.1.0); transitions follow “Timing and Animations”
    this.root.style.setProperty("--btabs-fs", String(this.SB.Kit.fontScale(this.root.parentElement || this.root)));
    const motion = this.SB.motionAllowed(this.root.ownerDocument.defaultView);
    this.root.style.setProperty("--btabs-anim", (motion ? this.SB.setting("animationDuration") : 0) + "ms");
    this.root.classList.toggle("btabs-nomotion", !motion);

    this.root.append(this.renderHeader());

    const tabs = this.TABS;
    if (!tabs.some(([id]) => id === this.tab)) {
      this.tab = tabs.some(([id]) => id === settings.uiTab) ? settings.uiTab : "tabs";
    }
    this.tabButtons = new Map();
    this.panels = new Map();
    const nav = this.h("div", { class: "btabs-tabs", role: "tablist" });
    for (const [id, key] of tabs) {
      const b = this.h("button", {
        class: "btabs-tab",
        role: "tab",
        "data-tab": id,
        on: { click: () => this.showTab(id) },
      }, this.h("span", { class: "btabs-tab-label" }, S(key)));
      this.tabButtons.set(id, b);
      nav.append(b);
      this.panels.set(id, this.h("div", { class: "btabs-panel", role: "tabpanel", "data-tab": id }));
    }
    this.root.append(nav, ...this.panels.values());
    this.navEl = nav;
    this.conflictEl = null;
    this.renderConflictWarning();

    // Content of the tabs: content/prefs-pages.js
    for (const [id] of tabs) {
      try {
        this.renderPage(id, this.panels.get(id));
      }
      catch (e) {
        this.SB.logError(e);
        this.panels.get(id).append(this.h("div", { class: "btabs-warning", text: String(e) }));
      }
    }
    if (this.notice) {
      const panel = this.panels.get(this.tab);
      panel.insertBefore(this.h("div", { class: "btabs-notice btabs-notice-top", text: this.notice }), panel.firstChild);
      this.notice = null;
    }
    this.showTab(this.tab, false);
    if (scroller) {
      scroller.scrollTop = scrollTop;
    }
    this.watchEdges();
  }

  /**
   * The tabs of the settings and the preview stay at the top (sticky): the
   * preview sits below the tabs, and the gap between them has the color of
   * the page.
   */
  updateSticky() {
    try {
      if (!this.navEl || !this.root.isConnected) {
        return;
      }
      const cs = this.win.getComputedStyle(this.navEl);
      const h = this.navEl.offsetHeight + (parseFloat(cs.marginBottom) || 0);
      this.root.style.setProperty("--btabs-nav-h", h + "px");
      // Background of the page: the first element above the root with a color of its own
      let el = this.root.parentElement;
      while (el) {
        const bg = this.win.getComputedStyle(el).backgroundColor;
        if (bg && bg !== "transparent" && !/rgba\([^)]*,\s*0\)$/.test(bg)) {
          this.root.style.setProperty("--btabs-page", bg);
          break;
        }
        el = el.parentElement;
      }
    }
    catch (e) {
      this.SB.logError(e);
    }
  }

  /** Bottom edge of what stays at the top of the page (tabs and preview), in the coordinates of the window. */
  stickyBottom() {
    const panel = this.panels && this.panels.get(this.tab);
    const pv = panel && panel.querySelector(".btabs-pv-card");
    // Where they end once they stick: the top of the scrolling area, the tabs, the preview
    const scroller = this.findScroller();
    const top = scroller ? scroller.getBoundingClientRect().top : 0;
    const nav = parseFloat(this.root.style.getPropertyValue("--btabs-nav-h")) || 0;
    return top + nav + (pv ? pv.offsetHeight : 0);
  }

  /** The element of the settings window that scrolls. */
  findScroller() {
    let el = this.root.parentElement;
    while (el) {
      const cs = this.win.getComputedStyle(el);
      if (/(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight) {
        return el;
      }
      el = el.parentElement;
    }
    return null;
  }

  /**
   * “Developed by CorsiQa.” with the name linked to the GitHub account (Kit.DEVELOPER); taken from Better Annotations
   * (content/prefs-pages.js, branch design/better-for-zotero).
   */
  developerLine() {
    const dev = this.SB.Kit.DEVELOPER;
    const [before, after] = String(this.S("aboutDeveloper", { author: "\u0000" })).split("\u0000");
    const a = this.h("a", {
      href: dev.url,
      on: {
        click: (e) => {
          e.preventDefault();
          this.openURL(dev.url);
        },
      },
    }, dev.name);
    return this.h("p", { class: "btabs-about-text btabs-developer" }, before || "", a, after || "");
  }

  renderAbout(panel) {
    const S = (k, a) => this.S(k, a);
    const SB = this.SB;
    const P = SB.PROJECT;
    const link = (label, url) => this.button(label, () => this.openURL(url));
    panel.append(
      this.card(S("secAbout"), null, null,
        this.h("div", { class: "btabs-prose" }, ...String(S("aboutText")).split("\n\n").map(t => this.h("p", { class: "btabs-about-text", text: t }))),
        this.h("div", { class: "btabs-hint btabs-about-meta", text: S("versionLabel", { v: SB.version || "?" }) + " · "
          + S("aboutCompat", { min: P.zoteroMin, max: P.zoteroMax }) + " · " + S("aboutLicense", { license: P.license })
            + (P.author ? " · " + S("aboutAuthor", { author: P.author }) : "") }),
      ),
      this.familyCard(),
      this.card(S("secLinks"), null, null,
        this.h("div", { class: "btabs-bar" },
          link(S("btnDocs"), P.docs),
          link(S("btnReleaseNotes"), P.releases),
          link(S("btnReportIssue"), P.bugReport),
          link(S("btnFeatureRequest"), P.featureRequest),
          link(S("btnSourceCode"), P.repo),
        ),
      ),
      // Credits (design system, kit 1.2.0): first the developer, then only projects of others; the plugins of the family
      // are not listed
      this.card(S("secCredits"), null, P.credits.length ? S("aboutCredits") : null,
        this.developerLine(),
        P.credits.length ? this.h("ul", { class: "btabs-credits" }, P.credits.map(([name, author, url, key]) => this.h("li", {},
          this.h("a", {
            href: url,
            on: {
              click: (e) => {
                e.preventDefault();
                this.openURL(url);
              },
            },
          }, name),
          " (" + author + "): " + S(key)))) : null,
      ),
      this.card(S("secData"), null, S("infoData"),
        this.h("div", { class: "btabs-bar" },
          this.h("span", { class: "btabs-hint btabs-grow" }, S("storageLocation") + " ", this.h("code", { class: "btabs-path", text: this.Store.dir })),
          this.button(S("btnShowFolder"), () => this.showFolder())),
      ),
    );
  }

  /**
   * “More plugins” (design system “Better for Zotero”, section “More
   * plugins”): the other plugins of the family as tiles with logo, name, one
   * line and three short points, and a button to their page. A plugin that
   * is not published yet is grayed out with “Coming soon”; an installed one
   * says so. Better Tabs itself is not listed.
   */
  familyCard() {
    const S = (k, a) => this.S(k, a);
    const SB = this.SB;
    const list = this.h("div", { class: "btabs-fam", role: "list" });
    // Texts in the language of the plugin, English otherwise (content/family.js, generated from the design system)
    const text = obj => (obj && (obj[SB.lang] || obj.en)) || "";
    for (const p of SB.FAMILY.plugins.filter(x => x.id !== SB.id)) {
      const soon = !p.url;
      const status = this.h("span", { class: "btabs-fam-badge", hidden: !soon }, soon ? S("famSoon") : "");
      const action = soon
        ? this.button(S("famSoon"), () => {}, { disabled: true })
        : this.button(S("famOpen"), () => this.openURL(p.url), { tooltip: p.url });
      const item = this.h("div", { class: "btabs-fam-item" + (soon ? " btabs-fam-soon" : ""), role: "listitem", "aria-disabled": soon ? "true" : null },
        this.h("img", { class: "btabs-fam-logo", src: SB.rootURI + p.logo, alt: "" }),
        this.h("div", { class: "btabs-fam-main" },
          this.h("div", { class: "btabs-fam-head" }, this.h("span", { class: "btabs-fam-name", text: p.name }), status),
          this.h("div", { class: "btabs-fam-tag", text: text(p.tagline) }),
          this.h("ul", { class: "btabs-fam-points" }, (text(p.features) || []).map(t => this.h("li", { text: t })))),
        this.h("div", { class: "btabs-fam-act" }, action));
      list.append(item);
      // Installed already, also before it is published (a test version): badge “Installed” and the logo in color; the
      // button of a plugin that is not published stays disabled
      this.isInstalled(p.id).then((on) => {
        if (on && item.isConnected) {
          status.textContent = S("famInstalled");
          status.hidden = false;
          status.classList.add("btabs-fam-on");
          item.classList.remove("btabs-fam-soon");
          item.removeAttribute("aria-disabled");
        }
      });
    }
    return this.card(S("secFamily"), S("infoFamily"), S("cardFamily"), list);
  }

  /** Whether a plugin is installed and enabled (AddonManager); false when unknown. */
  async isInstalled(id) {
    try {
      let AM;
      try {
        AM = ChromeUtils.importESModule("resource://gre/modules/AddonManager.sys.mjs").AddonManager;
      }
      catch (e) {
        AM = ChromeUtils.import("resource://gre/modules/AddonManager.jsm").AddonManager;
      }
      const addon = await AM.getAddonByID(id);
      return !!(addon && addon.isActive);
    }
    catch (e) {
      return false;
    }
  }

  renderHeader() {
    const S = (k, a) => this.S(k, a);
    const SB = this.SB;
    const icon = this.h("img", { class: "btabs-logo", src: SB.rootURI + "content/icons/icon.svg", alt: "" });
    this.badge = this.h("span", { class: "btabs-badge" });
    this.updateBtn = this.button(S("btnCheckUpdates"), () => this.onUpdateButton());
    const languageMenu = this.menulist(
      SB.LANGUAGES.map(([value, label]) => ({ value, label: value === "auto" ? S("langAuto") : label })),
      this.Store.data.settings.language || "auto",
      lang => this.onLanguage(lang),
    );
    languageMenu.classList.add("btabs-lang");
    languageMenu.setAttribute("tooltiptext", S("infoGeneral"));
    const header = this.h("div", { class: "btabs-header" },
      icon,
      this.h("div", { class: "btabs-head-main" },
        this.h("div", { class: "btabs-head-title" },
          this.h("span", { class: "btabs-name", text: S("pluginName") }),
          this.h("span", { class: "btabs-version", text: "v" + (SB.version || "?") }),
          this.badge,
          this.info(S("infoUpdates")),
        ),
        this.h("div", { class: "btabs-tagline", text: S("tagline") }),
        this.updateHint = this.h("div", { class: "btabs-update-hint", hidden: true },
          this.updateHintText = this.h("span"),
          this.h("div", { class: "btabs-bar btabs-end" },
            this.button(S("btnEnableAutoUpdates"), () => this.onEnableAutoUpdates())),
        ),
      ),
      this.h("div", { class: "btabs-head-side" },
        this.updateBtn,
        this.h("div", { class: "btabs-lang-row", title: S("infoGeneral") }, this.globeIcon(), languageMenu),
        this.advancedToggle(),
      ),
    );
    this.updateBadge();
    return header;
  }

  globeIcon() {
    const svg = this.SB.Icons.make(this.doc, "globe", 14);
    svg.setAttribute("class", "btabs-globe");
    return svg;
  }

  showTab(id, persist = true) {
    this.tab = id;
    for (const [key, panel] of this.panels) {
      panel.hidden = key !== id;
      this.tabButtons.get(key).classList.toggle("btabs-tab-on", key === id);
      this.tabButtons.get(key).setAttribute("aria-selected", key === id ? "true" : "false");
    }
    // The one preview moves into the open tab and is drawn again there (measured while visible)
    const slot = this.panels.get(id) && this.panels.get(id).querySelector(".btabs-pv-slot");
    const pv = this.sharedPreview;
    if (slot && pv) {
      if (pv.el.parentNode !== slot) {
        slot.append(pv.el);
      }
      try {
        pv.update();
      }
      catch (e) {
        this.SB.logError(e);
      }
    }
    this.win.requestAnimationFrame(() => {
      this.updateSticky();
      // The edge of the zone of the page now shown (its preview was hidden before)
      this._edges && this._edges.length && this.watchEdges();
    });
    if (persist && this.Store.data.settings.uiTab !== id) {
      this.own(() => this.Store.setSetting("uiTab", id));
    }
  }

  /** Go to a card (from the preview): switch the settings tab, scroll there, flash the card. */
  goToCard(tab, titleKey) {
    this.hidePvTip();
    if (this.tab !== tab) {
      this.showTab(tab);
    }
    const title = this.S(titleKey);
    const card = [...this.root.querySelectorAll(".btabs-card")].find(c => c.dataset.title === title);
    if (!card) {
      return;
    }
    // Below the tabs and the preview, which stay at the top
    const scroller = this.findScroller();
    const delta = card.getBoundingClientRect().top - (this.stickyBottom() + 10);
    if (scroller) {
      scroller.scrollBy({ top: delta, behavior: "smooth" });
    }
    else {
      card.scrollIntoView({ block: "center", behavior: "smooth" });
    }
    for (const el of this.root.querySelectorAll(".btabs-flash")) {
      el.classList.remove("btabs-flash");
    }
    // Light up once the card has arrived (after the smooth scrolling)
    this.win.clearTimeout(this._flashTimer);
    this._flashTimer = this.win.setTimeout(() => this.tab === tab && this.flashCard(card), 380);
  }

  /** Small note below an element of the preview: which cards change it. */
  showPvTip(el, targets, hintKey = "pvTipClick") {
    this.hidePvTip();
    const S = k => this.S(k);
    // “tab:card” or “tab:card>subsection”: parts of one card stand together (“Look › Colors, Number of Tabs”);
    // a card on another tab of the settings names its tab
    const tabNames = new Map(this.TABS);
    const cards = new Map();
    for (const t of targets) {
      const [tab, path] = t.split(":");
      const [card, sub] = path.split(">");
      const id = tab + ":" + card;
      cards.has(id) || cards.set(id, { tab, card, subs: [] });
      sub && cards.get(id).subs.push(S(sub));
    }
    const names = [...cards.values()].map(({ tab, card, subs }) => {
      const name = S(card) + (subs.length ? " › " + subs.join(", ") : "");
      return tab === this.tab ? name : this.S("pvTipOnTab", { name, tab: S(tabNames.get(tab)) });
    });
    const tip = this.h("div", { class: "btabs-pvtip" },
      this.h("div", { class: "btabs-pvtip-title", text: S("pvTipTitle") }),
      this.h("div", { text: names.join(" · ") }),
      this.h("div", { class: "btabs-pvtip-hint", text: S(hintKey) }));
    this.root.append(tip);
    const rootRect = this.root.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const w = tip.offsetWidth;
    tip.style.left = Math.max(0, Math.min(r.left - rootRect.left, rootRect.width - w)) + "px";
    tip.style.top = (r.bottom - rootRect.top + 6) + "px";
    this.pvTip = tip;
  }

  hidePvTip() {
    this.pvTip?.remove();
    this.pvTip = null;
  }

  openURL(url) {
    try {
      Zotero.launchURL(url);
    }
    catch (e) {
      this.SB.logError(e);
    }
  }

  async onLanguage(lang) {
    if (!lang || lang === (this.Store.data.settings.language || "auto")) {
      return;
    }
    await this.own(() => this.Store.setSetting("language", lang));
    this.notice = this.S("optRestartHint");
    this.render();
  }

  // --- Updates ---------------------------------------------------------
  updateBadge() {
    if (!this.badge) {
      return;
    }
    const S = (k, a) => this.S(k, a);
    const st = this.SB.Updates.state;
    const map = {
      idle: ["", ""],
      checking: [S("upChecking"), "busy"],
      current: [S("upCurrent"), "ok"],
      available: [S("upAvailable", { v: st.version }), "warn"],
      error: [S("upError"), "err"],
      installing: [S("upInstalling"), "busy"],
      installed: [S("upInstalled"), "ok"],
    };
    const [text, kind] = map[st.status] || map.idle;
    this.badge.textContent = text;
    this.badge.className = "btabs-badge" + (kind ? " btabs-badge-" + kind : "");
    this.badge.hidden = !text;
    if (st.status === "error") {
      this.badge.setAttribute("title", S("upErrorTip"));
    }
    else {
      this.badge.removeAttribute("title");
    }
    if (this.updateHint) {
      const show = st.status === "available" && st.autoUpdate === false;
      this.updateHint.hidden = !show;
      this.updateHintText.textContent = show ? S("upAutoOffHint", { v: st.version }) : "";
    }
    if (this.updateBtn) {
      this.updateBtn.setAttribute("label", st.status === "available" ? S("btnInstallUpdate") : S("btnCheckUpdates"));
      this.setDisabled(this.updateBtn, st.status === "checking" || st.status === "installing" || st.status === "installed");
    }
  }

  /** Check for updates when the settings open; install right away if automatic updates are allowed. */
  async checkForUpdates() {
    const U = this.SB.Updates;
    const st = U.state.status === "idle" ? await U.check() : U.state;
    if (st.status === "available" && st.autoUpdate === true) {
      U.install();
    }
  }

  async onEnableAutoUpdates() {
    try {
      await this.SB.Updates.enableAutoUpdates();
      this.notice = this.S("upAutoEnabled");
      this.render();
    }
    catch (e) {
      this.SB.logError(e);
      this.alert(this.S("saveError", { msg: e.message }));
    }
  }

  onUpdateButton() {
    const U = this.SB.Updates;
    if (U.state.status === "available") {
      U.install();
    }
    else {
      U.check();
    }
  }

  // --- Popover (palette menu) -----------------------------------------
  closePopover() {
    this.endPreviewChoice();
    if (this.popover) {
      this.popover.cleanup();
      this.popover.el.remove();
      this.popover = null;
    }
  }

  /** Show el as a popover below anchor; closes on a click outside and Esc. */
  openPopover(el, anchor) {
    this.closePopover();
    this.root.append(el);
    const rootRect = this.root.getBoundingClientRect();
    const a = anchor.getBoundingClientRect();
    el.style.left = Math.max(0, Math.min(a.right - rootRect.left - el.offsetWidth, rootRect.width - el.offsetWidth)) + "px";
    el.style.top = (a.bottom - rootRect.top + 6) + "px";
    const onDown = (e) => {
      if (!el.contains(e.target) && !anchor.contains(e.target)) {
        this.closePopover();
      }
    };
    const onKey = (e) => {
      if (e.key === "Escape") {
        this.closePopover();
      }
    };
    this.doc.addEventListener("mousedown", onDown, true);
    this.doc.addEventListener("keydown", onKey, true);
    this.popover = {
      el,
      cleanup: () => {
        this.doc.removeEventListener("mousedown", onDown, true);
        this.doc.removeEventListener("keydown", onKey, true);
      },
    };
  }

  // --- Dialogs and files ------------------------------------------------
  alert(text) {
    Services.prompt.alert(this.win, this.S("pluginName"), text);
  }

  confirm(title, text, actionLabel) {
    const ps = Services.prompt;
    const flags = ps.BUTTON_POS_0 * ps.BUTTON_TITLE_IS_STRING + ps.BUTTON_POS_1 * ps.BUTTON_TITLE_IS_STRING + ps.BUTTON_POS_1_DEFAULT;
    return ps.confirmEx(this.win, title, text, flags, actionLabel, this.S("dlgCancel"), null, null, {}) === 0;
  }

  showFolder() {
    try {
      if (Zotero.File.reveal) {
        Zotero.File.reveal(this.Store.path);
        return;
      }
    }
    catch (e) {}
    try {
      Zotero.launchFile(this.Store.dir);
    }
    catch (e) {
      this.SB.logError(e);
    }
  }

  // --- Conflict warning -------------------------------------------------
  renderConflictWarning() {
    const C = this.SB.Conflicts;
    const S = (k, a) => this.S(k, a);
    const old = this.conflictEl;
    this.conflictEl = null;
    if (!this.navEl || !C.warningVisible()) {
      old?.remove();
      return;
    }
    const plugins = C.activePlugins();
    const close = this.h("button", {
      class: "btabs-warning-close",
      title: S("btnCloseWarning"),
      "aria-label": S("btnCloseWarning"),
      on: { click: () => C.dismiss().catch(e => this.SB.logError(e)) },
    }, this.SB.Icons.make(this.doc, "close", 16));
    const el = this.h("div", { class: "btabs-warning", role: "note" },
      this.h("div", { class: "btabs-prose" }, ...C.warningText(plugins).split("\n\n").map(t => this.h("p", { text: t }))),
      this.h("div", { class: "btabs-bar btabs-warning-actions" },
        this.button(S("btnManagePlugins"), () => C.openPluginManager())),
      close);
    if (old) {
      old.replaceWith(el);
    }
    else {
      this.navEl.after(el);
    }
    this.conflictEl = el;
  }

  injectStyle() {
    const style = this.h("style", {});
    // Frame and menus of the family UI kit, then the parts of Better Tabs; the color picker and the swatches of the
    // group panel are used here too (accent color)
    const Kit = BetterTabs.Kit;
    style.textContent = Kit.css() + "\n" + BetterTabs.PREFS_CSS + "\n" + Kit.menuCSS() + "\n" + BetterTabs.GroupPanel.CSS;
    this.root.append(style);
  }
};
