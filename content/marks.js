/* Better Tabs – markings of groups (roadmap D1, D3)
 *
 * One set of CSS rules for the group tab and its member tabs, used by the
 * tab bar and by the live preview in the settings, so that both look the
 * same. Sizes follow the setting “Strength of markings” (50–150 %); the
 * values are computed here and passed as CSS variables.
 */

/* global BetterTabs */

BetterTabs.Marks = {
  /** CSS variables for the strength k (0.5–1.5) and the fill strength. */
  vars(settings) {
    const k = Math.max(0.5, Math.min(1.5, (settings.markerStrength || 75) / 100));
    const px = v => (Math.round(v * 100) / 100) + "px";
    const fill = Math.round(Math.max(6, Math.min(70, (settings.fillStrength || 35) * k)));
    return {
      "--mk-line": px(Math.max(1, 2.4 * k)),
      "--mk-head-border": px(Math.max(1, 2 * k)),
      "--mk-border": px(Math.max(1, 1.6 * k)),
      "--mk-edge": px(Math.max(2, 4 * k)),
      "--mk-dot": px(5.5 + 2.5 * k),
      "--mk-square": px(6 + 3 * k),
      "--mk-fill": fill + "%",
    };
  },

  /** The variables as one style string. */
  style(settings) {
    return Object.entries(this.vars(settings)).map(([k, v]) => k + ":" + v).join(";");
  },

  /**
   * Rules for the markings. scope: selector of the area (e.g. ".btabs-bar"),
   * tab: selector of a tab inside it, head: selector of a group tab.
   * Inset shadows are combined through variables, so that a border, a
   * left edge and the shadow of the selected tab can stand together.
   */
  css(scope, tab, head) {
    const t = scope + " " + tab;
    const h = scope + " " + head;
    const SEL = "0 0 0 .5px rgba(0,0,0,.05), 0 .5px 2.5px rgba(0,0,0,.3)";
    return `
${h} { --sh-edge: 0 0 #0000; --sh-border: 0 0 #0000; box-shadow: var(--sh-edge), var(--sh-border); }
${h}.btabs-sf-border { --sh-border: inset 0 0 0 var(--mk-head-border) var(--g); }
${h}.btabs-sf-fill { background: var(--g); color: var(--g-text); }
${h}.btabs-mk-edge-on { --sh-edge: inset var(--mk-edge) 0 0 var(--g); padding-inline-start: calc(8px + var(--mk-edge) / 2); }
${h}.btabs-sf-fill.btabs-mk-edge-on { --sh-edge: inset var(--mk-edge) 0 0 color-mix(in srgb, var(--g-text) 70%, var(--g)); }
${scope} .btabs-mk { flex: none; display: inline-block; }
${scope} .btabs-mk-dot { width: var(--mk-dot); height: var(--mk-dot); border-radius: 50%; background: var(--g); }
${scope} .btabs-mk-square { width: var(--mk-square); height: var(--mk-square); border-radius: 2.5px; background: var(--g); }
${scope} .btabs-sf-fill .btabs-mk-dot, ${scope} .btabs-sf-fill .btabs-mk-square { background: var(--g-text); }
${t} { --sh-mb: 0 0 #0000; }
${t}.btabs-mb-bar::after, ${t}.btabs-mb-line::after, ${h}.btabs-line-head::after {
  content: ""; position: absolute; bottom: 1px; height: var(--mk-line); border-radius: 1px; background: var(--g); pointer-events: none; }
${t}.btabs-mb-bar::after { left: 6px; right: 6px; }
${t}.btabs-mb-line::after { left: -3px; right: -3px; border-radius: 0; }
${t}.btabs-mb-line.btabs-mb-last::after { right: 6px; border-radius: 0 1px 1px 0; }
${h}.btabs-line-head::after { left: 6px; right: -3px; border-radius: 1px 0 0 1px; }
${t}.btabs-mb-border { --sh-mb: inset 0 0 0 var(--mk-border) var(--g); box-shadow: var(--sh-mb); }
${t}.btabs-mb-edge { --sh-mb: inset var(--mk-edge) 0 0 var(--g); box-shadow: var(--sh-mb); }
${t}.btabs-mb-border.selected, ${t}.btabs-mb-edge.selected,
${t}.btabs-mb-border.btabs-pv-sel, ${t}.btabs-mb-edge.btabs-pv-sel { box-shadow: var(--sh-mb), ${SEL}; }
${t}.btabs-mb-fill { background: color-mix(in srgb, var(--g) var(--mk-fill), var(--material-tabbar, #ececec)); }
${t}.btabs-mb-fill.selected, ${t}.btabs-mb-fill.btabs-pv-sel { background: color-mix(in srgb, var(--g) var(--mk-fill), var(--material-button, #fff)); }
${t} > .btabs-mk-dot { margin-inline-end: 2px; }
`;
  },
};
