/* Better Tabs – styles of the settings page that only Better Tabs has
 *
 * The frame of the page (header, tabs, cards, rows, block “Advanced”, ↺, ⓘ,
 * controls, “More plugins”) and the style of own menus come from the family
 * UI kit (content/family-ui.js, Kit.css() and Kit.menuCSS()); this file holds
 * the parts of Better Tabs: palette list and custom palette, “planned” badge,
 * parts of labels, live preview of the tab bar, sample of the preview on
 * hover, shortcuts and the accent color. Design system “Better for Zotero”.
 * Font sizes follow Zotero's font size (--btabs-fs, set by the settings page).
 *
 * Injected by PaneController.injectStyle() after Kit.css().
 */

/* global BetterTabs */

BetterTabs.PREFS_CSS = `
/* ---- Popovers and the list of palettes ------------------------------------- */
#btabs-root .btabs-popover { position: absolute; z-index: 20; width: 340px; padding: 6px; border-radius: 6px; box-sizing: border-box;
  background: var(--btabs-raise); border: 1px solid var(--btabs-border); box-shadow: var(--btabs-shadow-float); }
#btabs-root .btabs-pop-hint { margin: 6px 6px 2px; }
#btabs-root .btabs-palmenu { display: flex; flex-direction: column; gap: 4px; width: max-content; }
#btabs-root .btabs-pal-row { display: flex; align-items: center; gap: 10px; padding: 5px 6px; border-radius: 5px; cursor: pointer; }
#btabs-root button.btabs-pal-row { -moz-appearance: none; appearance: none; margin: 0; min-width: 0; border: 1px solid transparent; background: transparent;
  font: inherit; color: inherit; text-align: start; }
#btabs-root .btabs-pal-row:hover { background: color-mix(in srgb, var(--btabs-accent) 14%, transparent); }
#btabs-root .btabs-pal-row.btabs-pal-on { background: color-mix(in srgb, var(--btabs-accent) 18%, transparent); }
#btabs-root .btabs-pal-row:focus-visible { outline: 2px solid var(--btabs-accent); outline-offset: -2px; }
#btabs-root .btabs-pal-pick { justify-self: end; border-color: var(--btabs-border); }
#btabs-root .btabs-pal-title { width: 6em; flex: none; }
#btabs-root .btabs-pal-name { font-size: calc(10px * var(--btabs-fs, 1)); text-transform: uppercase; letter-spacing: .05em; color: var(--btabs-muted); margin-bottom: 3px; }
/* Swatches in a palette list: 10 px, radius 3.5, 2 px apart; free places gray without a line */
#btabs-root .btabs-mini { display: flex; gap: 2px; }
#btabs-root .btabs-mini > span { width: 10px; height: 10px; border-radius: 3.5px; box-sizing: border-box; box-shadow: inset 0 0 0 1px var(--btabs-swatch-line); }
#btabs-root .btabs-mini > span.btabs-mini-free { background: var(--fill-quarternary, rgba(127,127,127,.2)); box-shadow: none; }
/* Custom palette: eight places in a row */
#btabs-root .btabs-cpal { gap: 6px; }
#btabs-root .btabs-cpal .btabs-sw { width: 20px; height: 20px; border-radius: 5px; }
/* Delete the custom palette: the close button of the design system (20 px, muted, tinted on hover) */
#btabs-root .btabs-cpal-del { width: 20px; height: 20px; margin: 0 0 0 4px; }
#btabs-root .btabs-cpal-del:hover:not(:disabled) { background: color-mix(in srgb, var(--btabs-muted) 16%, transparent); color: inherit; }
#btabs-root .btabs-cpal-del:disabled { opacity: .4; }

/* Segments with an icon before the name (group icon) */
#btabs-root .btabs-seg-ico { display: inline-flex; align-items: center; gap: 5px; }
#btabs-root .btabs-seg-ico > svg { flex: none; display: block; }
#btabs-root .btabs-sepchar { font-weight: 800; padding: 0 .05em; }
#btabs-root .btabs-sepsegs .btabs-seg[data-value="dot"] { font-weight: 800; }
/* A single row of advanced settings inside a part that the kit does not cover (rows of segments) */
#btabs-root .btabs-adv-row.btabs-adv-inner { margin-inline-start: -8px; padding-inline-start: 8px; box-shadow: inset 2px 0 0 var(--btabs-adv-line); }
#btabs-root .btabs-rangesingle .btabs-range { min-width: 200px; }

/* “Planned”: a function that has settings but no effect yet (roadmap ID in the tooltip) */
#btabs-root .btabs-planned { flex: none; font-size: calc(10.5px * var(--btabs-fs, 1)); font-weight: 600; padding: 0 7px; border-radius: var(--btabs-radius-pill);
  line-height: calc(16px * var(--btabs-fs, 1)); color: var(--btabs-muted); border: 1px solid var(--btabs-line); background: var(--btabs-bg); white-space: nowrap; }
#btabs-root .btabs-roadmap { margin: 0; padding-inline-start: 18px; line-height: 1.5; }
#btabs-root .btabs-roadmap .btabs-planned { margin-inline-start: 6px; }

/* Parts of the label: chips, numbered in the order of the clicks */
#btabs-root .btabs-parts { display: flex; flex-wrap: wrap; gap: 4px; justify-content: flex-end; }
#btabs-root .btabs-part { -moz-appearance: none; appearance: none; margin: 0; padding: 1px 8px; border-radius: var(--btabs-radius-pill); font: inherit;
  font-size: calc(12.5px * var(--btabs-fs, 1)); line-height: calc(16px * var(--btabs-fs, 1));
  border: 1px solid var(--btabs-border); background: transparent; color: inherit; cursor: pointer; }
#btabs-root .btabs-part:hover:not(.btabs-part-on) { background: var(--fill-quinary, rgba(127,127,127,.15)); }
#btabs-root .btabs-part:focus-visible { outline: 2px solid var(--btabs-accent); outline-offset: 1px; }
#btabs-root .btabs-part-on { background: var(--btabs-accent); border-color: var(--btabs-accent); color: var(--btabs-on-accent); }
#btabs-root .btabs-part-n { display: inline-block; min-width: 1em; margin-inline-end: 3px; font-variant-numeric: tabular-nums; opacity: .8; }

/* ---- Live preview of the tab bar (WYSIWYG) --------------------------------- */
/* Head zone (design system 1.7, kit 1.5.3): the preview is its last sticky element, directly below the tabs (above them,
   z-index 7). The 12 px between tabs and preview are covered in the page color (square: the tabs end on it); a copy of
   the card 6 px up covers its top corners. Below the card a band of 8 px in its shape, rounded at the bottom; outside
   its lower corners scrolled content stays visible. While content lies below, a 1 px line follows the band (class
   -stuck from Kit.stickyEdge()); the line of the tabs lies under the cover then. */
#btabs-root .btabs-pv-sticky { position: sticky; top: var(--btabs-nav-h, 0px); z-index: 8; margin-bottom: 12px;
  --btabs-band: var(--btabs-page, var(--btabs-bg)); }
#btabs-root .btabs-pv-sticky::before { content: ""; position: absolute; left: -1px; right: -1px; bottom: 100%; height: 12px;
  background: var(--btabs-band); pointer-events: none; }
#btabs-root .btabs-pv-card { margin-bottom: 0; overflow: visible; box-shadow: 0 -6px 0 0 var(--btabs-band), 0 8px 0 0 var(--btabs-band); }
#btabs-root .btabs-pv-sticky.btabs-stuck > .btabs-pv-card {
  box-shadow: 0 -6px 0 0 var(--btabs-band), 0 8px 0 0 var(--btabs-band), 0 9px 0 0 var(--btabs-line); }
#btabs-root .btabs-pv-card > .btabs-card-head { border-radius: 6px 6px 0 0; }
#btabs-root .btabs-pv-wrap { position: relative; overflow: visible; padding: 0; }
#btabs-root .btabs-pv-card .btabs-card-body > .btabs-hint { margin-top: 8px; }
/* Hover shows which cards change an element, click goes there */
#btabs-root .btabs-pv-target { cursor: pointer; }
#btabs-root .btabs-pv-target:hover { outline: 1.5px dashed color-mix(in srgb, var(--btabs-accent) 70%, transparent); outline-offset: 1px; }
#btabs-root .btabs-pvtip { position: absolute; z-index: 30; max-width: 340px; padding: 6px 9px; border-radius: 6px;
  font-size: calc(12px * var(--btabs-fs, 1)); line-height: 1.4;
  background: var(--btabs-raise); border: 1px solid var(--btabs-border); box-shadow: var(--btabs-shadow-tip); pointer-events: none; }
#btabs-root .btabs-pvtip-title { font-weight: 600; margin-bottom: 1px; }
#btabs-root .btabs-pvtip-hint { color: var(--btabs-muted); font-size: calc(11px * var(--btabs-fs, 1)); margin-top: 2px; }

/* ---- Sample of the preview on hover ------------------------------------------ */
/* The sample page is drawn in the colors of a printed page (white paper, gray lines) in light and dark mode, like the
   real preview of a PDF page */
#btabs-root .btabs-hp-row { display: flex; justify-content: center; padding: 10px 0 4px; overflow: hidden; }
#btabs-root .btabs-hp-sample { flex: none; max-width: 100%; box-sizing: border-box; padding: 6px; border-radius: 8px; background: var(--btabs-raise);
  border: 1px solid var(--btabs-line); box-shadow: var(--btabs-shadow-tip); }
#btabs-root .btabs-hp-page { box-sizing: border-box; padding: 18px 20px 0; border-radius: 3px; background: #fff; overflow: hidden; /* design-allow: white paper of a PDF page */
  display: flex; flex-direction: column; gap: 6px; }
#btabs-root .btabs-hp-whole .btabs-hp-page { aspect-ratio: .707; }
#btabs-root .btabs-hp-custom .btabs-hp-page { height: 100%; }
#btabs-root .btabs-hp-l { flex: none; height: 4px; border-radius: 2px; background: #d9d9d9; } /* design-allow: printed text on white paper */
#btabs-root .btabs-hp-journal { width: 40%; height: 3px; background: #e6e6e6; margin-bottom: 6px; } /* design-allow: printed text on white paper */
#btabs-root .btabs-hp-title { height: 9px; background: #555; width: 92%; } /* design-allow: printed text on white paper */
#btabs-root .btabs-hp-title.btabs-hp-short { width: 60%; }
#btabs-root .btabs-hp-authors { width: 50%; height: 5px; background: #9a9a9a; margin: 4px 0 10px; } /* design-allow: printed text on white paper */
#btabs-root .btabs-hp-text.btabs-hp-short { width: 70%; }

/* ---- Shortcuts: one button per shortcut, × inside on the right ----------------- */
#btabs-root .btabs-keys { display: flex; flex-direction: column; gap: 0; }
#btabs-root .btabs-keys > .btabs-hint { margin-top: 8px; }
#btabs-root .btabs-key-row { display: grid; grid-template-columns: 1fr auto; align-items: center; gap: 2px 10px; padding: 5px 0;
  border-bottom: 1px solid var(--btabs-line); }
#btabs-root .btabs-key-row:last-of-type { border-bottom: 0; }
#btabs-root .btabs-key-ctl { position: relative; display: inline-flex; align-items: center; gap: 4px; }
#btabs-root .btabs-key { -moz-appearance: none; appearance: none; min-width: 150px; margin: 0; padding: 2px 24px 2px 10px; font: inherit;
  font-size: calc(12.5px * var(--btabs-fs, 1)); font-variant-numeric: tabular-nums; text-align: center; border-radius: 5px;
  border: 1px solid var(--btabs-border); background: var(--btabs-bg); color: inherit; cursor: pointer; }
#btabs-root .btabs-key:hover { border-color: var(--btabs-accent); }
#btabs-root .btabs-key:focus-visible { outline: 2px solid var(--btabs-accent); outline-offset: 1px; }
#btabs-root .btabs-key-empty { color: var(--btabs-muted); }
#btabs-root .btabs-key-rec { border-color: var(--btabs-accent); box-shadow: 0 0 0 2px color-mix(in srgb, var(--btabs-accent) 30%, transparent); }
#btabs-root .btabs-key-warn { border-color: var(--btabs-danger); }
#btabs-root .btabs-key-note { grid-column: 1 / -1; color: var(--btabs-danger); font-size: calc(11.5px * var(--btabs-fs, 1)); }
#btabs-root .btabs-key-ctl > .btabs-key-clear { position: absolute; inset-inline-end: 2px; top: 50%; margin-top: -10px; }
#btabs-root .btabs-key-ctl > .btabs-key-clear[hidden] { display: none; }
/* Close or clear inside a control: the close button of the design system (20 px, icon 14 px, muted, tinted on hover) */
#btabs-root .btabs-x { -moz-appearance: none; appearance: none; flex: none; display: inline-flex; align-items: center; justify-content: center;
  width: 20px; height: 20px; margin: 0; padding: 0; border: 0; border-radius: 5px; background: transparent; color: var(--btabs-muted); cursor: default; }
#btabs-root .btabs-x:hover { background: color-mix(in srgb, var(--btabs-muted) 16%, transparent); color: inherit; }
#btabs-root .btabs-x:focus-visible { outline: 2px solid var(--btabs-accent); outline-offset: -1px; }

/* ---- Accent color (card “Colors”) --------------------------------------------- */
#btabs-root .btabs-accent-swatch { width: 16px; height: 16px; justify-self: end; }
#btabs-root .btabs-accent-picker:empty { display: none; }
#btabs-root .btabs-accent-picker .btabs-cp { width: 300px; max-width: 100%; margin-inline-start: auto; padding: 4px 0 2px; }
#btabs-root .btabs-color-native { width: 28px; height: 20px; margin: 0; padding: 0; border: 1px solid var(--btabs-border); border-radius: 4px; background: none; }
#btabs-root .btabs-hex-input { width: 7ch; font-family: ui-monospace, Menlo, Consolas, monospace; }
`;
