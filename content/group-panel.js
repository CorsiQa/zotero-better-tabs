/* Better Tabs – panel of a group tab (roadmap G2, G5)
 *
 * Right-click on a group tab, or a new group: the group tab itself becomes
 * the field for its name (same color, no frame; the tab shows an outline in
 * the accent color while it is edited). Below it opens a panel that looks
 * like Zotero's context menus, with the colors on top, as in the group
 * editor of Google Chrome: the eight colors of the chosen palette as small
 * rounded squares and a button for a custom color. The custom color opens
 * a color picker in the panel (color field, hue, hex field, system dialog),
 * the choice of the palette and the recently used colors.
 *
 * The color picker is adapted from Better Annotations
 * (CorsiQa/zotero-better-annotations, content/color-picker.js, commit
 * 775e8db): same color field, hue slider, hex field and system dialog,
 * here inline in the panel and without the palette list.
 */

/* global BetterTabs */

// -------------------------------------------------------------------------
// Color picker (inline): color field, hue, preview, hex field, system dialog
// -------------------------------------------------------------------------
BetterTabs.ColorPicker = class {
  /** host: { h, S, doc }; color: start color; onInput(color) while choosing; onDone() for “Done”. */
  constructor(host, { color, onInput, onDone }) {
    this.host = host;
    this.initial = BetterTabs.normalize(color) || "#2ea8e5";
    this.color = this.initial;
    this.hsv = BetterTabs.hexToHsv(this.initial);
    this.onInput = onInput;
    this.onDone = onDone;
    this.build();
  }

  build() {
    const { h, S } = this.host;
    const SB = BetterTabs;
    this.svKnob = h("div", "btabs-cp-knob");
    this.sv = h("div", "btabs-cp-sv");
    this.sv.append(this.svKnob);
    this.hueKnob = h("div", "btabs-cp-knob");
    this.hue = h("div", "btabs-cp-hue");
    this.hue.append(this.hueKnob);
    const oldPrev = h("span");
    oldPrev.style.background = this.initial;
    this.newPrev = h("span");
    const preview = h("div", "btabs-cp-preview");
    preview.append(oldPrev, this.newPrev);
    this.hexIn = h("input", "btabs-cp-hex");
    this.hexIn.type = "text";
    this.hexIn.value = this.initial;
    this.hexIn.spellcheck = false;
    this.hexIn.maxLength = 7;
    this.hexIn.setAttribute("aria-label", "Hex");
    this.hexIn.addEventListener("input", () => {
      const c = SB.normalize(this.hexIn.value);
      if (c) {
        this.hsv = SB.hexToHsv(c);
        this.apply(c, false);
      }
    });
    this.hexIn.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        e.stopPropagation();
        this.onDone && this.onDone();
      }
    });
    this.native = h("input", "btabs-cp-native");
    this.native.type = "color";
    this.native.tabIndex = -1;
    this.native.addEventListener("input", () => {
      const c = SB.normalize(this.native.value);
      if (c) {
        this.hsv = SB.hexToHsv(c);
        this.apply(c, true);
      }
    });
    const sys = h("button", "btabs-cp-btn");
    sys.textContent = S("pickerSystem");
    sys.title = S("pickerSystemTip");
    sys.addEventListener("click", () => {
      this.native.value = this.color;
      this.native.click();
    });
    const done = h("button", "btabs-cp-btn btabs-cp-done");
    done.textContent = S("pickerDone");
    done.addEventListener("click", () => this.onDone && this.onDone());
    const row = h("div", "btabs-cp-row");
    row.append(preview, this.hexIn, sys, done, this.native);
    this.el = h("div", "btabs-cp");
    this.el.append(this.sv, this.hue, row);
    this.bindDrag(this.sv, (x, y, r) => {
      this.hsv.s = Math.max(0, Math.min(1, x / r.width));
      this.hsv.v = Math.max(0, Math.min(1, 1 - y / r.height));
      this.apply(SB.hsvToHex(this.hsv), true);
    });
    this.bindDrag(this.hue, (x, y, r) => {
      this.hsv.h = Math.max(0, Math.min(359.9, x / r.width * 360));
      this.apply(SB.hsvToHex(this.hsv), true);
    });
    this.updateVisuals(this.initial);
  }

  /** Report pointer positions inside el to onPos while the primary button is held. */
  bindDrag(el, onPos) {
    const handler = (e) => {
      const r = el.getBoundingClientRect();
      onPos(e.clientX - r.left, e.clientY - r.top, r);
    };
    el.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) {
        return;
      }
      e.preventDefault();
      try {
        el.setPointerCapture(e.pointerId);
      }
      catch (_) {}
      handler(e);
      const move = ev => handler(ev);
      const up = () => {
        el.removeEventListener("pointermove", move);
        el.removeEventListener("pointerup", up);
        el.removeEventListener("pointercancel", up);
      };
      el.addEventListener("pointermove", move);
      el.addEventListener("pointerup", up);
      el.addEventListener("pointercancel", up);
    });
  }

  /** Set a color from outside (e.g. a recent color). */
  set(color) {
    const c = BetterTabs.normalize(color);
    if (c) {
      this.hsv = BetterTabs.hexToHsv(c);
      this.apply(c, true);
    }
  }

  apply(color, updateHexField) {
    this.color = color;
    if (updateHexField) {
      this.hexIn.value = color;
    }
    this.updateVisuals(color);
    this.onInput && this.onInput(color);
  }

  updateVisuals(color) {
    const { h, s, v } = this.hsv;
    this.sv.style.backgroundColor = BetterTabs.hsvToHex({ h, s: 1, v: 1 });
    this.svKnob.style.left = (s * 100) + "%";
    this.svKnob.style.top = ((1 - v) * 100) + "%";
    this.hueKnob.style.left = (h / 360 * 100) + "%";
    this.newPrev.style.background = color;
  }

  get changed() {
    return this.color !== this.initial;
  }
};

// -------------------------------------------------------------------------
// Swatches (shared with the settings page): rounded squares, the chosen one
// with a check mark in the contrasting color
// -------------------------------------------------------------------------
BetterTabs.Swatches = {
  /** A color swatch button. */
  make(h, doc, color, { label, current = false, onPick } = {}) {
    const b = h("button", "btabs-sw" + (current ? " btabs-current" : ""));
    b.style.setProperty("--c", color);
    b.style.setProperty("--c-text", BetterTabs.textOn(color));
    b.title = label || color;
    b.setAttribute("aria-label", label || color);
    b.setAttribute("aria-pressed", current ? "true" : "false");
    if (current) {
      b.append(this.check(doc));
    }
    onPick && b.addEventListener("click", onPick);
    return b;
  },

  /** The button for a custom color: the gradient of the design system with a drawn “+”. */
  custom(h, doc, label, onPick) {
    const b = h("button", "btabs-sw btabs-sw-custom");
    b.title = label;
    b.setAttribute("aria-label", label);
    b.append(this.plus(doc));
    b.addEventListener("click", onPick);
    return b;
  },

  svg(doc, d, width) {
    const NS = "http://www.w3.org/2000/svg";
    const svg = doc.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 12 12");
    svg.setAttribute("width", "10");
    svg.setAttribute("height", "10");
    svg.setAttribute("aria-hidden", "true");
    const p = doc.createElementNS(NS, "path");
    p.setAttribute("d", d);
    p.setAttribute("style", "fill:none;stroke:currentColor;stroke-width:" + width + ";stroke-linecap:round;stroke-linejoin:round");
    svg.append(p);
    return svg;
  },

  check(doc) {
    return this.svg(doc, "M2.5 6.3l2.3 2.3 4.7-5", 1.8);
  },

  plus(doc) {
    return this.svg(doc, "M6 2v8M2 6h8", 1.8);
  },

  /** CSS for the swatches; scope: selector the rules start with ("" in the main window). */
  css(scope) {
    const D = BetterTabs.Design;
    const stops = D ? D.HEADER_STOPS.map(([name]) => D.color(name)) : ["#2BC4A9", "#2EA8E5", "#6B7FF0"];
    const s = scope ? scope + " " : "";
    return `
${s}.btabs-sw { appearance: none; -moz-appearance: none; box-sizing: border-box; flex: none; display: inline-flex; align-items: center; justify-content: center;
  width: 16px; height: 16px; margin: 0; padding: 0; border: 0; border-radius: 4px; background: var(--c);
  box-shadow: inset 0 0 0 1px rgba(0,0,0,.15); color: var(--c-text, #fff); cursor: pointer; }
${s}.btabs-sw:hover { box-shadow: inset 0 0 0 1px rgba(0,0,0,.4); }
${s}.btabs-sw:focus-visible { outline: 2px solid var(--color-focus-border, var(--accent-blue, #4072e5)); outline-offset: 1px; }
${s}.btabs-sw > svg { display: block; }
${s}.btabs-sw-custom { background: linear-gradient(135deg, ${stops.join(", ")}); color: #fff; }
${s}.btabs-sw-custom > svg { filter: drop-shadow(0 0 1px rgba(0,0,0,.45)); }
${s}.btabs-sws { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; }
`;
  },
};

// -------------------------------------------------------------------------
// Panel of a group tab
// -------------------------------------------------------------------------
BetterTabs.GroupPanel = {
  current: null, // { bar, groupID, el, input, startName, picker, colorSnapshot, anchor }

  get SB() {
    return BetterTabs;
  },

  /** CSS in the main window: name field, panel in the style of Zotero's menus, swatches, picker. */
  get CSS() {
    return `
.btabs-head .btabs-head-input { box-sizing: content-box; flex: none; min-width: 2ch; max-width: 22em; margin: 0; padding: 0; border: 0; border-radius: 0;
  font: inherit; font-weight: 600; color: inherit; background: transparent; outline: none; box-shadow: none; -moz-appearance: none; appearance: none;
  -moz-window-dragging: no-drag; caret-color: currentColor; }
.btabs-head .btabs-head-input::selection { background: color-mix(in srgb, var(--btabs-accent) 30%, transparent); color: inherit; }
.btabs-gpanel { position: fixed; z-index: 2147483646; box-sizing: border-box; min-width: 200px; max-width: 300px; padding: 4px 0;
  border-radius: 8px; font: menu; color: MenuText; background: Menu; border: 1px solid color-mix(in srgb, MenuText 14%, transparent);
  box-shadow: 0 4px 14px rgba(0,0,0,.18); -moz-window-dragging: no-drag; }
.btabs-gp-colors { padding: 6px 12px 7px; }
.btabs-gp-sep { height: 1px; margin: 4px 8px; background: color-mix(in srgb, MenuText 14%, transparent); }
.btabs-gp-item { appearance: none; -moz-appearance: none; display: flex; align-items: center; gap: 8px; width: calc(100% - 8px); box-sizing: border-box;
  min-height: 24px; margin: 0 4px; padding: 3px 10px 3px 12px; border: 0; border-radius: 4px; background: transparent; color: inherit; font: inherit;
  text-align: start; white-space: nowrap; cursor: default; }
.btabs-gp-item:hover, .btabs-gp-item:focus-visible { background: color-mix(in srgb, MenuText 10%, transparent); outline: none; }
.btabs-gp-item:disabled { opacity: .45; }
.btabs-gp-label { flex: 1; overflow: hidden; text-overflow: ellipsis; }
.btabs-gp-key { margin-inline-start: 24px; opacity: .6; }
${BetterTabs.Swatches.css("")}
.btabs-cp { display: flex; flex-direction: column; gap: 7px; padding: 2px 12px 8px; }
.btabs-cp-sv { position: relative; height: 112px; border-radius: 5px; cursor: crosshair; touch-action: none;
  background-image: linear-gradient(to top, #000, rgba(0,0,0,0)), linear-gradient(to right, #fff, rgba(255,255,255,0)); }
.btabs-cp-hue { position: relative; height: 10px; border-radius: 5px; cursor: pointer; touch-action: none;
  background: linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00); }
.btabs-cp-knob { position: absolute; width: 11px; height: 11px; margin: -5.5px 0 0 -5.5px; border-radius: 50%; box-sizing: border-box;
  border: 2px solid #fff; box-shadow: 0 0 0 1px rgba(0,0,0,.4), 0 1px 3px rgba(0,0,0,.4); pointer-events: none; }
.btabs-cp-hue .btabs-cp-knob { top: 50%; }
.btabs-cp-row { display: flex; align-items: center; gap: 5px; }
.btabs-cp-preview { display: flex; flex: none; width: 30px; height: 20px; border-radius: 4px; overflow: hidden; box-shadow: inset 0 0 0 1px rgba(0,0,0,.15); }
.btabs-cp-preview > span { flex: 1; }
.btabs-cp-hex { width: 7ch; flex: 1 1 7ch; min-width: 0; margin: 0; padding: 1px 5px; font: 11.5px ui-monospace, Menlo, Consolas, monospace; color: FieldText;
  border-radius: 4px; border: 1px solid color-mix(in srgb, MenuText 22%, transparent); background: Field; outline: none; box-shadow: none; }
.btabs-cp-hex:focus { border-color: var(--btabs-accent); }
.btabs-cp-btn { appearance: none; -moz-appearance: none; flex: none; margin: 0; padding: 1px 8px; min-height: 20px; font: inherit; color: inherit; border-radius: 4px;
  border: 1px solid color-mix(in srgb, MenuText 22%, transparent); background: color-mix(in srgb, MenuText 4%, Menu); }
.btabs-cp-btn:hover { background: color-mix(in srgb, MenuText 10%, Menu); }
.btabs-cp-done { background: var(--accent-blue, #4072e5); border-color: transparent; color: #fff; }
.btabs-cp-done:hover { background: color-mix(in srgb, var(--accent-blue, #4072e5) 88%, #000); }
.btabs-cp-native { position: absolute; width: 1px; height: 1px; opacity: 0; pointer-events: none; }
.btabs-cp-label { color: color-mix(in srgb, MenuText 65%, transparent); font-size: .92em; }
.btabs-cp-select { flex: 1; min-width: 0; margin: 0; padding: 1px 4px; font: inherit; color: FieldText; border-radius: 4px;
  border: 1px solid color-mix(in srgb, MenuText 22%, transparent); background: Field; }
`;
  },

  /** Open the panel below the group tab; the name field gets the focus. */
  open(bar, groupID, { selectName = true, anchor = null } = {}) {
    const SB = this.SB;
    const G = SB.Groups;
    const group = G.get(groupID);
    if (!group) {
      return;
    }
    this.close(true);
    bar.hideTip();
    bar.popout.close(true);
    const doc = bar.doc;
    const h = (tag, cls) => bar.h(tag, cls);
    const input = h("input", "btabs-head-input");
    input.type = "text";
    input.value = group.name;
    input.spellcheck = false;
    input.setAttribute("aria-label", SB.S("renameText"));
    const cur = { bar, groupID, input, startName: group.name, picker: null, colorSnapshot: false };
    this.current = cur;
    bar.editing = { groupID, input };
    bar.render(true);

    const fit = () => {
      const canvas = this._canvas || (this._canvas = doc.createElementNS("http://www.w3.org/1999/xhtml", "canvas"));
      const ctx = canvas.getContext("2d");
      ctx.font = bar.win.getComputedStyle(input).font;
      input.style.width = Math.ceil(ctx.measureText(input.value || " ").width + 2) + "px";
    };
    input.addEventListener("input", fit);
    input.addEventListener("keydown", (e) => {
      e.stopPropagation();
      if (e.key === "Enter") {
        e.preventDefault();
        this.close(true);
      }
      else if (e.key === "Escape") {
        e.preventDefault();
        input.value = cur.startName;
        this.close(true);
      }
    });
    input.addEventListener("mousedown", e => e.stopPropagation());
    input.addEventListener("click", e => e.stopPropagation());

    const el = h("div", "btabs-gpanel");
    el.setAttribute("role", "menu");
    cur.el = el;
    this.fill(cur);
    bar.bar.append(el);
    this.position(cur);
    fit();
    input.focus();
    if (selectName) {
      input.select();
    }

    // Close: click outside, Esc in the panel, window resized
    const onDown = (e) => {
      if (!el.contains(e.target) && e.target !== input) {
        this.close(true);
      }
    };
    const onKey = (e) => {
      if (e.key === "Escape" && el.contains(e.target)) {
        e.preventDefault();
        e.stopPropagation();
        this.close(true);
      }
    };
    const onResize = () => this.close(true);
    doc.addEventListener("mousedown", onDown, true);
    doc.addEventListener("keydown", onKey, true);
    bar.win.addEventListener("resize", onResize);
    cur.cleanup = () => {
      doc.removeEventListener("mousedown", onDown, true);
      doc.removeEventListener("keydown", onKey, true);
      bar.win.removeEventListener("resize", onResize);
    };
  },

  /** Colors, actions and (when open) the color picker. */
  fill(cur) {
    const SB = this.SB;
    const G = SB.Groups;
    const S = (k, a) => SB.S(k, a);
    const bar = cur.bar;
    const h = (tag, cls) => bar.h(tag, cls);
    const group = G.get(cur.groupID);
    if (!group) {
      this.close(false);
      return;
    }
    const el = cur.el;
    el.replaceChildren();

    // Colors of the palette and the button for a custom color
    const row = h("div", "btabs-sws btabs-gp-colors");
    const pal = SB.palette(SB.setting("groupPalette"));
    pal.colors.forEach((c, i) => {
      row.append(SB.Swatches.make(h, bar.doc, c, {
        label: S("colorN", { n: i + 1 }),
        current: group.color === i,
        onPick: () => {
          G.setColor(group.id, i);
          this.refresh();
        },
      }));
    });
    row.append(SB.Swatches.custom(h, bar.doc, S("gpCustomColor"), () => {
      if (cur.picker) {
        this.closePicker(cur);
      }
      else {
        this.openPicker(cur);
      }
    }));
    el.append(row);
    if (cur.picker) {
      el.append(cur.picker.el, this.pickerExtras(cur));
    }

    // Actions in the style of Zotero's menus
    const item = (label, fn, { disabled = false, key = "" } = {}) => {
      const b = h("button", "btabs-gp-item");
      b.setAttribute("role", "menuitem");
      const l = h("span", "btabs-gp-label");
      l.textContent = label;
      b.append(l);
      if (key) {
        const k = h("span", "btabs-gp-key");
        k.textContent = key;
        b.append(k);
      }
      b.disabled = disabled;
      b.addEventListener("click", () => {
        this.close(true);
        fn();
      });
      el.append(b);
    };
    const sep = () => el.append(h("div", "btabs-gp-sep"));
    const keyOf = action => SB.Shortcuts ? SB.Shortcuts.format(SB.Shortcuts.get(action)) : "";
    sep();
    const pinned = G.isPinnedGroup(group.id);
    if (!pinned) {
      item(S(group.collapsed ? "menuExpand" : "menuCollapse"), () => bar.toggleGroup(group.id), { key: keyOf("toggleGroup") });
    }
    if (SB.setting("pinEnabled")) {
      item(S(pinned ? "menuUnpinGroup" : "menuPinGroup"), () => G.setPinnedGroup(group.id, !pinned));
    }
    item(S("menuUngroup"), () => G.ungroup(group.id));
    item(S("menuCloseGroup"), () => bar.closeGroup(group.id));
    sep();
    item(S("menuSaveAsCollection"), () => bar.saveGroupAsCollection(group.id));
    if (G.canUndo()) {
      sep();
      item(G.undoLabel(), () => G.undo(bar.win), { key: keyOf("undo") });
    }
  },

  /** Below the picker: the palette (for all groups) and the recently used colors. */
  pickerExtras(cur) {
    const SB = this.SB;
    const S = (k, a) => SB.S(k, a);
    const bar = cur.bar;
    const h = (tag, cls) => bar.h(tag, cls);
    const box = h("div", "btabs-cp");
    const palRow = h("div", "btabs-cp-row");
    const label = h("span", "btabs-cp-label");
    label.textContent = S("gpPalette");
    const select = h("select", "btabs-cp-select");
    for (const p of SB.PALETTES) {
      const o = h("option");
      o.value = p.key;
      o.textContent = S(p.key);
      o.selected = p.key === SB.setting("groupPalette");
      select.append(o);
    }
    select.addEventListener("change", async () => {
      await SB.Store.setSetting("groupPalette", select.value);
      this.refresh(true);
    });
    palRow.append(label, select);
    box.append(palRow);
    const recent = SB.setting("recentColors") || [];
    if (recent.length) {
      const label2 = h("span", "btabs-cp-label");
      label2.textContent = S("gpRecent");
      const sws = h("div", "btabs-sws");
      const current = cur.picker ? cur.picker.color : null;
      for (const c of recent.slice(0, 12)) {
        sws.append(SB.Swatches.make(h, bar.doc, c, {
          current: current === c,
          onPick: () => cur.picker && cur.picker.set(c),
        }));
      }
      box.append(label2, sws);
    }
    return box;
  },

  openPicker(cur) {
    const SB = this.SB;
    const G = SB.Groups;
    const group = G.get(cur.groupID);
    if (!group) {
      return;
    }
    const bar = cur.bar;
    cur.picker = new SB.ColorPicker({ h: (tag, cls) => bar.h(tag, cls), S: (k, a) => SB.S(k, a), doc: bar.doc }, {
      color: G.colorOf(group),
      onInput: (c) => {
        // One undo step for the whole choice
        if (!cur.colorSnapshot) {
          G.snapshot("undoColor");
          cur.colorSnapshot = true;
        }
        G.setColor(cur.groupID, c, { undo: false });
      },
      onDone: () => this.closePicker(cur),
    });
    this.fill(cur);
    this.position(cur);
  },

  closePicker(cur) {
    if (cur.picker && cur.picker.changed) {
      this.SB.addRecentColor(cur.picker.color);
    }
    cur.picker = null;
    cur.colorSnapshot = false;
    this.fill(cur);
    this.position(cur);
  },

  /** Draw again after a change (e.g. the chosen color); an open picker is left alone unless forced. */
  refresh(force = false) {
    const cur = this.current;
    if (cur && (force || !cur.picker)) {
      this.fill(cur);
    }
  },

  position(cur) {
    const bar = cur.bar;
    const head = bar.heads.get(cur.groupID) || bar.pinNodes.get("g:" + cur.groupID);
    if (!head || !cur.el) {
      return;
    }
    const r = head.getBoundingClientRect();
    const barRect = bar.bar.getBoundingClientRect();
    const w = cur.el.offsetWidth || 240;
    const left = Math.max(4, Math.min(r.left, bar.win.innerWidth - w - 4));
    cur.el.style.left = left + "px";
    cur.el.style.top = (Math.max(r.bottom, barRect.bottom - 2) + 2) + "px";
  },

  /** Close the panel; commit: keep the typed name. */
  close(commit) {
    const cur = this.current;
    if (!cur) {
      return;
    }
    this.current = null;
    cur.cleanup && cur.cleanup();
    if (cur.picker && cur.picker.changed) {
      this.SB.addRecentColor(cur.picker.color);
    }
    cur.el && cur.el.remove();
    const name = cur.input.value;
    cur.bar.editing = null;
    if (commit && name.trim() && name.trim() !== cur.startName) {
      this.SB.Groups.rename(cur.groupID, name);
    }
    else {
      cur.bar.render(true);
    }
    try {
      this.SB.TabsAPI.refocus(cur.bar.win);
    }
    catch (e) {}
  },
};
