/* Better Tabs – Zotero's context menus, rebuilt for the plugin's own menus
 *
 * Values of Zotero 10 on Windows (scss/win/components/_menupopup.scss and
 * Firefox's toolkit/themes/shared/menu.css): popup padding 4 px, items
 * 4 × 9 px with radius 4 px in the menu font, hover in the system's menu
 * hover color, icons 16 px with 8 px to the text, check mark and radio dot in
 * the text color, separators 1 px with 4 px above and below and the inset of
 * the item text on both sides, disabled items in GrayText, shortcuts 11 px
 * in --fill-secondary. Used by the group menu (group-panel.js) and the menus
 * of the list of open tabs (overview.js). Design system “Better for Zotero”,
 * section “Menus and popovers”, standard variant.
 */

/* global BetterTabs */

BetterTabs.MenuStyle = {
  /** Firefox's check mark (icons/check.svg) and Zotero's radio dot (win/menu-radio.svg), both in the text color. */
  CHECK: "M13.72 4.443a.75.75 0 1 1 1.06 1.06l-6.43 6.43a2.75 2.75 0 0 1-3.888 0L1.22 8.693A.751.751 0 0 1 2.28 7.63l3.241 3.241a1.25 1.25 0 0 0 1.768 0z",

  icon(doc, kind) {
    const NS = "http://www.w3.org/2000/svg";
    const svg = doc.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 16 16");
    svg.setAttribute("width", "16");
    svg.setAttribute("height", "16");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("fill", "currentColor");
    if (kind === "radio") {
      const c = doc.createElementNS(NS, "circle");
      c.setAttribute("cx", "8");
      c.setAttribute("cy", "8");
      c.setAttribute("r", "2");
      svg.append(c);
    }
    else {
      const p = doc.createElementNS(NS, "path");
      p.setAttribute("d", this.CHECK);
      svg.append(p);
    }
    return svg;
  },

  /**
   * Classes: .btabs-menu (popup), .btabs-mi (item), .btabs-mi-icon (16 px slot
   * for a check mark, dot or icon), .btabs-mi-label, .btabs-mi-accel (shortcut
   * or number), .btabs-msep (separator), .btabs-mcaption (heading).
   */
  get CSS() {
    return `
.btabs-menu { box-sizing: border-box; padding: 4px; border-radius: 8px; font: menu; color: MenuText; color: var(--fill-primary, MenuText);
  background: #f9f9f9; border: 1px solid rgba(0,0,0,.1); box-shadow: 0 8px 16px rgba(0,0,0,.14), 0 1px 3px rgba(0,0,0,.08);
  -moz-window-dragging: no-drag; }
@media (prefers-color-scheme: dark) {
  .btabs-menu { background: #2c2c2c; border-color: rgba(255,255,255,.1); }
}
.btabs-mi { appearance: none; -moz-appearance: none; display: flex; align-items: center; gap: 8px; width: 100%; box-sizing: border-box;
  min-height: 24px; margin: 0; padding: 4px 9px; border: 0; border-radius: 4px; background: transparent; color: inherit; font: inherit;
  line-height: normal; text-align: start; white-space: nowrap; cursor: default; }
.btabs-mi:hover:not(:disabled), .btabs-mi:focus-visible { background-color: rgba(0,0,0,.06); background-color: -moz-menuhover; color: -moz-menuhovertext; outline: none; }
@media (prefers-color-scheme: dark) {
  .btabs-mi:hover:not(:disabled), .btabs-mi:focus-visible { background-color: rgba(255,255,255,.08); background-color: -moz-menuhover; }
}
.btabs-mi:disabled { color: GrayText; }
.btabs-mi-icon { flex: none; display: flex; align-items: center; justify-content: center; width: 16px; height: 16px; color: inherit; }
.btabs-mi-icon > svg { display: block; }
.btabs-mi-label { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.btabs-mi-accel { flex: none; margin-inline-start: 16px; color: var(--fill-secondary, GrayText); font-size: 11px; font-variant-numeric: tabular-nums; }
.btabs-msep { height: 1px; margin: 4px 9px; background: var(--color-border50, rgba(0,0,0,.1)); }
@media (prefers-color-scheme: dark) {
  .btabs-msep { background: var(--color-border50, rgba(255,255,255,.12)); }
}
.btabs-mcaption { padding: 4px 9px; font-weight: 600; white-space: nowrap; }
`;
  },
};
