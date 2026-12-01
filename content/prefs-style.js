/* Better Tabs – styles of the settings page
 *
 * Adapted from Better Annotations (content/prefs-style.js, commit 775e8db):
 * prefix bac → btabs, parts of Better Annotations removed (color list,
 * profiles, templates, rules, save bar, color picker), header gradient from
 * content/design-tokens.js. Added: “planned” badge, segmented choices,
 * parts of labels and the live preview of the tab bar.
 *
 * Injected by PaneController.injectStyle(). Colors use Zotero's theme
 * variables, so light and dark mode follow Zotero.
 */

/* global BetterTabs */

BetterTabs.PREFS_CSS = `
#btabs-root { position: relative; max-width: 760px;
  --btabs-border: var(--fill-quinary, rgba(127,127,127,.28));
  /* Lines of cards and rows: visible in light and dark mode */
  --btabs-line: color-mix(in srgb, var(--fill-primary, #000) 15%, transparent);
  /* Head of a card: a lighter gray than the window, darker than the body */
  --btabs-head: color-mix(in srgb, var(--fill-primary, #000) 2.5%, var(--material-background, #fff));
  --btabs-pad: 14px;
  --btabs-muted: var(--fill-secondary, #777);
  --btabs-bg: var(--material-background, #fff);
  --btabs-raise: var(--material-sidepane, #f6f6f6);
  --btabs-accent: var(--accent-blue, #2e7bd1);
  --btabs-danger: var(--accent-red, #db2c3a); }
#btabs-root .btabs-section { margin-bottom: 14px; }
#btabs-root .btabs-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 4px 0 8px; }
#btabs-root .btabs-actions-end { justify-content: flex-end; }
#btabs-root .btabs-popover { position: absolute; z-index: 20; width: 340px; padding: 6px; border-radius: 6px; box-sizing: border-box;
  background: var(--btabs-raise); border: 1px solid var(--btabs-border); box-shadow: 0 10px 30px rgba(0,0,0,.25); }
#btabs-root .btabs-pal-row { display: flex; align-items: center; gap: 10px; padding: 5px 6px; border-radius: 5px; cursor: pointer; }
#btabs-root .btabs-pal-row:hover { background: color-mix(in srgb, var(--btabs-accent) 14%, transparent); }
#btabs-root .btabs-pal-title { width: 6em; flex: none; }
#btabs-root .btabs-mini { display: flex; gap: 2px; }
#btabs-root .btabs-mini > span { width: 14px; height: 14px; border-radius: 3.5px; box-sizing: border-box; box-shadow: inset 0 0 0 1px rgba(0,0,0,.15); }
#btabs-root .btabs-mini > span.btabs-mini-free { background: var(--fill-quarternary, rgba(0,0,0,.12)); box-shadow: none; }
/* Segments with an icon before the name (group icon) */
#btabs-root .btabs-seg-ico { display: inline-flex; align-items: center; gap: 5px; }
#btabs-root .btabs-seg-ico > svg { flex: none; display: block; }
/* Custom palette: eight places in a row */
#btabs-root .btabs-cpal { gap: 6px; }
#btabs-root .btabs-cpal .btabs-sw { width: 20px; height: 20px; border-radius: 5px; }
/* Delete the custom palette: like the close button of the design system (20 px, muted, tinted on hover) */
#btabs-root .btabs-cpal-del { appearance: none; -moz-appearance: none; display: flex; align-items: center; justify-content: center;
  width: 20px; height: 20px; margin: 0 0 0 4px; padding: 0; border: 0; border-radius: 5px; background: transparent; color: var(--fill-secondary, #666); }
#btabs-root .btabs-cpal-del:hover:not(:disabled) { background: color-mix(in srgb, var(--fill-secondary, #666) 16%, transparent); color: var(--fill-primary, #000); }
#btabs-root .btabs-cpal-del:focus-visible { outline: 2px solid var(--color-accent, var(--accent-blue, #4072e5)); outline-offset: -1px; }
#btabs-root .btabs-cpal-del:disabled { opacity: .4; }
#btabs-root .btabs-pop-hint { margin: 6px 6px 2px; }
#btabs-root .btabs-segs { display: inline-flex; border: 1px solid var(--btabs-border); border-radius: 6px; overflow: hidden; }
#btabs-root .btabs-seg { -moz-appearance: none; appearance: none; border: none; margin: 0; min-width: 0; padding: 2px 8px; font: inherit; font-size: 12.5px; line-height: 16px;
  background: transparent; color: inherit; cursor: pointer; }
#btabs-root .btabs-seg-on { background: var(--btabs-accent); color: #fff; }
#btabs-root .btabs-notice { margin: 4px 0 8px; padding: 7px 10px; border-radius: 6px; line-height: 1.4;
  background: color-mix(in srgb, var(--btabs-accent) 10%, transparent);
  border: 1px solid color-mix(in srgb, var(--btabs-accent) 30%, transparent); }
/* Warning below the tabs: like the notices, in red; closed with × at the top right */
#btabs-root .btabs-warning { position: relative; margin: 0 0 12px; padding: 8px 36px 8px 12px; border-radius: 6px; line-height: 1.4;
  background: color-mix(in srgb, var(--btabs-danger) 10%, transparent);
  border: 1px solid color-mix(in srgb, var(--btabs-danger) 35%, transparent); }
#btabs-root .btabs-warning-actions { margin: 6px 0 0; }
#btabs-root .btabs-warning-close { -moz-appearance: none; appearance: none; position: absolute; top: 5px; right: 5px; display: inline-flex;
  align-items: center; justify-content: center; width: 24px; height: 24px; margin: 0; padding: 0; border: 0; border-radius: 5px;
  background: transparent; color: var(--btabs-muted); cursor: default; }
#btabs-root .btabs-warning-close:hover { background: color-mix(in srgb, var(--btabs-danger) 14%, transparent); }
#btabs-root .btabs-warning-close:focus-visible { outline: 2px solid var(--color-accent, var(--btabs-accent)); outline-offset: -1px; }
#btabs-root .btabs-hint { color: var(--btabs-muted); font-size: 12px; margin: 0 0 6px; line-height: 1.45; }
#btabs-root .btabs-path { user-select: text; font-size: 11px; word-break: break-all; }
#btabs-root .btabs-pal-name { font-size: 10px; text-transform: uppercase; letter-spacing: .05em; color: var(--btabs-muted); margin-bottom: 3px; }
#btabs-root { max-width: 820px; }
#btabs-root .btabs-header { display: flex; align-items: center; gap: 14px; padding: 14px 16px; margin-bottom: 12px; border-radius: 6px;
  border: 1px solid var(--btabs-line);
  background: ${BetterTabs.Design.headerGradient("var(--btabs-bg)")}; }
#btabs-root .btabs-logo { width: 46px; height: 46px; flex: none; }
#btabs-root .btabs-head-main { flex: 1; min-width: 0; }
#btabs-root .btabs-head-title { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
#btabs-root .btabs-name { font-size: 16px; font-weight: 700; }
#btabs-root .btabs-version { font-size: 12px; padding: 1px 7px; border-radius: 10px; background: var(--btabs-raise); border: 1px solid var(--btabs-border);
  font-variant-numeric: tabular-nums; }
#btabs-root .btabs-upbadge { font-size: 11px; padding: 1px 8px; border-radius: 10px; font-weight: 600; }
#btabs-root .btabs-upbadge[hidden] { display: none; }
#btabs-root .btabs-upbadge-ok { background: color-mix(in srgb, #2f9e44 18%, transparent); color: #237032; }
#btabs-root .btabs-upbadge-warn { background: color-mix(in srgb, #f08c00 20%, transparent); color: #a35f00; }
#btabs-root .btabs-upbadge-err { background: color-mix(in srgb, #e03131 16%, transparent); color: #b02525; }
#btabs-root .btabs-upbadge-busy { background: color-mix(in srgb, var(--btabs-accent) 16%, transparent); color: var(--btabs-accent); }
#btabs-root .btabs-tagline { color: var(--btabs-muted); margin-top: 3px; }
#btabs-root .btabs-head-side { display: flex; flex-direction: column; align-items: flex-end; gap: 6px; }
#btabs-root .btabs-head-side > button { margin: 0; }
#btabs-root .btabs-lang-row { display: flex; align-items: center; gap: 4px; color: var(--btabs-muted); }
/* Switch “Show advanced settings” and what it hides */
#btabs-root .btabs-adv-toggle { display: flex; align-items: center; gap: 8px; font-size: 12px; color: var(--btabs-muted); }
#btabs-root .btabs-adv-toggle > .btabs-switch { margin: 0; }
#btabs-root .btabs-adv-hidden { display: none !important; }
/* Basic mode: a dot at the switch while hidden advanced values differ from their defaults */
#btabs-root .btabs-adv-dot { width: 6px; height: 6px; margin-inline-start: -4px; border-radius: 50%; background: var(--btabs-accent); flex: none; }
/* The same dot in the head of a card with hidden changed settings, after the title and its “i” */
#btabs-root .btabs-card-title > .btabs-card-dot { margin-inline-start: 0; cursor: default; }
/* Advanced settings shown: set apart by a thin line in the accent color at their start (blocks “Advanced”,
   single advanced rows, cards of advanced functions); the line sits on the edge of the card */
#btabs-root { --btabs-adv-line: color-mix(in srgb, var(--btabs-accent) 55%, transparent); }
#btabs-root .btabs-card-body > .btabs-adv, #btabs-root .btabs-card-body > .btabs-adv-row,
#btabs-root .btabs-box > .btabs-adv, #btabs-root .btabs-box > .btabs-adv-row { box-shadow: inset 2px 0 0 var(--btabs-adv-line); }
#btabs-root .btabs-adv-row.btabs-adv-inner { margin-inline-start: -8px; padding-inline-start: 8px; box-shadow: inset 2px 0 0 var(--btabs-adv-line); }
#btabs-root .btabs-adv-card > .btabs-card-head { box-shadow: inset 2px 0 0 var(--btabs-adv-line); }
#btabs-root .btabs-adv-card > .btabs-card-body { box-shadow: inset 2px 0 0 var(--btabs-adv-line); }
#btabs-root .btabs-lang { margin: 0; min-width: 0; }
/* The tabs of the settings stay at the top while the page scrolls, the preview below them; the shadow
   in the color of the page covers the gap between both */
#btabs-root .btabs-tabs { display: flex; gap: 4px; padding: 4px; margin-bottom: 12px; border-radius: 6px; background: var(--btabs-head);
  border: 1px solid var(--btabs-line); position: sticky; top: 0; z-index: 7;
  box-shadow: 0 -12px 0 0 var(--btabs-page, var(--material-background, #fff)), 0 12px 0 1px var(--btabs-page, var(--material-background, #fff)); }
#btabs-root .btabs-tab { -moz-appearance: none; appearance: none; flex: 1; margin: 0; min-width: 0; padding: 6px 10px; border: none; border-radius: 4px;
  background: transparent; color: inherit; font: inherit; cursor: pointer; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
#btabs-root .btabs-tab:hover { background: var(--fill-quinary, rgba(127,127,127,.15)); }
#btabs-root .btabs-tab-on { background: var(--btabs-bg); font-weight: 600; box-shadow: 0 1px 3px rgba(0,0,0,.15); }
#btabs-root .btabs-panel[hidden] { display: none; }
/* Cards: framed all around, radius 6px (sections in Zotero's settings); head in a light gray
   with title, “i” and a short description; rows with lines across the width */
#btabs-root .btabs-card { position: relative; margin-bottom: 12px; border-radius: 6px; border: 1px solid var(--btabs-line);
  background: var(--material-background, #fff); overflow: hidden; }
#btabs-root .btabs-card-head { padding: 7px var(--btabs-pad) 7px; background: var(--btabs-head); }
#btabs-root .btabs-card-title { display: flex; align-items: center; gap: 6px; height: 20px; }
#btabs-root .btabs-card-title h3 { margin: 0; font-size: 13px; font-weight: 700; }
#btabs-root .btabs-card-desc { margin-top: 0; color: var(--btabs-muted); font-size: 12px; line-height: 1.3; }
#btabs-root .btabs-card-body { padding: 0 var(--btabs-pad) 2px; }
#btabs-root .btabs-card-body[hidden] { display: none; }
/* Rows: every element of the body (and of boxes and option lists) except hints */
#btabs-root .btabs-card-body > :not(.btabs-hint):not(.btabs-box):not(.btabs-notice):not(.btabs-library),
#btabs-root .btabs-box > :not(.btabs-hint):not(.btabs-notice),
#btabs-root .btabs-hint-row {
  margin: 0 calc(-1 * var(--btabs-pad)); padding: 6px var(--btabs-pad); border-top: 1px solid var(--btabs-line); box-sizing: border-box; }
#btabs-root .btabs-box { display: block; margin: 0; padding: 0; }
#btabs-root .btabs-optrow { display: block; }
/* Several bars that belong together: one row, no line between them */
#btabs-root .btabs-stack { display: flex; flex-direction: column; gap: 6px; }
#btabs-root .btabs-stack > .btabs-actions { margin: 0; padding: 0; border: 0; }
#btabs-root .btabs-optrow > checkbox, #btabs-root .btabs-optrow > button, #btabs-root .btabs-optrow > menulist { margin: 0; }
/* Options that belong together: one row, no lines between them */
#btabs-root .btabs-checks { display: flex; flex-direction: column; align-items: flex-start; gap: 2px; }
#btabs-root .btabs-checks > * { margin: 0; }
#btabs-root .btabs-checks > .btabs-hint { margin: -3px 0 2px; padding-inline-start: 22px; }
/* A text of several paragraphs: one row */
#btabs-root .btabs-prose > p { margin: 0 0 6px; }
#btabs-root .btabs-prose > :last-child { margin-bottom: 0; }
/* Version line below the About text: more space than between its paragraphs */
#btabs-root .btabs-card-body > .btabs-hint.btabs-about-meta:not(.btabs-hint-row) { margin-top: 2px; }
/* A hint explains the row above it */
#btabs-root .btabs-card-body > .btabs-hint:not(.btabs-hint-row), #btabs-root .btabs-box > .btabs-hint:not(.btabs-hint-row) { margin: -3px 0 0; padding-bottom: 6px; }
#btabs-root .btabs-card .btabs-actions { flex-wrap: wrap; }
#btabs-root .btabs-card-body .btabs-notice { margin: 8px 0; }
#btabs-root .btabs-card-body > .btabs-credits { list-style: none; }
#btabs-root .btabs-credits > li { margin: 2px 0; }
/* Label left, control right-aligned with one width for all menus (like the
   settings of the operating systems) */
#btabs-root .btabs-field { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 4px 12px; --btabs-ctl: 220px; }
#btabs-root .btabs-field-label { display: inline-flex; align-items: center; gap: 5px; min-width: 0; }
#btabs-root .btabs-field > menulist, #btabs-root .btabs-field > .btabs-slot { justify-self: end; width: var(--btabs-ctl); max-width: 100%; margin: 0; min-width: 0; }
#btabs-root .btabs-field > .btabs-slot > menulist { width: 100%; margin: 0; min-width: 0; }
#btabs-root .btabs-field > .btabs-stepper, #btabs-root .btabs-field > input { justify-self: end; margin: 0; }
#btabs-root .btabs-inline { display: flex; align-items: center; justify-content: flex-end; gap: 6px; min-width: 0; }
#btabs-root .btabs-inline > menulist { width: var(--btabs-ctl); min-width: 0; margin: 0; }
#btabs-root .btabs-inline > button { margin: 0; }
/* Number with − and +: one framed control in the colors of the cards */
#btabs-root .btabs-stepper { display: inline-flex; align-items: stretch; height: 24px; box-sizing: border-box; border-radius: 5px; overflow: hidden;
  border: 1px solid var(--btabs-line); background: var(--material-background, #fff); }
#btabs-root .btabs-stepper:focus-within { outline: 2px solid var(--btabs-accent); outline-offset: 1px; }
#btabs-root .btabs-step-btn { -moz-appearance: none; appearance: none; display: inline-flex; align-items: center; justify-content: center;
  width: 24px; min-width: 0; height: auto; min-height: 0; margin: 0; padding: 0; border: none; border-radius: 0;
  background: var(--btabs-head); color: inherit; cursor: pointer; }
#btabs-root .btabs-step-btn:hover:not(:disabled) { background: color-mix(in srgb, var(--fill-primary, #000) 8%, var(--material-background, #fff)); }
#btabs-root .btabs-step-btn:disabled { color: var(--btabs-muted); opacity: .45; cursor: default; }
#btabs-root .btabs-step-val { -moz-appearance: textfield; appearance: textfield; width: 3.2ch; height: auto; min-height: 0; margin: 0; padding: 0 4px;
  line-height: 22px; border: none; border-radius: 0; box-sizing: content-box;
  border-inline: 1px solid var(--btabs-line); text-align: center; font: inherit; font-variant-numeric: tabular-nums; background: transparent; color: inherit; outline: none; }
/* Small, quiet “i”; stronger on hover and focus */
#btabs-root .btabs-info { position: relative; display: inline-flex; align-items: center; justify-content: center; width: 13px; height: 13px; flex: none;
  box-sizing: border-box; border-radius: 50%; border: 1px solid currentColor; color: var(--btabs-muted);
  font: italic 700 8.5px/1 Georgia, serif; cursor: help; user-select: none; }
#btabs-root .btabs-info:hover, #btabs-root .btabs-info:focus { color: var(--btabs-accent); outline: none; }
#btabs-root .btabs-info:focus-visible { outline: 2px solid var(--btabs-accent); outline-offset: 1px; }
#btabs-root .btabs-info-pop { display: none; position: fixed; z-index: 1000; width: 330px; padding: 10px 12px;
  border-radius: 6px; background: var(--btabs-raise); color: var(--fill-primary, CanvasText); border: 1px solid var(--btabs-border);
  box-shadow: 0 6px 20px rgba(0,0,0,.22); font: 12px/1.45 system-ui, -apple-system, "Segoe UI", sans-serif; font-style: normal; font-weight: normal;
  cursor: default; white-space: normal; text-align: left; }
#btabs-root .btabs-info:hover .btabs-info-pop, #btabs-root .btabs-info:focus .btabs-info-pop { display: block; }
#btabs-root .btabs-info-par { display: block; white-space: pre-line; }
#btabs-root .btabs-info-par + .btabs-info-par { margin-top: 7px; }
#btabs-root .btabs-about-text { margin: 0 0 6px; line-height: 1.5; }
#btabs-root .btabs-credits { margin: 4px 0 0; padding-inline-start: 20px; line-height: 1.6; }
#btabs-root .btabs-credits a { color: var(--btabs-accent); cursor: pointer; }
#btabs-root .btabs-notice-top { margin: 0 0 10px; }
#btabs-root .btabs-update-hint .btabs-actions { margin: 6px 0 0; padding: 0; }
#btabs-root .btabs-update-hint { margin-top: 6px; padding: 7px 10px; border-radius: 6px; font-size: 12px; line-height: 1.4;
  background: color-mix(in srgb, var(--btabs-accent) 10%, var(--btabs-bg)); border: 1px solid color-mix(in srgb, var(--btabs-accent) 30%, transparent); }
#btabs-root .btabs-grow { flex: 1; margin: 0; }
/* Same left edge for everything in a card: text, checkboxes, menus, buttons */
#btabs-root .btabs-card checkbox { margin-inline: 0; }
#btabs-root .btabs-subhead { margin: 0; }
#btabs-root .btabs-subhead-row { display: flex; align-items: center; gap: 6px; margin-bottom: 4px; }
#btabs-root .btabs-subsec > :last-child { margin-bottom: 0; }
/* Rows of a subsection: separated by space, not by lines */
#btabs-root .btabs-subsec { display: flex; flex-direction: column; gap: 6px; }
#btabs-root .btabs-subsec > .btabs-subhead-row { margin-bottom: 0; }
#btabs-root .btabs-subsec > .btabs-hint { margin: -3px 0 0; }
/* Block “Advanced” at the end of a card or a part: fine values and rare
   variants, under a small muted heading and a line (design system
   “Better for Zotero”, Settings and controls) */
/* Inside a part of a card the block looks the same as at the end of a card: a row across the whole width
   (line above, colored line at the edge of the card), down to the end of the part */
#btabs-root .btabs-subsec .btabs-adv { margin: 0 calc(-1 * var(--btabs-pad)) -6px; padding: 6px var(--btabs-pad); border-top: 1px solid var(--btabs-line);
  box-shadow: inset 2px 0 0 var(--btabs-adv-line); box-sizing: border-box; }
#btabs-root .btabs-adv > .btabs-subhead-row .btabs-subhead { margin: 0; font-size: .92em; font-weight: 600; color: var(--btabs-muted);
  text-transform: none; letter-spacing: .01em; }
/* On/off switch in the head of a card: light gray track and white knob when
   off (the grays of the cards), accent color when on */
#btabs-root .btabs-switch { -moz-appearance: none; appearance: none; position: relative; flex: none; margin: 0; margin-inline-start: auto;
  width: 30px; height: 17px; padding: 0; border-radius: 9px; box-sizing: border-box; cursor: pointer;
  border: 1px solid var(--btabs-line); background: color-mix(in srgb, var(--fill-primary, #000) 10%, var(--material-background, #fff));
  transition: background-color .12s ease; }
#btabs-root .btabs-switch:hover { background: color-mix(in srgb, var(--fill-primary, #000) 16%, var(--material-background, #fff)); }
#btabs-root .btabs-switch-knob { position: absolute; top: 1px; inset-inline-start: 1px; width: 13px; height: 13px; border-radius: 50%;
  background: #fff; box-shadow: 0 1px 2px rgba(0,0,0,.3); transition: inset-inline-start .12s ease; }
#btabs-root .btabs-switch[aria-checked="true"] { background: var(--btabs-accent); border-color: var(--btabs-accent); }
#btabs-root .btabs-switch[aria-checked="true"]:hover { background: color-mix(in srgb, var(--btabs-accent) 88%, #000); }
#btabs-root .btabs-switch[aria-checked="true"] .btabs-switch-knob { inset-inline-start: 14px; }
#btabs-root .btabs-switch:focus-visible { outline: 2px solid var(--btabs-accent); outline-offset: 2px; }
/* A card that is off: only head and description, the title muted */
#btabs-root .btabs-card-off .btabs-card-title h3 { color: var(--btabs-muted); }
@media (prefers-reduced-motion: reduce) { #btabs-root * { transition: none !important; } }
#btabs-root .btabs-subhead { margin: 0 0 6px; font-size: 1em; font-weight: 600; }
#btabs-root .btabs-icon-btn { -moz-appearance: none; appearance: none; width: 24px; height: 24px; padding: 0; border: none; border-radius: 5px;
  background: transparent; color: var(--btabs-muted); font: inherit; line-height: 1; }
#btabs-root .btabs-icon-btn:hover:not(:disabled) { background: var(--btabs-border); color: inherit; }
#btabs-root .btabs-icon-btn:disabled { opacity: .3; }
#btabs-root .btabs-icon-btn:focus-visible { outline: 2px solid var(--btabs-accent); outline-offset: -1px; }
#btabs-root .btabs-group { display: inline-flex; flex: none; flex-wrap: nowrap; align-items: center; gap: 6px; }
#btabs-root .btabs-group > button { margin: 0; }
#btabs-root .btabs-tab-intro { margin: 0 4px 10px; }
/* ---- Better Tabs additions ---------------------------------------------- */
/* “Planned”: a function that has settings but no effect yet (roadmap ID in the tooltip) */
#btabs-root .btabs-planned { flex: none; font-size: 10.5px; font-weight: 600; padding: 0 7px; border-radius: 9px; line-height: 16px;
  color: var(--btabs-muted); border: 1px solid var(--btabs-line); background: var(--btabs-bg); white-space: nowrap; }
#btabs-root .btabs-card-title .btabs-switch { margin-inline-start: 0; }
#btabs-root .btabs-card-title .btabs-title-gap { flex: 1; }
#btabs-root .btabs-segs { flex-wrap: wrap; }
#btabs-root .btabs-field > .btabs-segs { justify-self: end; }
#btabs-root .btabs-seg + .btabs-seg { border-inline-start: 1px solid var(--btabs-border); }
#btabs-root .btabs-seg:focus-visible { outline: 2px solid var(--btabs-accent); outline-offset: -2px; }
#btabs-root .btabs-parts { display: flex; flex-wrap: wrap; gap: 4px; justify-content: flex-end; }
#btabs-root .btabs-part { -moz-appearance: none; appearance: none; margin: 0; padding: 1px 8px; border-radius: 9px; font: inherit; font-size: 12.5px; line-height: 16px;
  border: 1px solid var(--btabs-border); background: transparent; color: inherit; cursor: pointer; }
#btabs-root .btabs-part-on { background: var(--btabs-accent); border-color: var(--btabs-accent); color: #fff; }
#btabs-root .btabs-part-n { display: inline-block; min-width: 1em; margin-inline-end: 3px; font-variant-numeric: tabular-nums; opacity: .8; }
#btabs-root .btabs-palmenu { display: flex; flex-direction: column; gap: 4px; }
#btabs-root .btabs-pal-row.btabs-pal-on { background: color-mix(in srgb, var(--btabs-accent) 18%, transparent); }
#btabs-root .btabs-pal-row:focus-visible { outline: 2px solid var(--btabs-accent); outline-offset: -2px; }

/* ---- Live preview of the tab bar (WYSIWYG) ------------------------------ */
/* Above the tabs of the settings (z-index 7): their shadow, which covers the gap below them, must not cover the top
   line of the preview */
#btabs-root .btabs-pv-sticky { position: sticky; top: var(--btabs-nav-h, 0px); z-index: 8; margin-bottom: 12px;
  background: var(--btabs-page, var(--material-background, #fff)); }
#btabs-root .btabs-pv-card { margin-bottom: 0; overflow: visible; }
#btabs-root .btabs-pv-card > .btabs-card-head { border-radius: 6px 6px 0 0; }
#btabs-root .btabs-pv-wrap { position: relative; overflow: visible; padding: 0; }
#btabs-root .btabs-sepchar { font-weight: 800; padding: 0 .05em; }
#btabs-root .btabs-sepsegs .btabs-seg[data-value="dot"] { font-weight: 800; }
/* Reset of a card and of a settings tab */
#btabs-root .btabs-card-reset { -moz-appearance: none; appearance: none; flex: none; display: inline-flex; align-items: center; justify-content: center;
  width: 20px; height: 20px; margin: 0; padding: 0; border: 1px solid transparent; border-radius: 5px; background: transparent; color: var(--btabs-muted); cursor: pointer; }
#btabs-root .btabs-card-reset:hover { color: var(--btabs-accent); border-color: var(--btabs-border); background: var(--btabs-bg); }
#btabs-root .btabs-card-reset:focus-visible { outline: 2px solid var(--btabs-accent); outline-offset: -2px; }
#btabs-root .btabs-card-reset[hidden] { display: inline-flex; visibility: hidden; }
#btabs-root .btabs-page-reset { display: flex; justify-content: flex-end; margin: 4px 2px 10px; }
/* One slider with two handles (tab width) */
#btabs-root .btabs-rangepair { display: flex; align-items: center; gap: 8px; justify-self: stretch; min-width: 0; }
#btabs-root .btabs-range-end { flex: none; display: inline-flex; align-items: center; gap: 3px; }
#btabs-root .btabs-range-unit { color: var(--btabs-muted); font-size: 11.5px; }
#btabs-root .btabs-range { position: relative; flex: 1; min-width: 220px; height: 20px; }
#btabs-root .btabs-range-track, #btabs-root .btabs-range-fill { position: absolute; top: 50%; height: 4px; margin-top: -2px; border-radius: 2px; }
#btabs-root .btabs-range-track { left: 0; right: 0; background: var(--btabs-line); }
#btabs-root .btabs-range-fill { background: var(--btabs-accent); }
#btabs-root .btabs-range-input { -moz-appearance: none; appearance: none; position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; padding: 0;
  background: transparent; pointer-events: none; }
#btabs-root .btabs-range-input::-moz-range-track { background: transparent; border: 0; }
#btabs-root .btabs-range-input::-moz-range-progress { background: transparent; }
#btabs-root .btabs-range-input::-moz-range-thumb { pointer-events: auto; width: 14px; height: 14px; border-radius: 50%; border: 1px solid var(--btabs-border);
  background: var(--btabs-raise, #fff); box-shadow: 0 1px 2px rgba(0,0,0,.25); cursor: grab; }
#btabs-root .btabs-range-input::-webkit-slider-runnable-track { background: transparent; border: 0; height: 100%; }
#btabs-root .btabs-range-input::-webkit-slider-thumb { -webkit-appearance: none; pointer-events: auto; width: 14px; height: 14px; margin-top: 3px; border-radius: 50%;
  border: 1px solid var(--btabs-border); background: var(--btabs-raise, #fff); box-shadow: 0 1px 2px rgba(0,0,0,.25); cursor: grab; }
#btabs-root .btabs-range-input:focus-visible::-moz-range-thumb { outline: 2px solid var(--btabs-accent); outline-offset: 1px; }
#btabs-root .btabs-range-input:focus-visible::-webkit-slider-thumb { outline: 2px solid var(--btabs-accent); outline-offset: 1px; }
/* Pinned tabs: rounded squares */
/* Group colors: --g is the group color, --g-text the text on a fill */
/* Button with the number of tabs and a hint of a menu, and the emergency switch */
/* Vertical list below a collapsed group */
#btabs-root .btabs-roadmap { margin: 0; padding-inline-start: 18px; line-height: 1.5; }
#btabs-root .btabs-roadmap .btabs-planned { margin-inline-start: 6px; }
#btabs-root .btabs-textin { width: var(--btabs-ctl, 220px); max-width: 100%; justify-self: end; font: inherit; padding: 2px 6px; margin: 0; box-sizing: border-box;
  border-radius: 5px; border: 1px solid var(--btabs-border); background: var(--btabs-bg); color: inherit; }
#btabs-root .btabs-textin:focus { outline: 2px solid color-mix(in srgb, var(--btabs-accent) 55%, transparent); outline-offset: 0; }
#btabs-root button.btabs-pal-row { -moz-appearance: none; appearance: none; margin: 0; min-width: 0; border: 1px solid transparent; background: transparent;
  font: inherit; color: inherit; text-align: start; }
#btabs-root .btabs-pal-pick { justify-self: end; border-color: var(--btabs-border); }
#btabs-root .btabs-palmenu { width: max-content; }
/* Preview: hover shows which cards change an element, click goes there */
#btabs-root .btabs-pv-target { cursor: pointer; }
#btabs-root .btabs-pv-target:hover { outline: 1.5px dashed color-mix(in srgb, var(--btabs-accent) 70%, transparent); outline-offset: 1px; }
#btabs-root .btabs-pvtip { position: absolute; z-index: 30; max-width: 340px; padding: 6px 9px; border-radius: 6px; font-size: 12px; line-height: 1.4;
  background: var(--btabs-raise); border: 1px solid var(--btabs-border); box-shadow: 0 6px 18px rgba(0,0,0,.2); pointer-events: none; }
#btabs-root .btabs-pvtip-title { font-weight: 600; margin-bottom: 1px; }
#btabs-root .btabs-pvtip-hint { color: var(--btabs-muted); font-size: 11px; margin-top: 2px; }
/* The card that the preview leads to lights up and fades slowly (no movement, also with reduced motion) */
#btabs-root .btabs-card.btabs-flash { animation: btabs-flash 2.6s ease-out forwards; }
@keyframes btabs-flash {
  0%, 15% { box-shadow: 0 0 0 2px var(--btabs-accent); }
  100% { box-shadow: 0 0 0 2px transparent; }
}
#btabs-root .btabs-card.btabs-flash > .btabs-card-head { animation: btabs-flash-head 2.6s ease-out forwards; }
@keyframes btabs-flash-head { 0%, 15% { background-color: color-mix(in srgb, var(--btabs-accent) 14%, transparent); } 100% { background-color: transparent; } }
#btabs-root .btabs-pv-card .btabs-card-body > .btabs-hint { margin-top: 8px; }
/* Sample of the preview on hover */
#btabs-root .btabs-hp-row { display: flex; justify-content: center; padding: 10px 0 4px; overflow: hidden; }
#btabs-root .btabs-hp-sample { flex: none; max-width: 100%; box-sizing: border-box; padding: 6px; border-radius: 8px; background: var(--btabs-raise);
  border: 1px solid var(--btabs-line); box-shadow: 0 4px 12px rgba(0,0,0,.12); }
#btabs-root .btabs-hp-page { box-sizing: border-box; padding: 18px 20px 0; border-radius: 3px; background: #fff; overflow: hidden;
  display: flex; flex-direction: column; gap: 6px; }
#btabs-root .btabs-hp-whole .btabs-hp-page { aspect-ratio: .707; }
#btabs-root .btabs-hp-custom .btabs-hp-page { height: 100%; }
#btabs-root .btabs-hp-l { flex: none; height: 4px; border-radius: 2px; background: #d9d9d9; }
#btabs-root .btabs-hp-journal { width: 40%; height: 3px; background: #e6e6e6; margin-bottom: 6px; }
#btabs-root .btabs-hp-title { height: 9px; background: #555; width: 92%; }
#btabs-root .btabs-hp-title.btabs-hp-short { width: 60%; }
#btabs-root .btabs-hp-authors { width: 50%; height: 5px; background: #9a9a9a; margin: 4px 0 10px; }
#btabs-root .btabs-hp-text.btabs-hp-short { width: 70%; }
#btabs-root .btabs-notice .btabs-notice-check { margin-top: 6px; }
/* Shortcuts */
#btabs-root .btabs-keys { display: flex; flex-direction: column; gap: 0; }
#btabs-root .btabs-key-row { display: grid; grid-template-columns: 1fr auto; align-items: center; gap: 2px 10px; padding: 5px 0;
  border-bottom: 1px solid var(--btabs-line); }
#btabs-root .btabs-key-row:last-of-type { border-bottom: 0; }
#btabs-root .btabs-key-ctl { display: inline-flex; align-items: center; gap: 4px; }
#btabs-root .btabs-key { -moz-appearance: none; appearance: none; min-width: 150px; margin: 0; padding: 2px 10px; font: inherit; font-size: 12.5px;
  font-variant-numeric: tabular-nums; text-align: center; border-radius: 5px; border: 1px solid var(--btabs-border); background: var(--btabs-bg); color: inherit; cursor: pointer; }
#btabs-root .btabs-key:hover { border-color: var(--btabs-accent); }
#btabs-root .btabs-key-empty { color: var(--btabs-muted); }
#btabs-root .btabs-key-rec { border-color: var(--btabs-accent); box-shadow: 0 0 0 2px color-mix(in srgb, var(--btabs-accent) 30%, transparent); }
#btabs-root .btabs-key-warn { border-color: var(--btabs-danger); }
#btabs-root .btabs-key-note { grid-column: 1 / -1; color: var(--btabs-danger); font-size: 11.5px; }
#btabs-root .btabs-keys > .btabs-hint { margin-top: 8px; }
#btabs-root .btabs-rangesingle .btabs-range { min-width: 200px; }
/* XUL buttons (Zotero's style) a little lower, text closer to the edges */
#btabs-root .btabs-xbtn { min-height: 22px; margin: 0; padding-block: 0; padding-inline: 6px; }
#btabs-root .btabs-xbtn .button-box { padding-block: 0; padding-inline: 2px; }
/* Close or clear: a flat × as in Better Annotations (icon 14–16 px, muted, tinted on hover) */
#btabs-root .btabs-x { -moz-appearance: none; appearance: none; flex: none; display: inline-flex; align-items: center; justify-content: center;
  width: 20px; height: 20px; margin: 0; padding: 0; border: 0; border-radius: 5px; background: transparent; color: var(--btabs-muted); cursor: default; }
#btabs-root .btabs-x:hover { background: color-mix(in srgb, var(--btabs-muted) 16%, transparent); color: var(--btabs-ink, inherit); }
#btabs-root .btabs-x:focus-visible { outline: 2px solid var(--color-accent, var(--btabs-accent)); outline-offset: -1px; }
#btabs-root .btabs-key-ctl { position: relative; }
#btabs-root .btabs-key-ctl > .btabs-key-clear { position: absolute; inset-inline-end: 2px; top: 50%; margin-top: -10px; }
#btabs-root .btabs-key-ctl > .btabs-key-clear[hidden] { display: none; }
#btabs-root .btabs-key { padding-inline: 10px 24px; }
#btabs-root .btabs-check-info { display: inline-flex; align-items: center; gap: 4px; }
#btabs-root .btabs-check-info > checkbox { margin: 0; }
#btabs-root .btabs-accent-swatch { width: 20px; height: 20px; justify-self: end; }
#btabs-root .btabs-accent-picker:empty { display: none; }
#btabs-root .btabs-accent-picker .btabs-cp { width: 300px; max-width: 100%; margin-inline-start: auto; padding: 4px 0 2px; }
#btabs-root .btabs-color-native { width: 28px; height: 20px; margin: 0; padding: 0; border: 1px solid var(--btabs-border); border-radius: 4px; background: none; }
#btabs-root .btabs-hex-input { width: 7.5ch; font-family: ui-monospace, Menlo, Consolas, monospace; }
#btabs-root .btabs-inline { display: inline-flex; align-items: center; gap: 6px; }
/* “More plugins” on the tab About: one tile per plugin of the family with logo, name, one line, three points and a
   button; a plugin that is not published yet is grayed out (design system “Better for Zotero”, “More plugins”) */
#btabs-root .btabs-fam { display: flex; flex-direction: column; gap: 8px; padding-block: 10px; }
#btabs-root .btabs-fam-item { display: grid; grid-template-columns: 44px minmax(0, 1fr) auto; align-items: center; gap: 4px 14px;
  padding: 10px 12px; border-radius: 6px; border: 1px solid var(--btabs-line); background: var(--btabs-head); }
#btabs-root .btabs-fam-logo { width: 44px; height: 44px; align-self: start; }
#btabs-root .btabs-fam-main { min-width: 0; }
#btabs-root .btabs-fam-head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
#btabs-root .btabs-fam-name { font-size: 13.5px; font-weight: 700; }
#btabs-root .btabs-fam-badge { font-size: 10.5px; font-weight: 600; padding: 0 7px; border-radius: 9px; line-height: 16px; white-space: nowrap;
  color: var(--btabs-muted); border: 1px solid var(--btabs-line); background: var(--btabs-bg); }
#btabs-root .btabs-fam-badge[hidden] { display: none; }
#btabs-root .btabs-fam-badge.btabs-fam-on { color: #237032; border-color: transparent; background: color-mix(in srgb, #2f9e44 18%, transparent); }
#btabs-root .btabs-fam-tag { margin-top: 2px; line-height: 1.4; }
#btabs-root .btabs-fam-points { margin: 4px 0 0; padding-inline-start: 16px; color: var(--btabs-muted); font-size: 12px; line-height: 1.45; }
#btabs-root .btabs-fam-act { align-self: center; }
#btabs-root .btabs-fam-soon .btabs-fam-logo { filter: grayscale(1); opacity: .55; }
#btabs-root .btabs-fam-soon .btabs-fam-name, #btabs-root .btabs-fam-soon .btabs-fam-tag { color: var(--btabs-muted); }
#btabs-root .btabs-fam-soon .btabs-fam-points { opacity: .75; }
@media (max-width: 560px) { #btabs-root .btabs-fam-item { grid-template-columns: 44px minmax(0, 1fr); }
  #btabs-root .btabs-fam-act { grid-column: 2; justify-self: start; } }
`;
