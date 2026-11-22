/* Better Tabs – panel of a group tab (roadmap G2, G5)
 *
 * Right-click on a group tab, or a new group: the group tab becomes a text
 * field for its name, and below it opens a panel in the style of Zotero's
 * menus, like the group editor of Google Chrome: a row with the nine
 * colors of the chosen palette, the recently used colors and “Custom
 * Color…” (color field, hue, hex field, system color dialog), then the
 * actions of the group.
 *
 * The color picker is adapted from Better Annotations
 * (CorsiQa/zotero-better-annotations, content/color-picker.js, commit
 * 775e8db): same color field, hue slider, hex field and system dialog,
 * here inline in the panel and without the palette list.
 */

/* global Zotero, BetterTabs */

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
    row.append(preview, this.hexIn, sys, this.native);
    const row2 = h("div", "btabs-cp-row btabs-cp-end");
    row2.append(done);
    this.el = h("div", "btabs-cp");
    this.el.append(this.sv, this.hue, row, row2);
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
// Panel of a group tab
// -------------------------------------------------------------------------
BetterTabs.GroupPanel = {
  current: null, // { bar, groupID, el, input, startName, picker, colorSnapshot }

  get SB() {
    return BetterTabs;
  },

  CSS: `
.btabs-head .btabs-head-input { box-sizing: content-box; flex: none; min-width: 3ch; max-width: 22em; margin: 0; padding: 0 2px; border: 0; border-radius: 3px;
  font: inherit; font-weight: 600; color: inherit; background: color-mix(in srgb, Canvas 80%, transparent); outline: 1.5px solid var(--accent-blue, #4072e5);
  outline-offset: 0; -moz-window-dragging: no-drag; }
.btabs-head.btabs-sf-fill .btabs-head-input { color: CanvasText; }
.btabs-gpanel { position: fixed; z-index: 2147483646; box-sizing: border-box; min-width: 232px; max-width: 320px; padding: 4px 0;
  border-radius: 8px; font: menu; color: var(--fill-primary, MenuText);
  background-color: Canvas; background-image: linear-gradient(var(--material-menu, Canvas), var(--material-menu, Canvas));
  border: var(--material-border-quarternary, 1px solid rgba(127,127,127,.35)); box-shadow: 0 6px 18px rgba(0,0,0,.22);
  -moz-window-dragging: no-drag; }
.btabs-gp-colors { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; padding: 8px 12px 9px; }
.btabs-gp-color { appearance: none; -moz-appearance: none; box-sizing: border-box; width: 18px; height: 18px; margin: 0; padding: 0; border: 0;
  border-radius: 50%; background: var(--c); box-shadow: inset 0 0 0 1px rgba(0,0,0,.15); cursor: pointer; flex: none; }
.btabs-gp-color:hover { transform: scale(1.12); }
.btabs-gp-color.btabs-current { box-shadow: 0 0 0 2px Canvas, 0 0 0 3.5px var(--c); }
.btabs-gp-color:focus-visible { outline: 2px solid var(--accent-blue, #4072e5); outline-offset: 2px; }
.btabs-gp-custom { background: conic-gradient(#f66, #fd4, #5b3, #2ae, #a8e, #e6e, #f66); display: flex; align-items: center; justify-content: center; }
.btabs-gp-custom::after { content: "+"; display: block; width: 12px; height: 12px; border-radius: 50%; background: Canvas; color: CanvasText;
  font: 700 11px/12px system-ui, sans-serif; text-align: center; }
.btabs-gp-div { flex: none; width: 1px; height: 16px; background: var(--fill-quarternary, rgba(0,0,0,.2)); }
.btabs-gp-sep { height: 1px; margin: 4px 0; background: var(--fill-quinary, rgba(0,0,0,.1)); }
.btabs-gp-item { appearance: none; -moz-appearance: none; display: flex; align-items: center; gap: 8px; width: 100%; box-sizing: border-box;
  min-height: 24px; margin: 0; padding: 3px 14px; border: 0; border-radius: 0; background: transparent; color: inherit; font: inherit;
  text-align: start; white-space: nowrap; cursor: default; }
.btabs-gp-item:hover, .btabs-gp-item:focus-visible { background: var(--fill-quinary, rgba(0,0,0,.07)); outline: none; }
.btabs-gp-item:disabled { opacity: .45; }
.btabs-gp-label { flex: 1; overflow: hidden; text-overflow: ellipsis; }
.btabs-gp-key { color: var(--fill-secondary, GrayText); font-size: .92em; }
.btabs-cp { display: flex; flex-direction: column; gap: 8px; padding: 2px 12px 8px; }
.btabs-cp-sv { position: relative; height: 120px; border-radius: 6px; cursor: crosshair; touch-action: none;
  background-image: linear-gradient(to top, #000, rgba(0,0,0,0)), linear-gradient(to right, #fff, rgba(255,255,255,0)); }
.btabs-cp-hue { position: relative; height: 12px; border-radius: 6px; cursor: pointer; touch-action: none;
  background: linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00); }
.btabs-cp-knob { position: absolute; width: 12px; height: 12px; margin: -6px 0 0 -6px; border-radius: 50%; box-sizing: border-box;
  border: 2px solid #fff; box-shadow: 0 0 0 1px rgba(0,0,0,.4), 0 1px 3px rgba(0,0,0,.4); pointer-events: none; }
.btabs-cp-hue .btabs-cp-knob { top: 50%; }
.btabs-cp-row { display: flex; align-items: center; gap: 6px; }
.btabs-cp-end { justify-content: flex-end; }
.btabs-cp-preview { display: flex; flex: none; width: 38px; height: 22px; border-radius: 5px; overflow: hidden; border: 1px solid rgba(0,0,0,.18); }
.btabs-cp-preview > span { flex: 1; }
.btabs-cp-hex { flex: 1; min-width: 0; margin: 0; padding: 2px 6px; font: 12px ui-monospace, Menlo, Consolas, monospace; color: inherit;
  border-radius: 5px; border: 1px solid var(--fill-quarternary, rgba(0,0,0,.25)); background: Field; }
.btabs-cp-btn { appearance: none; -moz-appearance: none; margin: 0; padding: 2px 9px; font: inherit; color: inherit; border-radius: 5px;
  border: 1px solid var(--fill-quarternary, rgba(0,0,0,.25)); background: var(--material-button, ButtonFace); }
.btabs-cp-btn:hover { background: var(--fill-quinary, rgba(0,0,0,.07)); }
.btabs-cp-done { background: var(--accent-blue, #4072e5); border-color: transparent; color: #fff; }
.btabs-cp-done:hover { background: color-mix(in srgb, var(--accent-blue, #4072e5) 88%, #000); }
.btabs-cp-native { position: absolute; width: 1px; height: 1px; opacity: 0; pointer-events: none; }
`,

  /** Open the panel below the group tab; the name field gets the focus. */
  open(bar, groupID, { selectName = true } = {}) {
    const SB = this.SB;
    const G = SB.Groups;
    const group = G.get(groupID);
    if (!group) {
      return;
    }
    this.close(true);
    bar.hideTip();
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
      input.style.width = Math.ceil(ctx.measureText(input.value || " ").width + 6) + "px";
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

    // Color row: palette, recent colors, custom color
    const colors = h("div", "btabs-gp-colors");
    const swatch = (c, label, onPick, current) => {
      const b = h("button", "btabs-gp-color" + (current ? " btabs-current" : ""));
      b.style.setProperty("--c", c);
      b.title = label;
      b.setAttribute("aria-label", label);
      b.addEventListener("click", onPick);
      return b;
    };
    const pal = SB.palette(SB.setting("groupPalette"));
    pal.colors.forEach((c, i) => {
      colors.append(swatch(c, S("colorN", { n: i + 1 }), () => {
        G.setColor(group.id, i);
        this.refresh();
      }, group.color === i));
    });
    const recent = (SB.setting("recentColors") || []).filter(c => !pal.colors.includes(c)).slice(0, 5);
    if (recent.length) {
      colors.append(h("span", "btabs-gp-div"));
      for (const c of recent) {
        colors.append(swatch(c, c, () => {
          G.setColor(group.id, c);
          SB.addRecentColor(c);
          this.refresh();
        }, group.color === c));
      }
    }
    colors.append(h("span", "btabs-gp-div"));
    const custom = swatch(typeof group.color === "string" ? group.color : G.colorOf(group), S("gpCustomColor"), () => {
      if (cur.picker) {
        this.closePicker(cur);
      }
      else {
        this.openPicker(cur);
      }
    }, false);
    custom.classList.add("btabs-gp-custom");
    colors.append(custom);
    el.append(colors);
    if (cur.picker) {
      el.append(cur.picker.el);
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
    sep();
    const keyOf = action => SB.Shortcuts ? SB.Shortcuts.format(SB.Shortcuts.get(action)) : "";
    item(S(group.collapsed ? "menuExpand" : "menuCollapse"), () => bar.toggleGroup(group.id), { key: keyOf("toggleGroup") });
    item(S("menuUngroup"), () => G.ungroup(group.id));
    item(S("menuCloseGroup"), () => bar.closeGroup(group.id));
    sep();
    item(S("menuSaveAsCollection"), () => bar.saveGroupAsCollection(group.id));
    if (G.canUndo()) {
      sep();
      item(G.undoLabel(), () => G.undo(bar.win), { key: keyOf("undo") });
    }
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

  /** Draw again after a change (e.g. the chosen color). */
  refresh() {
    const cur = this.current;
    if (cur) {
      this.fill(cur);
    }
  },

  position(cur) {
    const bar = cur.bar;
    const head = bar.heads.get(cur.groupID);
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
