/* Better Tabs – markings of groups (roadmap D1, D3, D5)
 *
 * One set of CSS rules for the group tab and its member tabs, used by the
 * tab bar and by the live preview in the settings, so that both look the
 * same.
 *
 * The group tab has one style (optionally another one while collapsed), the
 * member tabs have one style. Every style uses the same two values:
 * “Strength” (1–10) sets the width of bars and borders (0.5 px per step, so
 * “Bar on the left”, “Bar below”, “Border” and “Continuous border” are always
 * equally thick), the size of dots and squares and the size of the glow;
 * “Opacity” (10–100 %) sets how strongly the group color shows.
 *
 * Nothing changes the size of a tab: bars, borders and glows are box
 * shadows. The bars (left, below, continuous line) lie outside the tab, as a
 * shadow of the tab's own shape moved by their width: they follow its
 * rounded corners and taper off around them. A bar on the left of the group
 * tab and a continuous line below the group join into one L-shaped line.
 * Styles that span a whole group (continuous line, continuous border, fill,
 * area) are elements of their own in the strip, computed after the layout.
 *
 * An optional gray frame around every tab (tabFrame, in the color of
 * Zotero's hover of a tab) gives way to the styles that use the edge of the
 * tab themselves (borders, glow, fills, joined, selected in the group color).
 */

/* global BetterTabs */

BetterTabs.Marks = {
  HEAD_STYLES: ["none", "dot", "square", "barLeft", "barBottom", "border", "borderOuter", "lightFill", "fill", "glow", "icon", "tintText"],
  // Styles of member tabs drawn as one element across the whole group
  SPAN_STYLES: ["line", "borderGroup", "fill", "area"],
  // Shadow of Zotero's selected tab
  SEL: "0 0 0 .5px rgba(0,0,0,.05), 0 .5px 2.5px rgba(0,0,0,.3)",

  /** Values for strength (1–10) and opacity (10–100). */
  values(settings) {
    const size = Math.max(1, Math.min(10, Math.round(Number(settings.markSize) || 3)));
    const op = Math.max(10, Math.min(100, Math.round(Number(settings.markOpacity) || 100)));
    return { size, op, strongFill: op >= 55 };
  },

  /** CSS variables for strength and opacity. */
  vars(settings) {
    const { size, op } = this.values(settings);
    const px = v => (Math.round(v * 100) / 100) + "px";
    return {
      "--mk-w": px(size * 0.5),
      // Bars outside the tab: at most as wide as the room around the tabs (4 px)
      "--mk-wo": px(Math.min(size * 0.5, 3.5)),
      "--mk-dot": px(3 + size * 0.6),
      "--mk-square": px(3.5 + size * 0.65),
      "--mk-glow": px(1 + size * 0.7),
      "--mk-op": op + "%",
      "--mk-light": Math.round(op * 0.28) + "%",
      "--mk-area": Math.round(op * 0.3) + "%",
      "--mk-tint": Math.round(40 + op * 0.45) + "%",
    };
  },

  /** The variables as one style string. */
  style(settings) {
    return Object.entries(this.vars(settings)).map(([k, v]) => k + ":" + v).join(";");
  },

  /** Style of a group tab in its state. */
  headStyle(get, collapsed) {
    return collapsed && get("headCollapsedDiffers") ? get("headStyleCollapsed") : get("headStyle");
  },

  /**
   * Classes and child elements (bars, dot, square) of a tab or group tab.
   * make(tag, cls) creates an element, so that tab bar and preview build
   * the same DOM.
   */
  decorate(el, style, make, { head = false, strongFill = false } = {}) {
    for (const c of [...el.classList]) {
      if (c.startsWith("btabs-st-") || c === "btabs-on-fill") {
        el.classList.remove(c);
      }
    }
    for (const old of el.querySelectorAll(":scope > .btabs-edge, :scope > .btabs-mk, :scope > .btabs-head-icon")) {
      old.remove();
    }
    if (!style || style === "none") {
      return;
    }
    el.classList.add("btabs-st-" + style);
    if (style === "fill" && strongFill && head) {
      el.classList.add("btabs-on-fill");
    }
    if (style === "dot" || style === "square") {
      el.insertBefore(make("span", "btabs-mk btabs-mk-" + style), el.firstChild);
    }
  },

  /**
   * Rules for the markings. scope: selector of the area (e.g. ".btabs-bar"),
   * tab: selector of a tab inside it, head: selector of a group tab.
   * Shadows are combined through variables, so that a border, a glow and the
   * shadow of the selected tab can stand together.
   */
  css(scope, tab, head) {
    const t = scope + " " + tab;
    const h = scope + " " + head;
    const both = (suffix) => `${t}${suffix}, ${h}${suffix}`;
    const SEL = this.SEL;
    return `
${both("")} { --gc: color-mix(in srgb, var(--g) var(--mk-op), transparent); --sh-f: 0 0 #0000; --sh-a: 0 0 #0000; --sh-b: 0 0 #0000; }
${both("[class*='btabs-st-']")}, ${scope}.btabs-frame ${tab}, ${scope}.btabs-frame ${head} { box-shadow: var(--sh-f), var(--sh-a), var(--sh-b); }
${both(".selected[class*='btabs-st-']")}, ${both(".btabs-pv-sel[class*='btabs-st-']")},
${scope}.btabs-frame ${tab}.selected, ${scope}.btabs-frame ${tab}.btabs-pv-sel { box-shadow: var(--sh-f), var(--sh-a), var(--sh-b), ${SEL}; }
/* Gray frame of every tab, in the color of Zotero's hover; styles that use the edge of the tab replace it */
${scope}.btabs-frame ${tab}, ${scope}.btabs-frame ${head} { --sh-f: inset 0 0 0 var(--btabs-fw, 1px) var(--btabs-fc, rgba(0,0,0,.05)); }
${both(".btabs-st-border")}, ${both(".btabs-st-borderOuter")}, ${both(".btabs-st-glow")}, ${both(".btabs-st-lightFill")}, ${both(".btabs-st-fill")},
${t}.btabs-st-joined, ${t}.btabs-st-selected.selected, ${t}.btabs-st-selected.btabs-pv-sel, ${t}.btabs-mb-fill,
${scope}[data-ms="borderGroup"] ${tab}.btabs-mb, ${scope}[data-ms="fill"] ${tab}.btabs-mb,
${scope}[data-ms="borderGroup"] ${head}:not(.btabs-collapsed), ${scope}[data-ms="fill"] ${head}:not(.btabs-collapsed) { --sh-f: 0 0 #0000; }
/* Bars on the left and below: outside the tab, the shadow of its own shape moved by the width of the bar,
   so that the bar follows the rounded corners; the size of the tab stays */
${both(".btabs-st-barLeft")} { --sh-b: calc(-1 * var(--mk-wo)) 0 0 0 var(--gc); }
${both(".btabs-st-barLeft:dir(rtl)")} { --sh-b: var(--mk-wo) 0 0 0 var(--gc); }
${both(".btabs-st-barBottom")} { --sh-b: 0 var(--mk-wo) 0 0 var(--gc); }
/* The group tab's own bar gives way to the continuous line of its group (they are one line then) */
${h}.btabs-mk-merged { --sh-b: 0 0 #0000; }
/* Border outside: above the neighbors, so that no tab covers it */
${both(".btabs-st-borderOuter")} { z-index: 2; }
${both(".btabs-st-borderOuter.selected")}, ${both(".btabs-st-borderOuter.btabs-pv-sel")} { z-index: 3; }
/* Dot and square: always round and square, whatever the space */
${scope} .btabs-mk { flex: 0 0 auto; display: inline-block; box-sizing: border-box; align-self: center; background: var(--gc); }
${scope} .btabs-mk-dot { width: var(--mk-dot); min-width: var(--mk-dot); max-width: var(--mk-dot); height: var(--mk-dot); min-height: var(--mk-dot); border-radius: 50%; }
${scope} .btabs-mk-square { width: var(--mk-square); min-width: var(--mk-square); max-width: var(--mk-square); height: var(--mk-square); min-height: var(--mk-square); border-radius: 22%; }
${t} > .btabs-mk { margin-inline: 1px 3px; }
/* Border and glow */
${both(".btabs-st-border")} { --sh-a: inset 0 0 0 var(--mk-w) var(--gc); }
/* Border outside: thinner than the one inside (60 %), so that it does not crowd the neighbors */
${both(".btabs-st-borderOuter")} { --sh-a: 0 0 0 max(.5px, calc(var(--mk-w) * .6)) var(--gc); }
${both(".btabs-st-glow")} { --sh-a: 0 0 var(--mk-glow) calc(var(--mk-w) * .6) var(--gc); }
/* Light fill and fill */
${both(".btabs-st-lightFill")} { background-color: color-mix(in srgb, var(--g) var(--mk-light), var(--material-tabbar, #f2f2f2)); }
${both(".btabs-st-lightFill.selected")}, ${both(".btabs-st-lightFill.btabs-pv-sel")} { background-color: color-mix(in srgb, var(--g) var(--mk-light), var(--material-button, #fff)); }
${h}.btabs-st-fill { background-color: color-mix(in srgb, var(--g) var(--mk-op), var(--material-tabbar, #f2f2f2)); }
${h}.btabs-st-fill:hover { background-color: color-mix(in srgb, var(--g) calc(var(--mk-op) * .88), var(--material-tabbar, #f2f2f2)); }
${scope} .btabs-on-fill { color: var(--g-text); }
${scope} .btabs-on-fill .btabs-count { color: inherit; opacity: .85; }
${scope} .btabs-on-fill .btabs-mk { background: var(--g-text); }
/* Text and icon in the group color */
${both(".btabs-st-tintText")} { color: color-mix(in srgb, var(--g) var(--mk-tint), var(--fill-primary, #222)); }
${scope} .btabs-tint-icon, ${scope} .btabs-head-icon { flex: none; width: 16px; height: 16px; color: var(--gc); }
/* Group icon before the name: gray like the icon of a document, in the group color with the style “icon” */
${scope} .btabs-head-icon { margin-inline-end: -1px; color: var(--fill-secondary, #666); }
${scope} .btabs-head-icon.btabs-tinted { color: var(--gc); }
${scope} .btabs-on-fill .btabs-head-icon { color: var(--g-text); }
/* Selected tab in the group color, the others unchanged */
${t}.btabs-st-selected.selected, ${t}.btabs-st-selected.btabs-pv-sel { --sh-a: inset 0 0 0 var(--mk-w) var(--gc);
  box-shadow: var(--sh-a), 0 .5px 3px color-mix(in srgb, var(--g) 45%, transparent); }
/* Joined: the group tab and its tabs form one block with a light fill */
${t}.btabs-st-joined { background-color: color-mix(in srgb, var(--g) var(--mk-light), var(--material-tabbar, #f2f2f2)); border-radius: 0;
  --sh-a: inset .5px 0 0 color-mix(in srgb, var(--g) 35%, transparent); }
/* The selected tab of a joined group or of a group filled across: a light tint of the group color instead of white */
${t}.btabs-st-joined.selected, ${t}.btabs-st-joined.btabs-pv-sel {
  background-color: color-mix(in srgb, var(--g) calc(var(--mk-light) * .6), var(--material-button, #fff)); }
${t}.btabs-mb-fill.selected, ${t}.btabs-mb-fill.btabs-pv-sel {
  background-color: color-mix(in srgb, var(--g) calc(var(--mk-op) * .22), var(--material-button, #fff)); }
${t}.btabs-st-joined.btabs-mb-last { border-start-end-radius: 5px; border-end-end-radius: 5px; }
${h}.btabs-joined-head { border-start-end-radius: 0; border-end-end-radius: 0; }
/* Styles across the whole group: elements of their own in the strip */
${scope} .btabs-span { position: absolute; pointer-events: none; box-sizing: border-box; --gc: color-mix(in srgb, var(--g) var(--mk-op), transparent); }
/* Continuous line: outside below the group, the shadow of the group's outline moved down; with a bar on the left of
   the group tab moved down and to the left too, so that bar and line are one L-shaped line around the group */
${scope} .btabs-span-line { z-index: 3; border-radius: 5px; box-shadow: 0 var(--mk-wo) 0 0 var(--gc); }
${scope} .btabs-span-line.btabs-span-lineL { box-shadow: calc(-1 * var(--mk-wo)) var(--mk-wo) 0 0 var(--gc); }
${scope} .btabs-span-line.btabs-span-lineL:dir(rtl) { box-shadow: var(--mk-wo) var(--mk-wo) 0 0 var(--gc); }
${scope} .btabs-span-borderGroup { z-index: 3; border-radius: 5px; box-shadow: inset 0 0 0 var(--mk-w) var(--gc); }
${scope} .btabs-span-fill { border-radius: 5px; background: var(--gc); }
${scope} .btabs-span-area { border-radius: 7px; background: color-mix(in srgb, var(--g) var(--mk-area), transparent); }
`;
  },

  /**
   * Geometry of the elements across a group: from the outer edge of the group
   * tab to the outer edge of the last visible member. rects are DOMRects of
   * the group tab and its members, relative to the strip's content.
   */
  spanBox(style, headRect, memberRects) {
    const left = Math.min(headRect.left, ...memberRects.map(r => r.left));
    const right = Math.max(headRect.right, ...memberRects.map(r => r.right));
    const top = headRect.top;
    const bottom = headRect.bottom;
    if (style === "area") {
      return { left: left - 3, width: right - left + 6, top: top - 2, height: bottom - top + 4 };
    }
    return { left, width: right - left, top, height: bottom - top };
  },

  /**
   * Put an element across a group in place, for the tab bar and the preview
   * alike. headStyle: the style of the group tab (expanded). A bar of the
   * group tab on the left or below joins the continuous line: the group
   * tab's own bar is hidden, a left bar becomes part of the line (L shape).
   */
  placeSpan(span, style, box, head, headStyle) {
    const joins = style === "line" && (headStyle === "barLeft" || headStyle === "barBottom");
    span.className = "btabs-area btabs-span btabs-span-" + style + (style === "line" && headStyle === "barLeft" ? " btabs-span-lineL" : "");
    span.style.setProperty("--g", head.style.getPropertyValue("--g"));
    span.style.left = box.left + "px";
    span.style.width = box.width + "px";
    span.style.top = box.top + "px";
    span.style.height = box.height + "px";
    head.classList.toggle("btabs-mk-merged", joins);
  },

  /** State of a tab bar (or of the preview's) that the rules above read. get(key): a setting. */
  applyBar(bar, get, win) {
    bar.dataset.ms = get("groupsEnabled") ? get("memberStyle") : "none";
    const frame = !!get("tabFrame");
    bar.classList.toggle("btabs-frame", frame);
    if (frame) {
      bar.style.setProperty("--btabs-fw", get("tabFrameWidth") + "px");
      bar.style.setProperty("--btabs-fc", this.frameColor(win, get("tabFrameStrength")));
    }
  },

  /**
   * Color of the gray frame: Zotero's hover color of a tab (--fill-quinary),
   * its alpha scaled by strength (100 % = the hover color itself).
   */
  frameColor(win, strength) {
    let base = "";
    try {
      base = win.getComputedStyle(win.document.documentElement).getPropertyValue("--fill-quinary").trim();
    }
    catch (e) {
      // no window: the default below
    }
    const rgba = this.parseColor(base) || { r: 0, g: 0, b: 0, a: 0.05 };
    const a = Math.max(0.01, Math.min(1, rgba.a * (Number(strength) || 100) / 100));
    return `rgba(${rgba.r}, ${rgba.g}, ${rgba.b}, ${Math.round(a * 1000) / 1000})`;
  },

  /** #rgb, #rgba, #rrggbb, #rrggbbaa, rgb() or rgba() as { r, g, b, a }, or null. */
  parseColor(text) {
    const t = String(text || "").trim();
    let m = t.match(/^#([0-9a-f]{3,8})$/i);
    if (m) {
      let hex = m[1];
      if (hex.length === 3 || hex.length === 4) {
        hex = [...hex].map(c => c + c).join("");
      }
      if (hex.length !== 6 && hex.length !== 8) {
        return null;
      }
      const n = i => parseInt(hex.slice(i, i + 2), 16);
      return { r: n(0), g: n(2), b: n(4), a: hex.length === 8 ? n(6) / 255 : 1 };
    }
    m = t.match(/^rgba?\(([^)]+)\)$/i);
    if (m) {
      const parts = m[1].split(/[\s,/]+/).filter(Boolean);
      if (parts.length < 3) {
        return null;
      }
      const num = v => (v.endsWith("%") ? parseFloat(v) / 100 : parseFloat(v));
      return { r: Math.round(parseFloat(parts[0])), g: Math.round(parseFloat(parts[1])), b: Math.round(parseFloat(parts[2])), a: parts[3] !== undefined ? num(parts[3]) : 1 };
    }
    return null;
  },
};
