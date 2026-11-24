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
 * Nothing changes the size of a tab: bars are absolutely positioned
 * elements, borders and glows are box shadows. Styles that span a whole
 * group (continuous line, continuous border, fill, area) are elements of
 * their own in the strip (see BetterTabs.Marks.spans), computed after the
 * layout.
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
    if (style === "barLeft" || style === "barBottom") {
      el.insertBefore(make("span", "btabs-edge btabs-edge-" + (style === "barLeft" ? "left" : "bottom")), el.firstChild);
    }
    else if (style === "dot" || style === "square") {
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
${both("")} { --gc: color-mix(in srgb, var(--g) var(--mk-op), transparent); }
${both("[class*='btabs-st-']")} { --sh-a: 0 0 #0000; --sh-b: 0 0 #0000; box-shadow: var(--sh-a), var(--sh-b); }
${both(".selected[class*='btabs-st-']")}, ${both(".btabs-pv-sel[class*='btabs-st-']")} { box-shadow: var(--sh-a), var(--sh-b), ${SEL}; }
/* Bars on the left and below: as if the tab had been dipped into the color; the size of the tab stays */
${scope} .btabs-edge { position: absolute; pointer-events: none; z-index: 1; }
${scope} .btabs-edge-left { inset-block: 0; inset-inline-start: 0; width: 10px; border-start-start-radius: 5px; border-end-start-radius: 5px;
  background: linear-gradient(to right, var(--gc) var(--mk-w), transparent var(--mk-w)); }
${scope} .btabs-edge-left:dir(rtl) { background: linear-gradient(to left, var(--gc) var(--mk-w), transparent var(--mk-w)); }
${scope} .btabs-edge-bottom { inset-inline: 0; bottom: 0; height: 10px; border-radius: 0 0 5px 5px;
  background: linear-gradient(to top, var(--gc) var(--mk-w), transparent var(--mk-w)); }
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
${scope} .btabs-span-line { height: 10px; z-index: 3; border-radius: 0 0 5px 5px;
  background: linear-gradient(to top, var(--gc) var(--mk-w), transparent var(--mk-w)); }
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
    if (style === "line") {
      return { left, width: right - left, top: bottom - 10, height: 10 };
    }
    return { left, width: right - left, top, height: bottom - top };
  },
};
