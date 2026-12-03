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
  /** host: { h, S, doc }; color: start color; onInput(color) while choosing; onDone() for “Done”; onRemove() adds “Remove”. */
  constructor(host, { color, onInput, onDone, onRemove = null }) {
    this.host = host;
    this.onRemove = onRemove;
    this.initial = BetterTabs.normalize(color) || BetterTabs.Design.color("zotero-blue");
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
    this.hexIn.setAttribute("no-native", "true"); // without Zotero's input style on Windows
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
    row.append(preview, this.hexIn, sys);
    // Optional: remove the color (a color of the custom palette)
    if (this.onRemove) {
      const remove = h("button", "btabs-cp-btn");
      remove.textContent = S("pickerRemove");
      remove.addEventListener("click", () => this.onRemove());
      row.append(remove);
    }
    row.append(done, this.native);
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

  /** The button for a custom color: a gray square with a drawn “+”. */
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
    const s = scope ? scope + " " : "";
    return `
${s}.btabs-sw { appearance: none; -moz-appearance: none; box-sizing: border-box; flex: none; display: inline-flex; align-items: center; justify-content: center;
  width: 16px; height: 16px; margin: 0; padding: 0; border: 0; border-radius: 4px; background: var(--c);
  box-shadow: inset 0 0 0 1px var(--btabs-swatch-line); color: var(--c-text, #fff); cursor: pointer; }
${s}.btabs-sw:hover { box-shadow: inset 0 0 0 1px var(--btabs-swatch-line-hover); }
${s}.btabs-sw:focus-visible { outline: 2px solid var(--color-accent, var(--accent-blue, #4072e5)); outline-offset: 1px; }
${s}.btabs-sw > svg { display: block; }
${s}.btabs-sw-custom { background: var(--fill-quarternary, rgba(0,0,0,.12)); color: var(--fill-primary, #333); box-shadow: none; }
${s}.btabs-sw-custom:hover { background: var(--fill-tertiary, rgba(0,0,0,.25)); box-shadow: none; }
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
.btabs-head .btabs-head-input { box-sizing: content-box; flex: 0 1 auto; min-width: 2ch; max-width: 100%; margin: 0; padding: 0; border: 0; border-radius: 0;
  font: inherit; font-weight: 600; color: inherit; background: transparent; outline: none; box-shadow: none; -moz-appearance: none; appearance: none;
  -moz-window-dragging: no-drag; caret-color: currentColor; -moz-user-select: text; user-select: text; cursor: text; }
.btabs-head .btabs-head-input::placeholder { color: var(--fill-secondary); opacity: 1; }
.btabs-head .btabs-head-input::selection { background: color-mix(in srgb, var(--btabs-accent) 30%, transparent); color: inherit; }
/* The panel is a menu in the style of Zotero's context menus (menu-style.js) */
.btabs-gpanel { position: fixed; z-index: 2147483646; min-width: 200px; max-width: 300px; }
.btabs-gp-colors { padding: 6px 9px 7px; }
${BetterTabs.Swatches.css("")}
.btabs-cp { display: flex; flex-direction: column; gap: 7px; padding: 2px 12px 8px; }
.btabs-cp-sv { position: relative; height: 112px; border-radius: 5px; cursor: crosshair; touch-action: none;
  background-image: linear-gradient(to top, #000, rgba(0,0,0,0)), linear-gradient(to right, #fff, rgba(255,255,255,0)); } /* design-allow: color model of the color picker */
.btabs-cp-hue { position: relative; height: 10px; border-radius: 5px; cursor: pointer; touch-action: none;
  background: linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00); } /* design-allow: color model of the color picker */
.btabs-cp-knob { position: absolute; width: 11px; height: 11px; margin: -5.5px 0 0 -5.5px; border-radius: 50%; box-sizing: border-box;
  border: 2px solid #fff; box-shadow: 0 0 0 1px rgba(0,0,0,.4), 0 1px 3px rgba(0,0,0,.4); pointer-events: none; } /* design-allow: knob visible on every color of the picker */
.btabs-cp-hue .btabs-cp-knob { top: 50%; }
.btabs-cp-row { display: flex; align-items: center; gap: 5px; }
.btabs-cp-preview { display: flex; flex: none; width: 30px; height: 20px; border-radius: 4px; overflow: hidden; box-shadow: inset 0 0 0 1px var(--btabs-swatch-line); }
.btabs-cp-preview > span { flex: 1; }
.btabs-cp-hex { width: 7ch; flex: 1 1 7ch; min-width: 0; height: 22px; box-sizing: border-box; margin: 0; padding: 1px 5px; font: calc(11.5px * var(--btabs-fs, 1)) ui-monospace, Menlo, Consolas, monospace;
  color: var(--fill-primary, #1a1a1a); border-radius: 4px; border: 1px solid var(--fill-quarternary, rgba(0,0,0,.18)); background: var(--material-button, #fff); outline: none; box-shadow: none; }
.btabs-cp-hex:focus { border-color: var(--btabs-accent); }
.btabs-cp-btn { appearance: none; -moz-appearance: none; flex: none; margin: 0; padding: 1px 8px; min-height: 22px; font: inherit; color: inherit; border-radius: 4px;
  border: 1px solid var(--fill-quarternary, rgba(0,0,0,.18)); background: var(--material-button, #fff); }
.btabs-cp-btn:hover { background: color-mix(in srgb, var(--material-button, #fff) 90%, var(--fill-primary, #000)); }
.btabs-cp-done { background: var(--color-accent, var(--accent-blue, #4072e5)); border-color: transparent; color: var(--btabs-on-accent); }
.btabs-cp-done:hover { filter: brightness(.92); }
.btabs-cp-native { position: absolute; width: 1px; height: 1px; opacity: 0; pointer-events: none; }
.btabs-cp-label { color: var(--fill-secondary, #666); font-size: .92em; }
/* Choice of the palette: a dropdown that shows the colors of each palette */
.btabs-cp-pal { appearance: none; -moz-appearance: none; display: flex; align-items: center; gap: 8px; width: 100%; box-sizing: border-box; height: 24px; margin: 0;
  padding: 0 6px 0 8px; font: inherit; color: inherit; text-align: start; border-radius: 4px; border: 1px solid var(--fill-quarternary, rgba(0,0,0,.18));
  background: var(--material-button, #fff); cursor: default; }
.btabs-cp-pal:hover { background: color-mix(in srgb, var(--material-button, #fff) 94%, var(--fill-primary, #000)); }
.btabs-cp-pal:focus-visible { outline: 2px solid var(--color-accent, var(--accent-blue, #4072e5)); outline-offset: -1px; }
.btabs-cp-pal-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.btabs-cp-pal > svg { flex: none; color: var(--fill-secondary, #666); transition: transform .12s ease-out; }
.btabs-cp-pal[aria-expanded="true"] > svg { transform: rotate(180deg); }
.btabs-cp-mini { display: flex; gap: 2px; flex: none; }
.btabs-cp-mini > span { width: 10px; height: 10px; border-radius: 3.5px; background: var(--c); box-shadow: inset 0 0 0 1px var(--btabs-swatch-line); }
.btabs-cp-mini > span.btabs-cp-free { background: var(--fill-quarternary, rgba(0,0,0,.12)); box-shadow: none; }
.btabs-cp-pals { display: flex; flex-direction: column; padding: 3px; border-radius: 6px; border: 1px solid var(--fill-quarternary, rgba(0,0,0,.14));
  background: var(--material-button, #fff); }
.btabs-cp-palrow { appearance: none; -moz-appearance: none; display: flex; align-items: center; gap: 8px; margin: 0; padding: 3px 6px; border: 0; border-radius: 4px;
  font: inherit; color: inherit; text-align: start; background: transparent; cursor: default; }
.btabs-cp-palrow:hover, .btabs-cp-palrow:focus-visible { background: var(--fill-quinary, rgba(0,0,0,.06)); outline: none; }
.btabs-cp-palrow.btabs-current { font-weight: 600; }
.btabs-cp-palrow .btabs-cp-pal-check { flex: none; width: 10px; color: var(--color-accent, var(--accent-blue, #4072e5)); }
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
    input.setAttribute("no-native", "true"); // plain text in the tab, without Zotero's input style
    input.value = group.name;
    // Without a name: a hint in the field, the group stays without a name unless one is typed
    input.placeholder = SB.S("groupNamePlaceholder");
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
      input.style.width = Math.ceil(ctx.measureText(input.value || input.placeholder || " ").width + 2) + "px";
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

    const el = h("div", "btabs-gpanel btabs-menu");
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

    // Close: any action outside (SB.watchOutside: click, tab bar and menu bar, other documents), Esc, window resized
    const onKey = (e) => {
      if (e.key === "Escape" && el.contains(e.target)) {
        e.preventDefault();
        e.stopPropagation();
        this.close(true);
      }
    };
    const onResize = () => this.close(true);
    const stopWatch = SB.watchOutside(bar.win, {
      inside: t => el.contains(t) || t === input || (cur.head && cur.head.contains(t)),
      close: () => this.current === cur && this.close(true),
    });
    // The name field: leaving it for another document (reader, item pane) closes the panel
    input.addEventListener("blur", () => {
      bar.win.setTimeout(() => {
        const active = doc.activeElement;
        if (this.current === cur && active !== input && !el.contains(active) && !el.matches(":hover")) {
          this.close(true);
        }
      }, 0);
    });
    doc.addEventListener("keydown", onKey, true);
    bar.win.addEventListener("resize", onResize);
    cur.cleanup = () => {
      stopWatch();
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
    // Palette “Custom” with free places: gray fields with a “+” add a color to the palette (instead of a custom color)
    const free = pal.custom ? 8 - pal.colors.length : 0;
    for (let i = 0; i < free; i++) {
      row.append(SB.Swatches.custom(h, bar.doc, S("gpAddPaletteColor"), () => {
        if (cur.picker) {
          this.closePicker(cur);
        }
        else {
          this.openPicker(cur, { addToPalette: true });
        }
      }));
    }
    if (!free) {
      row.append(SB.Swatches.custom(h, bar.doc, S("gpCustomColor"), () => {
        if (cur.picker) {
          this.closePicker(cur);
        }
        else {
          this.openPicker(cur);
        }
      }));
    }
    el.append(row);
    if (cur.picker) {
      el.append(cur.picker.el, this.pickerExtras(cur));
    }

    // Actions in the style of Zotero's menus
    const item = (label, fn, { disabled = false, key = "" } = {}) => {
      const b = h("button", "btabs-mi");
      b.setAttribute("role", "menuitem");
      const l = h("span", "btabs-mi-label");
      l.textContent = label;
      b.append(l);
      if (key) {
        const k = h("span", "btabs-mi-accel");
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
    const sep = () => el.append(h("div", "btabs-msep"));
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
    if (SB.setting("savedGroupsEnabled")) {
      item(S(group.savedID && G.getSaved(group.savedID) ? "menuUpdateSaved" : "menuSaveGroup"), () => G.saveGroup(group.id));
    }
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
    const label = h("span", "btabs-cp-label");
    label.textContent = S("gpPalette");
    const cur0 = SB.palette(SB.setting("groupPalette"));
    const mini = (colors, custom = false) => {
      const m = h("span", "btabs-cp-mini");
      for (const c of colors) {
        const d = h("span");
        d.style.setProperty("--c", c);
        m.append(d);
      }
      for (let i = colors.length; custom && i < 8; i++) {
        m.append(h("span", "btabs-cp-free"));
      }
      return m;
    };
    const pick = h("button", "btabs-cp-pal");
    pick.setAttribute("aria-haspopup", "listbox");
    pick.setAttribute("aria-expanded", cur.palettesOpen ? "true" : "false");
    const name = h("span", "btabs-cp-pal-name");
    name.textContent = S(cur0.key);
    pick.append(name, mini(cur0.colors, cur0.custom), SB.Icons.make(bar.doc, "chevron", 8));
    pick.addEventListener("click", () => {
      cur.palettesOpen = !cur.palettesOpen;
      this.fill(cur);
      this.position(cur);
    });
    box.append(label, pick);
    if (cur.palettesOpen) {
      const list = h("div", "btabs-cp-pals");
      list.setAttribute("role", "listbox");
      for (const p of SB.PALETTES) {
        const row = h("button", "btabs-cp-palrow" + (p.key === cur0.key ? " btabs-current" : ""));
        row.setAttribute("role", "option");
        row.setAttribute("aria-selected", p.key === cur0.key ? "true" : "false");
        const check = h("span", "btabs-cp-pal-check");
        if (p.key === cur0.key) {
          check.append(SB.Swatches.check(bar.doc));
        }
        const n = h("span", "btabs-cp-pal-name");
        n.textContent = S(p.key);
        row.append(check, n, mini(p.colors, p.custom));
        row.addEventListener("click", async () => {
          cur.palettesOpen = false;
          await SB.Store.setSetting("groupPalette", p.key);
          this.refresh(true);
        });
        list.append(row);
      }
      box.append(list);
    }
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

  openPicker(cur, { addToPalette = false } = {}) {
    const SB = this.SB;
    const G = SB.Groups;
    const group = G.get(cur.groupID);
    if (!group) {
      return;
    }
    const bar = cur.bar;
    cur.addToPalette = addToPalette;
    // A new color of the custom palette starts from Better Tabs' color for its place
    const n = (SB.setting("customPalette") || []).length;
    cur.picker = new SB.ColorPicker({ h: (tag, cls) => bar.h(tag, cls), S: (k, a) => SB.S(k, a), doc: bar.doc }, {
      color: addToPalette ? SB.PALETTES[0].colors[Math.min(n, 7)] : G.colorOf(group),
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
    if (cur.picker && cur.addToPalette) {
      this.addToPalette(cur);
    }
    else if (cur.picker && cur.picker.changed) {
      this.SB.addRecentColor(cur.picker.color);
    }
    cur.picker = null;
    cur.addToPalette = false;
    cur.colorSnapshot = false;
    this.fill(cur);
    this.position(cur);
  },

  /** The color of the picker joins the palette “Custom” at its first free place; the group takes it. */
  addToPalette(cur) {
    const SB = this.SB;
    const list = (SB.setting("customPalette") || []).slice(0, 8);
    if (list.length >= 8) {
      return;
    }
    list.push(cur.picker.color);
    cur.addToPalette = false;
    SB.Store.setSetting("customPalette", list).then(() => SB.Groups.setColor(cur.groupID, list.length - 1, { undo: false }))
      .catch(e => SB.logError(e));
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
    if (cur.picker && cur.addToPalette) {
      this.addToPalette(cur);
    }
    else if (cur.picker && cur.picker.changed) {
      this.SB.addRecentColor(cur.picker.color);
    }
    cur.el && cur.el.remove();
    const name = cur.input.value;
    cur.bar.editing = null;
    // An empty name (or only spaces) is allowed: the group stays without a name
    if (commit && name.trim() !== (cur.startName || "").trim()) {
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
