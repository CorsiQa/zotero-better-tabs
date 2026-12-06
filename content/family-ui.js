/* Better for Zotero – family UI kit
 *
 * Shared by all plugins of the family. Source: CorsiQa/better-for-zotero,
 * kit/family-ui.js. Each plugin keeps a byte-identical copy in
 * content/family-ui.js (scripts/sync-family-kit.mjs); scripts/check-family-kit.mjs
 * fails when a copy differs. Change this file only in the family repository.
 *
 * The plugin sets FamilyHost (its namespace) and FamilyHost.KIT_PREFIX
 * (e.g. "bac", "btabs") before loading this file. It provides
 * FamilyHost.Design with HEADER_STOPS and color() (content/design-tokens.js);
 * DESIGN_SHARED is the shared token block of that file.
 *
 * What it contains (design system “Better for Zotero”, settings-ui.md):
 *  - css(): the frame of the settings page: header, tabs, notices, cards,
 *    rows, block “Advanced”, ↺, controls (fields, segments, stepper, slider,
 *    switch, “i”, close and icon buttons), “More plugins”.
 *  - menuCSS(), menuIcon(): Zotero's context menu for the plugins' own menus
 *    (values of Zotero 10 on Windows 11, measured 24.11.2026).
 *  - fontScale(): factor for the font sizes (1.1.0).
 *  - stickyEdge(): line at the lower edge of the sticky head zone (1.5.0).
 *  - .<prefix>-textfield: text field in list rows, Zotero's search field (1.5.0, renamed 1.5.1).
 *
 * Font sizes (1.1.0): the sizes of the design system are written as
 * calc(Npx * var(--<prefix>-fs, 1)). Without the variable everything looks as
 * in 1.0.0; a plugin sets it from fontScale() so the text follows a larger
 * base font (Zotero's View → Font Size where the context scales).
 * Plugin-specific parts (lists, pickers, own pages) stay in the plugin.
 */

/* global FamilyHost */

/* global DESIGN_SHARED */

FamilyHost.Kit = {
  VERSION: "1.6.0",

  /**
   * Developer of all plugins of the family. The card “Credits” of every
   * plugin starts with “Developed by” and this name, linked to the GitHub
   * account (design system, section “Credits”).
   */
  DEVELOPER: Object.freeze({ name: "CorsiQa.", url: "https://github.com/CorsiQa" }),

  /**
   * Factor of the font size of a context: its inherited size against the 13 px
   * the design system is drawn for. Small deviations (rounding, platform
   * fonts) count as 1, so the look stays the same at the default size.
   */
  fontScale(el) {
    try {
      const win = el.ownerDocument.defaultView;
      const size = parseFloat(win.getComputedStyle(el).fontSize);
      const f = size > 0 ? size / 13 : 1;
      return Math.abs(f - 1) < 0.04 ? 1 : Math.round(f * 1000) / 1000;
    }
    catch (e) {
      return 1;
    }
  },

  /**
   * Run fn once the element is shown. Zotero loads a settings pane already
   * when the pointer passes over its entry in the navigation and keeps it
   * hidden; building the page only when it is shown keeps that hover free
   * of work and of any effect on the window (family rule since kit 1.3.0).
   */
  whenShown(el, fn) {
    const win = el.ownerDocument.defaultView;
    const shown = () => !!(el.isConnected && el.getClientRects().length);
    if (shown()) {
      fn();
      return;
    }
    let done = false;
    const check = () => {
      if (done || !shown()) {
        return;
      }
      done = true;
      observer.disconnect();
      win.clearInterval(timer);
      fn();
    };
    // The pane container gets its “hidden” attribute removed when it is shown
    const observer = new win.MutationObserver(check);
    for (let node = el; node; node = node.parentElement) {
      observer.observe(node, { attributes: true, attributeFilter: ["hidden", "style", "class"] });
    }
    const timer = win.setInterval(check, 250);
    win.addEventListener("unload", () => {
      observer.disconnect();
      win.clearInterval(timer);
    }, { once: true });
  },

  /** Largest width of the settings page of every plugin (design system “Page layout”) */
  PAGE_MAX_WIDTH: 820,

  /**
   * Size of Zotero's settings window (1.6.0, design system “Page layout”):
   * call it when the settings page of the plugin is shown (inside the
   * function given to whenShown). Once per settings window, the window grows
   * until the page reaches its largest width (820 px) and to 3/4 of the
   * height of the screen it is on. It only grows: a window that is larger,
   * maximized or in full screen stays as it is. It stays on its screen: if
   * it would reach beyond the right or lower edge, it moves left or up.
   * root: the root element of the settings page (it has the max-width).
   */
  fitSettingsWindow(root, maxWidth = FamilyHost.Kit.PAGE_MAX_WIDTH) {
    try {
      const win = root.ownerDocument.defaultView;
      if (!win || win.__betterForZoteroFitted) {
        return;
      }
      win.__betterForZoteroFitted = true;
      // 1 = maximized, 4 = full screen (ChromeWindow.STATE_*)
      if (win.windowState === 1 || win.windowState === 4 || win.fullScreen) {
        return;
      }
      const scr = win.screen;
      const availLeft = scr.availLeft || 0;
      const availTop = scr.availTop || 0;
      const width = root.getBoundingClientRect().width;
      const wantW = Math.min(scr.availWidth, Math.round(win.outerWidth + Math.max(0, maxWidth - width)));
      const wantH = Math.min(scr.availHeight, Math.round(scr.availHeight * 0.75));
      const w = Math.max(win.outerWidth, wantW);
      const h = Math.max(win.outerHeight, wantH);
      if (w === win.outerWidth && h === win.outerHeight) {
        return;
      }
      const x = Math.max(availLeft, Math.min(win.screenX, availLeft + scr.availWidth - w));
      const y = Math.max(availTop, Math.min(win.screenY, availTop + scr.availHeight - h));
      if (x !== win.screenX || y !== win.screenY) {
        win.moveTo(x, y);
      }
      const startW = win.outerWidth;
      win.resizeTo(w, h);
      // A container of Zotero may limit the page: give back the width the page could not use
      win.setTimeout(() => {
        try {
          const got = root.getBoundingClientRect().width;
          const extra = Math.round(Math.min(maxWidth, width + (win.outerWidth - startW)) - got);
          if (extra > 4 && win.outerWidth > startW) {
            win.resizeTo(Math.max(startW, win.outerWidth - extra), win.outerHeight);
          }
        }
        catch (e) {}
      }, 150);
    }
    catch (e) {}
  },

  /**
   * Lower edge of a sticky head zone (1.5.0, design system “Page layout”):
   * sets the class <prefix>-stuck on el while content that follows it lies
   * below the zone (el plus its band, 8 px and the line). The kit draws a 1 px line at the
   * lower edge of the zone then. el: the row of tabs, or the last sticky
   * element of a head zone (a plugin gives such an element the same band
   * and line as box shadows). Returns a function that stops it.
   */
  stickyEdge(el, gap = 9) {
    const doc = el.ownerDocument;
    const win = doc.defaultView;
    const cls = FamilyHost.KIT_PREFIX + "-stuck";
    let frame = 0;
    const update = () => {
      frame = 0;
      if (!el.isConnected || !el.getClientRects().length) {
        return;
      }
      const edge = el.getBoundingClientRect().bottom + gap - 0.5;
      let under = false;
      for (let node = el.nextElementSibling; node; node = node.nextElementSibling) {
        if (!node.getClientRects().length || win.getComputedStyle(node).position === "sticky") {
          continue;
        }
        under = node.getBoundingClientRect().top < edge;
        break;
      }
      el.classList.toggle(cls, under);
    };
    const schedule = () => {
      if (!frame) {
        frame = win.requestAnimationFrame(update);
      }
    };
    doc.addEventListener("scroll", schedule, { capture: true, passive: true });
    win.addEventListener("resize", schedule);
    // Another page shown by the tabs moves the content below the zone
    const later = () => win.setTimeout(schedule, 0);
    el.addEventListener("click", later);
    el.addEventListener("keyup", later);
    schedule();
    return () => {
      el.removeEventListener("click", later);
      el.removeEventListener("keyup", later);
      doc.removeEventListener("scroll", schedule, { capture: true });
      win.removeEventListener("resize", schedule);
    };
  },

  /**
   * Values the design system prescribes in its text rather than as tokens
   * (“Settings and controls”), so that the styles of all plugins contain no
   * color values of their own.
   */
  UI: Object.freeze({
    // Thin inner line of color swatches, so light colors stay visible; darker on hover
    swatchLine: "rgba(0,0,0,.15)", // design-allow: value of the design system
    swatchLineHover: "rgba(0,0,0,.4)", // design-allow: value of the design system
    // Text and knob on a surface filled with the accent color
    onAccent: "var(--accent-white, #fff)",
    // Accent color of Zotero; never --color-focus-border alone (white on Windows)
    accent: "var(--color-accent, var(--accent-blue, #4072e5))",
    // Raised but not floating (selected tab, knob of a switch, bar at the bottom);
    // floating elements use the token shadow-float
    raise: "0 1px 3px rgba(0,0,0,.15)", // design-allow: value of the design system
    knob: "0 1px 2px rgba(0,0,0,.3)", // design-allow: value of the design system
    bar: "0 -4px 14px rgba(0,0,0,.12)", // design-allow: value of the design system
    // Own tooltips: smaller than floating menus
    tip: "0 4px 12px rgba(0,0,0,.18)", // design-allow: value of the design system
  }),

  /** CSS background of the settings header: the plugin's three stops mixed into bg. */
  headerGradient(bg) {
    const D = FamilyHost.Design;
    const stops = D.HEADER_STOPS.map(([name, pct, pos]) =>
      `color-mix(in srgb, ${D.color(name)} ${pct}%, ${bg})${pos ? " " + pos + "%" : ""}`);
    return `linear-gradient(135deg, ${stops.join(", ")})`;
  },

  /** Shared values as custom properties (--<prefix>-…) for a selector. */
  vars(selector, p) {
    const r = DESIGN_SHARED.radius;
    const s = DESIGN_SHARED.space;
    const ui = this.UI;
    return `${selector} { --${p}-radius-sm: ${r["radius-sm"]}; --${p}-radius-pill: ${r["radius-pill"]}; --${p}-radius-md: ${r["radius-md"]};
  --${p}-space-1: ${s["space-1"]}; --${p}-space-2: ${s["space-2"]}; --${p}-space-4: ${s["space-4"]};
  --${p}-shadow-float: ${DESIGN_SHARED.shadow["shadow-float"]};
  --${p}-swatch-line: ${ui.swatchLine}; --${p}-swatch-line-hover: ${ui.swatchLineHover}; --${p}-on-accent: ${ui.onAccent};
  --${p}-accent: ${ui.accent}; --${p}-shadow-raise: ${ui.raise}; --${p}-shadow-knob: ${ui.knob}; --${p}-shadow-bar: ${ui.bar};
  --${p}-shadow-tip: ${ui.tip}; --${p}-ink: ${DESIGN_SHARED.color.ink.light}; }`;
  },

  /** Frame of the settings page; root element: #<prefix>-root. */
  css() {
    const H = FamilyHost;
    const p = H.KIT_PREFIX;
    const R = "#" + p + "-root";
    return `
${this.vars(R, p)}
${R} { position: relative; max-width: 820px;
  --${p}-border: var(--fill-quinary, rgba(127,127,127,.28));
  /* Lines of cards and rows: visible in light and dark mode */
  --${p}-line: color-mix(in srgb, var(--fill-primary, #000) 15%, transparent);
  /* Head of a card: a lighter gray than the window, darker than the body */
  --${p}-head: color-mix(in srgb, var(--fill-primary, #000) 2.5%, var(--material-background, #fff));
  --${p}-pad: 14px;
  --${p}-muted: var(--fill-secondary, #777);
  --${p}-bg: var(--material-background, #fff);
  --${p}-raise: var(--material-sidepane, #f6f6f6);
  --${p}-danger: var(--accent-red, #db2c3a);
  /* Line at the start of advanced settings */
  --${p}-adv-line: color-mix(in srgb, var(--${p}-accent) 55%, transparent);
  /* Unsaved changes (1.5.0): the dot in the tab in Zotero's accent; the status text of the save bar keeps the text color */
  --${p}-unsaved: var(--${p}-accent);
  /* Duration of the animations (“Timing and Animations”); 0 when they are off */
  --${p}-dur: var(--${p}-anim, 160ms); }
${R}.${p}-nomotion *, ${R}.${p}-nomotion *::before, ${R}.${p}-nomotion *::after { transition: none !important; }

/* ---- General ---------------------------------------------------------------- */
${R} .${p}-section { margin-bottom: 12px; }
${R} .${p}-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 4px 0 8px; }
${R} .${p}-bar > button, ${R} .${p}-bar > menulist { margin: 0; }
${R} .${p}-end { justify-content: flex-end; }
${R} .${p}-spacer { flex: 1; }
${R} .${p}-grow { flex: 1; margin: 0; }
${R}.${p}-busy, ${R}.${p}-busy * { cursor: progress !important; }
${R} .${p}-hint { color: var(--${p}-muted); font-size: calc(12px * var(--${p}-fs, 1)); margin: 0 0 6px; line-height: 1.45; }
${R} .${p}-path { user-select: text; font-size: calc(11px * var(--${p}-fs, 1)); word-break: break-all; }
${R} .${p}-warn { color: var(--${p}-danger); font-size: calc(11px * var(--${p}-fs, 1)); }
/* XUL buttons (Zotero's style) a little lower, text closer to the edges */
${R} .${p}-xbtn { min-height: 22px; margin: 0; padding-block: 0; padding-inline: 6px; }
${R} .${p}-xbtn .button-box { padding-block: 0; padding-inline: 2px; }
/* Free text (tag prefix): Zotero's field, right-aligned like the menus */
${R} .${p}-text { width: var(--${p}-ctl, 220px); max-width: 100%; justify-self: end; font: inherit; padding: 2px 6px; margin: 0; box-sizing: border-box;
  border-radius: 5px; border: 1px solid var(--${p}-border); background: var(--${p}-bg); color: inherit; }
${R} .${p}-text:focus { outline: 2px solid color-mix(in srgb, var(--${p}-accent) 55%, transparent); outline-offset: 0; }
/* Text field in list rows (1.5.0, 1.5.1): Zotero's search field as Zotero draws it (zotero/zotero,
   scss/components/_search.scss: surface of the material, faint 1 px frame, radius 5 px), without a shadow and
   without the dark lower line of other inputs. Focus on Windows: a 2 px line at the bottom in the accent color
   (scss/win/components/_input.scss); elsewhere Zotero's focus ring. Named -textfield: -field is the row of a setting. */
${R} .${p}-textfield { appearance: none; -moz-appearance: none; box-sizing: border-box; margin: 0; min-width: 0; min-height: 24px;
  padding: 0 5px; font: inherit; color: var(--fill-primary, inherit); box-shadow: none; border-radius: 5px; outline: none;
  border: var(--material-border-quinary, 1px solid rgba(127, 127, 127, 0.2)); background-color: var(--material-background, var(--${p}-bg));
  background-image: none; background-origin: border-box; background-clip: padding-box; }
${R} .${p}-textfield::placeholder { color: var(--fill-secondary, GrayText); }
${R} .${p}-textfield:focus { outline: var(--width-focus-border, 2px) solid var(--${p}-accent); outline-offset: -1px; }
@media (-moz-platform: windows) {
  ${R} .${p}-textfield:focus { outline: none; border-bottom-color: var(--${p}-accent); background-clip: border-box, padding-box;
    background-repeat: no-repeat; background-image: linear-gradient(to top, var(--${p}-accent) 2px, transparent 2px 100%); }
}

/* ---- Header: gradient, logo, name, version, update status ------------------- */
${R} .${p}-header { display: flex; align-items: flex-start; gap: 14px; padding: 14px 16px; margin-bottom: 12px; border-radius: 6px;
  border: 1px solid var(--${p}-line);
  background: ${this.headerGradient("var(--" + p + "-bg)")}; }
${R} .${p}-logo { width: 46px; height: 46px; flex: none; }
${R} .${p}-head-main { flex: 1; min-width: 0; }
${R} .${p}-head-title { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
${R} .${p}-name { font-size: calc(16px * var(--${p}-fs, 1)); font-weight: 700; }
${R} .${p}-version { font-size: calc(11px * var(--${p}-fs, 1)); padding: 0 7px; line-height: calc(16px * var(--${p}-fs, 1)); border-radius: var(--${p}-radius-pill); background: var(--${p}-raise);
  border: 1px solid var(--${p}-border); font-variant-numeric: tabular-nums; }
${R} .${p}-badge { font-size: calc(11px * var(--${p}-fs, 1)); padding: 0 7px; line-height: calc(16px * var(--${p}-fs, 1)); border-radius: var(--${p}-radius-pill); font-weight: 600; white-space: nowrap; }
${R} .${p}-badge[hidden] { display: none; }
/* Status colors are Zotero's; the text mixes them with the text color, so it stays readable in light and dark mode */
${R} .${p}-badge-ok, ${R} .${p}-fam-badge.${p}-fam-on { --${p}-st: var(--accent-green, #39bf68); }
${R} .${p}-badge-warn { --${p}-st: var(--accent-orange, #ff8c19); }
${R} .${p}-badge-err { --${p}-st: var(--${p}-danger); }
${R} .${p}-badge-ok, ${R} .${p}-badge-warn, ${R} .${p}-badge-err, ${R} .${p}-fam-badge.${p}-fam-on {
  background: color-mix(in srgb, var(--${p}-st) 18%, transparent); border-color: transparent;
  color: color-mix(in srgb, var(--${p}-st) 55%, var(--fill-primary, CanvasText)); }
${R} .${p}-badge-busy { background: color-mix(in srgb, var(--${p}-accent) 16%, transparent); color: var(--${p}-accent); }
${R} .${p}-tagline { color: var(--${p}-muted); margin-top: 2px; }
${R} .${p}-head-side { display: flex; flex-direction: column; align-items: flex-end; gap: 6px; }
${R} .${p}-head-side > button { margin: 0; }
${R} .${p}-lang-row { display: flex; align-items: center; gap: 4px; color: var(--${p}-muted); }
${R} .${p}-globe { flex: none; }
${R} .${p}-lang { margin: 0; min-width: 0; }
${R} .${p}-update-hint .${p}-bar { margin: 6px 0 0; padding: 0; }
${R} .${p}-update-hint { margin-top: 6px; padding: 6px 8px; border-radius: 6px; font-size: calc(12px * var(--${p}-fs, 1)); line-height: 1.4;
  background: color-mix(in srgb, var(--${p}-accent) 10%, var(--${p}-bg)); border: 1px solid color-mix(in srgb, var(--${p}-accent) 30%, transparent); }

/* ---- Switch “Show advanced settings” and what it hides ---------------------- */
${R} .${p}-adv-toggle { display: flex; align-items: center; gap: 8px; font-size: calc(12px * var(--${p}-fs, 1)); color: var(--${p}-muted); }
${R} .${p}-adv-toggle > .${p}-switch { margin: 0; }
${R} .${p}-adv-hidden { display: none !important; }
/* Basic mode: a dot at the switch (and in the head of a card) while hidden advanced values differ from their defaults */
${R} .${p}-adv-dot { width: 6px; height: 6px; margin-inline-start: -4px; border-radius: 50%; background: var(--${p}-accent); flex: none; }
${R} .${p}-card-title > .${p}-card-dot { margin-inline-start: 0; cursor: default; }
/* Advanced settings shown: a line in the accent color at the edge of the card (blocks “Advanced”, single advanced
   rows, cards of advanced functions) */
${R} .${p}-card-body > .${p}-adv, ${R} .${p}-card-body > .${p}-adv-row,
${R} .${p}-box > .${p}-adv, ${R} .${p}-box > .${p}-adv-row { box-shadow: inset 2px 0 0 var(--${p}-adv-line); }
${R} .${p}-subsec .${p}-adv-row, ${R} .${p}-checks > .${p}-adv-row { margin-inline-start: -8px; padding-inline-start: 8px;
  box-shadow: inset 2px 0 0 var(--${p}-adv-line); }
${R} .${p}-adv-card > .${p}-card-head, ${R} .${p}-adv-card > .${p}-card-body { box-shadow: inset 2px 0 0 var(--${p}-adv-line); }
/* Block “Advanced” at the end of a card or a part: small muted heading, line across the width, rows 6 px apart without lines */
${R} .${p}-subsec .${p}-adv { margin: 0 calc(-1 * var(--${p}-pad)) -6px; padding: 6px var(--${p}-pad); border-top: 1px solid var(--${p}-line);
  box-shadow: inset 2px 0 0 var(--${p}-adv-line); box-sizing: border-box; }
${R} .${p}-adv > .${p}-subhead-row .${p}-subhead { margin: 0; font-size: .92em; font-weight: 600; color: var(--${p}-muted); letter-spacing: .01em; }

/* ---- Tabs of the settings: a sticky head zone (1.5.0) ------------------------
   The tabs and a band of 8 px below them form the zone; the band has the shape of the tabs, rounded at the bottom.
   While content lies below it, a 1 px line follows its lower edge (class -stuck, set by stickyEdge()). */
${R} .${p}-tabs { display: flex; gap: 4px; padding: 4px; margin-bottom: 12px; border-radius: 6px; background: var(--${p}-head);
  border: 1px solid var(--${p}-line); position: sticky; top: 0; z-index: 7; }
${R} .${p}-tabs::before { content: ""; position: absolute; left: -1px; right: -1px; bottom: calc(100% + 1px); height: 12px;
  background: var(--${p}-page, var(--${p}-bg)); pointer-events: none; }
/* Below the tabs a band of 8 px in the page color, a copy of their shape: rounded at the bottom like the tabs.
   A copy 12 px up covers the corners at the top of the tabs. Outside the rounded lower corners of the band the
   scrolled content stays visible, so the rounding shows (1.5.3).
   While content lies below, a 1 px line follows the same rounding (1.5.1, 1.5.2). */
${R} .${p}-tabs { --${p}-band: var(--${p}-page, var(--${p}-bg));
  box-shadow: 0 -12px 0 0 var(--${p}-band), 0 8px 0 0 var(--${p}-band); }
${R} .${p}-tabs.${p}-stuck { box-shadow: 0 -12px 0 0 var(--${p}-band), 0 8px 0 0 var(--${p}-band), 0 9px 0 0 var(--${p}-line); }
${R} .${p}-tab { -moz-appearance: none; appearance: none; flex: 1; margin: 0; min-width: 0; padding: 6px 8px; border: none; border-radius: 4px;
  background: transparent; color: inherit; font: inherit; cursor: pointer; }
${R} .${p}-tab-label { display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
${R} .${p}-tab:hover { background: var(--fill-quinary, rgba(127,127,127,.15)); }
${R} .${p}-tab:focus-visible { outline: 2px solid var(--${p}-accent); outline-offset: -2px; }
${R} .${p}-tab-on { background: var(--${p}-bg); font-weight: 600; box-shadow: var(--${p}-shadow-raise); }
${R} .${p}-tab-dirty .${p}-tab-label::after { content: ""; display: inline-block; width: 6px; height: 6px; margin-inline-start: 5px;
  vertical-align: middle; border-radius: 50%; background: var(--${p}-unsaved); }
${R} .${p}-panel[hidden] { display: none; }
${R} .${p}-tab-intro { margin: 0 4px 10px; }
${R} .${p}-page-reset { display: flex; justify-content: flex-end; margin: 4px 2px 10px; }

/* ---- Notices and the warning below the tabs --------------------------------- */
${R} .${p}-notice { margin: 4px 0 8px; padding: 6px 8px; border-radius: 6px; line-height: 1.4;
  background: color-mix(in srgb, var(--${p}-accent) 10%, transparent);
  border: 1px solid color-mix(in srgb, var(--${p}-accent) 30%, transparent); }
${R} .${p}-notice-top { margin: 0 0 12px; }
${R} .${p}-notice .${p}-notice-check, ${R} .${p}-notice-check { margin-top: 6px; }
${R} .${p}-warning { position: relative; margin: 0 0 12px; padding: 8px 36px 8px 12px; border-radius: 6px; line-height: 1.4;
  background: color-mix(in srgb, var(--${p}-danger) 10%, transparent);
  border: 1px solid color-mix(in srgb, var(--${p}-danger) 35%, transparent); }
${R} .${p}-warning-text > p { margin: 0 0 6px; }
${R} .${p}-warning-text > p:last-child { margin-bottom: 0; }
${R} .${p}-warning-actions { margin: 6px 0 0; }
/* Close or clear: a flat × (icon 14–16 px, muted, tinted on hover) */
${R} .${p}-warning-close { -moz-appearance: none; appearance: none; position: absolute; top: 6px; right: 6px; display: inline-flex;
  align-items: center; justify-content: center; width: 24px; height: 24px; margin: 0; padding: 0; border: 0; border-radius: 5px;
  background: transparent; color: var(--${p}-muted); cursor: default; }
${R} .${p}-warning-close:hover { background: color-mix(in srgb, var(--${p}-danger) 14%, transparent); color: inherit; }
${R} .${p}-warning-close:focus-visible { outline: 2px solid var(--${p}-accent); outline-offset: -1px; }

/* ---- Cards ------------------------------------------------------------------ */
/* Framed all around, radius 6 (sections in Zotero's settings); head in a light gray with title, “i”, ↺ and switch
   and one line of description; rows with lines across the width */
${R} .${p}-card { position: relative; margin-bottom: 12px; border-radius: 6px; border: 1px solid var(--${p}-line);
  background: var(--${p}-bg); overflow: hidden; }
${R} .${p}-card-head { padding: 7px var(--${p}-pad); background: var(--${p}-head); }
${R} .${p}-card-title { display: flex; align-items: center; gap: 6px; height: 20px; }
${R} .${p}-card-title h3 { margin: 0; font-size: calc(13px * var(--${p}-fs, 1)); font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
${R} .${p}-card-title .${p}-title-gap { flex: 1; }
${R} .${p}-card-title .${p}-switch { margin-inline-start: 0; }
${R} .${p}-card-desc { margin-top: 0; color: var(--${p}-muted); font-size: calc(12px * var(--${p}-fs, 1)); line-height: 1.3; }
${R} .${p}-card-body { padding: 0 var(--${p}-pad) 2px; }
${R} .${p}-card-body[hidden] { display: none; }
/* A card that is off: only head and description, the title muted */
${R} .${p}-card-off .${p}-card-title h3 { color: var(--${p}-muted); }
/* Rows: every element of the body (and of boxes) except hints */
${R} .${p}-card-body > :not(.${p}-hint):not(.${p}-box):not(.${p}-notice):not(.${p}-norow),
${R} .${p}-box > :not(.${p}-hint):not(.${p}-notice),
${R} .${p}-hint-row {
  margin: 0 calc(-1 * var(--${p}-pad)); padding: 6px var(--${p}-pad); border-top: 1px solid var(--${p}-line); box-sizing: border-box; }
${R} .${p}-box { display: block; margin: 0; padding: 0; }
${R} .${p}-optrow { display: block; }
${R} .${p}-optrow > checkbox, ${R} .${p}-optrow > button, ${R} .${p}-optrow > menulist { margin: 0; }
/* A hint explains the row above it */
${R} .${p}-card-body > .${p}-hint:not(.${p}-hint-row), ${R} .${p}-box > .${p}-hint:not(.${p}-hint-row) { margin: -3px 0 0; padding-bottom: 6px; }
${R} .${p}-card .${p}-bar { flex-wrap: wrap; }
${R} .${p}-card-body .${p}-notice { margin: 6px 0; }
/* Same left edge for everything in a card: text, checkboxes, menus, buttons */
${R} .${p}-card checkbox { margin-inline: 0; }
/* Several bars that belong together: one row, no line between them */
${R} .${p}-stack { display: flex; flex-direction: column; gap: 6px; }
${R} .${p}-stack > .${p}-bar { margin: 0; padding: 0; border: 0; }
/* Options that belong together: one row, 2 px apart, no lines between them */
${R} .${p}-checks { display: flex; flex-direction: column; align-items: flex-start; gap: 2px; }
${R} .${p}-checks > * { margin: 0; }
${R} .${p}-checks > .${p}-hint { margin: -2px 0 2px; padding-inline-start: 22px; }
${R} .${p}-check-info { display: inline-flex; align-items: center; gap: 4px; }
${R} .${p}-check-info > checkbox { margin: 0; }
/* A part of a card: rows separated by space, not by lines */
${R} .${p}-subsec { display: flex; flex-direction: column; gap: 6px; }
${R} .${p}-subhead-row { display: flex; align-items: center; gap: 6px; }
${R} .${p}-subhead { margin: 0; font-size: 1em; font-weight: 600; }
${R} .${p}-subsec > .${p}-hint { margin: -3px 0 0; }
/* A text of several paragraphs: one row */
${R} .${p}-prose > p { margin: 0 0 6px; }
${R} .${p}-prose > :last-child { margin-bottom: 0; }
${R} .${p}-about-text { margin: 0 0 6px; line-height: 1.5; }
${R} .${p}-card-body > .${p}-hint.${p}-about-meta:not(.${p}-hint-row) { margin-top: 2px; }
${R} .${p}-credits { margin: 4px 0 0; padding-inline-start: 20px; line-height: 1.6; list-style: none; }
${R} .${p}-credits > li { margin: 2px 0; }
${R} .${p}-credits a { color: var(--${p}-accent); cursor: pointer; }

/* ↺ of a card: 20 × 20, only visible while a setting of the card differs from its default */
${R} .${p}-card-reset { -moz-appearance: none; appearance: none; flex: none; display: inline-flex; align-items: center; justify-content: center;
  width: 20px; height: 20px; margin: 0; padding: 0; border: 1px solid transparent; border-radius: 5px; background: transparent;
  color: var(--${p}-muted); cursor: pointer; }
${R} .${p}-card-reset:hover { color: var(--${p}-accent); border-color: var(--${p}-border); background: var(--${p}-bg); }
${R} .${p}-card-reset:focus-visible { outline: 2px solid var(--${p}-accent); outline-offset: -2px; }
${R} .${p}-card-reset[hidden] { display: inline-flex; visibility: hidden; }

/* ---- Controls ---------------------------------------------------------------- */
/* Label left, control right-aligned with one width for all menus (settings of the operating systems) */
${R} .${p}-field { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 4px 12px; --${p}-ctl: 220px; }
${R} .${p}-field-label { display: inline-flex; align-items: center; gap: 6px; min-width: 0; }
${R} .${p}-field > menulist, ${R} .${p}-field > .${p}-slot { justify-self: end; width: var(--${p}-ctl); max-width: 100%; margin: 0; min-width: 0; }
${R} .${p}-field > .${p}-slot > menulist { width: 100%; margin: 0; min-width: 0; }
${R} .${p}-field > .${p}-stepper, ${R} .${p}-field > input, ${R} .${p}-field > .${p}-segs { justify-self: end; margin: 0; }
${R} .${p}-inline { display: flex; align-items: center; justify-content: flex-end; gap: 6px; min-width: 0; }
${R} .${p}-inline > menulist { width: var(--${p}-ctl); min-width: 0; margin: 0; }
${R} .${p}-inline > button { margin: 0; }
${R} .${p}-group { display: inline-flex; flex: none; flex-wrap: nowrap; align-items: center; gap: 6px; }
${R} .${p}-group > button { margin: 0; }
/* Segments: two to four short values; 1 px between them, the chosen one in the accent color */
${R} .${p}-segs { display: inline-flex; flex-wrap: wrap; border: 1px solid var(--${p}-border); border-radius: 6px; overflow: hidden; }
${R} .${p}-seg { -moz-appearance: none; appearance: none; border: none; margin: 0; min-width: 0; padding: 2px 8px; font: inherit; font-size: calc(12.5px * var(--${p}-fs, 1));
  line-height: calc(16px * var(--${p}-fs, 1)); background: transparent; color: inherit; cursor: pointer; }
${R} .${p}-seg + .${p}-seg { border-inline-start: 1px solid var(--${p}-border); }
${R} .${p}-seg:hover:not(.${p}-seg-on) { background: var(--fill-quinary, rgba(127,127,127,.15)); }
${R} .${p}-seg-on { background: var(--${p}-accent); color: var(--${p}-on-accent); }
${R} .${p}-seg:focus-visible { outline: 2px solid var(--${p}-accent); outline-offset: -2px; }
/* Number with − and +: one framed control in the colors of the cards */
${R} .${p}-stepper { display: inline-flex; align-items: stretch; height: 24px; box-sizing: border-box; border-radius: 5px; overflow: hidden;
  border: 1px solid var(--${p}-line); background: var(--${p}-bg); }
${R} .${p}-stepper:focus-within { outline: 2px solid var(--${p}-accent); outline-offset: 1px; }
${R} .${p}-step-btn { -moz-appearance: none; appearance: none; display: inline-flex; align-items: center; justify-content: center;
  width: 24px; min-width: 0; height: auto; min-height: 0; margin: 0; padding: 0; border: none; border-radius: 0;
  background: var(--${p}-head); color: inherit; cursor: pointer; }
${R} .${p}-step-btn:hover:not(:disabled) { background: color-mix(in srgb, var(--fill-primary, #000) 8%, var(--${p}-bg)); }
${R} .${p}-step-btn:disabled { color: var(--${p}-muted); opacity: .45; cursor: default; }
${R} .${p}-step-val { -moz-appearance: textfield; appearance: textfield; width: 4ch; height: auto; min-height: 0; margin: 0; padding: 0 4px;
  line-height: calc(22px * var(--${p}-fs, 1)); border: none; border-radius: 0; box-sizing: content-box;
  border-inline: 1px solid var(--${p}-line); text-align: center; font: inherit; font-variant-numeric: tabular-nums; background: transparent; color: inherit; outline: none; }
/* Slider with number field and unit: track 4 px, handle 14 px in the accent color */
${R} .${p}-rangepair { display: flex; align-items: center; gap: 8px; justify-self: stretch; min-width: 0; }
${R} .${p}-field > .${p}-rangepair { justify-self: end; width: 340px; max-width: 100%; }
${R} .${p}-range-end { flex: none; display: inline-flex; align-items: center; gap: 4px; }
${R} .${p}-range-unit { color: var(--${p}-muted); font-size: calc(11.5px * var(--${p}-fs, 1)); min-width: 2ch; }
${R} .${p}-range { position: relative; flex: 1; min-width: 140px; height: 20px; }
${R} .${p}-range-track, ${R} .${p}-range-fill { position: absolute; top: 50%; height: 4px; margin-top: -2px; border-radius: 2px; }
${R} .${p}-range-track { left: 0; right: 0; background: var(--${p}-line); }
/* The track is filled up to the handle in the accent color; the handle is a light knob with a thin line and a small
   shadow (design system, Controls → Slider, kit 1.4.0) */
${R} .${p}-range-fill { background: var(--${p}-accent); }
${R} .${p}-range-input { -moz-appearance: none; appearance: none; position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; padding: 0;
  background: transparent; }
${R} .${p}-range-input::-moz-range-track { background: transparent; border: 0; }
${R} .${p}-range-input::-moz-range-progress { background: transparent; }
${R} .${p}-range-input::-moz-range-thumb { pointer-events: auto; width: 14px; height: 14px; box-sizing: border-box; border-radius: 50%;
  border: 1px solid var(--${p}-border); background: var(--${p}-raise); box-shadow: var(--${p}-shadow-knob); cursor: grab; }
${R} .${p}-range-input::-webkit-slider-runnable-track { background: transparent; border: 0; height: 100%; }
${R} .${p}-range-input::-webkit-slider-thumb { -webkit-appearance: none; width: 14px; height: 14px; margin-top: 3px; box-sizing: border-box;
  border-radius: 50%; border: 1px solid var(--${p}-border); background: var(--${p}-raise); box-shadow: var(--${p}-shadow-knob); cursor: grab; }
${R} .${p}-range-input:focus-visible { outline: none; }
${R} .${p}-range-input:focus-visible::-moz-range-thumb { outline: 2px solid var(--${p}-accent); outline-offset: 1px; }
${R} .${p}-range-input:focus-visible::-webkit-slider-thumb { outline: 2px solid var(--${p}-accent); outline-offset: 1px; }
/* On/off switch in the head of a card: light gray track and white knob when off, accent color when on */
${R} .${p}-switch { -moz-appearance: none; appearance: none; position: relative; flex: none; margin: 0; margin-inline-start: auto;
  width: 30px; height: 17px; padding: 0; border-radius: var(--${p}-radius-pill); box-sizing: border-box; cursor: pointer;
  border: 1px solid var(--${p}-line); background: color-mix(in srgb, var(--fill-primary, #000) 10%, var(--${p}-bg));
  transition: background-color var(--${p}-dur) ease; }
${R} .${p}-switch:hover { background: color-mix(in srgb, var(--fill-primary, #000) 16%, var(--${p}-bg)); }
${R} .${p}-switch-knob { position: absolute; top: 1px; inset-inline-start: 1px; width: 13px; height: 13px; border-radius: 50%;
  background: var(--${p}-on-accent); box-shadow: var(--${p}-shadow-knob); transition: inset-inline-start var(--${p}-dur) ease; }
${R} .${p}-switch[aria-checked="true"] { background: var(--${p}-accent); border-color: var(--${p}-accent); }
${R} .${p}-switch[aria-checked="true"]:hover { filter: brightness(.92); }
${R} .${p}-switch[aria-checked="true"] .${p}-switch-knob { inset-inline-start: 14px; }
${R} .${p}-switch:focus-visible { outline: 2px solid var(--${p}-accent); outline-offset: 2px; }
/* Small, quiet “i”; stronger on hover and focus */
${R} .${p}-info { position: relative; display: inline-flex; align-items: center; justify-content: center; width: 13px; height: 13px; flex: none;
  box-sizing: border-box; border-radius: 50%; border: 1px solid currentColor; color: var(--${p}-muted);
  font: italic 700 calc(8.5px * var(--${p}-fs, 1))/1 Georgia, serif; cursor: help; user-select: none; }
${R} .${p}-info:hover, ${R} .${p}-info:focus { color: var(--${p}-accent); outline: none; }
${R} .${p}-info:focus-visible { outline: 2px solid var(--${p}-accent); outline-offset: 1px; }
${R} .${p}-info-pop { display: none; position: fixed; z-index: 1000; width: 330px; padding: 10px 12px;
  border-radius: 6px; background: var(--${p}-raise); color: var(--fill-primary, CanvasText); border: 1px solid var(--${p}-border);
  box-shadow: var(--${p}-shadow-float); font: calc(12px * var(--${p}-fs, 1))/1.45 system-ui, -apple-system, "Segoe UI", sans-serif; font-style: normal; font-weight: normal;
  cursor: default; white-space: normal; text-align: left; }
${R} .${p}-info:hover .${p}-info-pop, ${R} .${p}-info:focus .${p}-info-pop { display: block; }
${R} .${p}-info-par { display: block; white-space: pre-line; }
${R} .${p}-info-par + .${p}-info-par { margin-top: 7px; }
${R} .${p}-icon-btn { -moz-appearance: none; appearance: none; display: inline-flex; align-items: center; justify-content: center;
  width: 24px; height: 24px; padding: 0; border: none; border-radius: 5px; background: transparent; color: var(--${p}-muted); font: inherit; line-height: 1; }
${R} .${p}-icon-btn:hover:not(:disabled) { background: var(--${p}-border); color: inherit; }
${R} .${p}-icon-btn:disabled { opacity: .3; }
${R} .${p}-icon-btn:focus-visible { outline: 2px solid var(--${p}-accent); outline-offset: -1px; }
/* + and × in a list row (add below, delete): like the close button, 20 × 20 px, icon 14 px with 1.5 px lines */
${R} .${p}-row-btn { -moz-appearance: none; appearance: none; display: inline-flex; align-items: center; justify-content: center; flex: none;
  width: 20px; height: 20px; min-width: 0; margin: 0; padding: 0; border: none; border-radius: 5px; background: transparent;
  color: var(--${p}-muted); font: inherit; line-height: 1; cursor: default; }
${R} .${p}-row-btn > svg { width: 14px; height: 14px; }
${R} .${p}-row-btn:hover:not(:disabled) { background: color-mix(in srgb, var(--${p}-muted) 16%, transparent); color: var(--fill-primary, CanvasText); }
${R} .${p}-row-btn:focus-visible { outline: 2px solid var(--${p}-accent); outline-offset: -1px; }
${R} .${p}-row-btn:disabled { opacity: .3; }


/* ---- About: “More plugins” ------------------------------------------------------- */
/* One tile per plugin of the family: logo, name, one line, three points and a button; a plugin that is not published
   yet is grayed out (design system “Better for Zotero”, “More plugins”) */
${R} .${p}-fam { display: flex; flex-direction: column; gap: 8px; padding-block: 10px; }
${R} .${p}-fam-item { display: grid; grid-template-columns: 44px minmax(0, 1fr) auto; align-items: center; gap: 4px 14px;
  padding: 10px 12px; border-radius: 6px; border: 1px solid var(--${p}-line); background: var(--${p}-head); }
${R} .${p}-fam-logo { width: 44px; height: 44px; align-self: start; }
${R} .${p}-fam-main { min-width: 0; }
${R} .${p}-fam-head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
${R} .${p}-fam-name { font-size: calc(13.5px * var(--${p}-fs, 1)); font-weight: 700; }
${R} .${p}-fam-badge { font-size: calc(10.5px * var(--${p}-fs, 1)); font-weight: 600; padding: 0 7px; border-radius: var(--${p}-radius-pill); line-height: calc(16px * var(--${p}-fs, 1)); white-space: nowrap;
  color: var(--${p}-muted); border: 1px solid var(--${p}-line); background: var(--${p}-bg); }
${R} .${p}-fam-badge[hidden] { display: none; }
${R} .${p}-fam-tag { margin-top: 2px; line-height: 1.4; }
${R} .${p}-fam-points { margin: 4px 0 0; padding-inline-start: 16px; color: var(--${p}-muted); font-size: calc(12px * var(--${p}-fs, 1)); line-height: 1.45; }
${R} .${p}-fam-act { align-self: center; }
${R} .${p}-fam-soon .${p}-fam-logo { filter: grayscale(1); opacity: .55; }
${R} .${p}-fam-soon .${p}-fam-name, ${R} .${p}-fam-soon .${p}-fam-tag { color: var(--${p}-muted); }
${R} .${p}-fam-soon .${p}-fam-points { opacity: .75; }
@media (max-width: 560px) { ${R} .${p}-fam-item { grid-template-columns: 44px minmax(0, 1fr); }
  ${R} .${p}-fam-act { grid-column: 2; justify-self: start; } }

/* ---- Jump to a card: it lights up once and fades (2.6 s, no movement) ------------ */
/* The card that the preview leads to lights up once and fades (2.6 s, no movement, also with reduced motion) */
${R} .${p}-card.${p}-flash { animation: ${p}-flash 2.6s ease-out forwards; }
@keyframes ${p}-flash { 0%, 15% { box-shadow: 0 0 0 2px var(--${p}-accent); } 100% { box-shadow: 0 0 0 2px transparent; } }
${R} .${p}-card.${p}-flash > .${p}-card-head { animation: ${p}-flash-head 2.6s ease-out forwards; }
@keyframes ${p}-flash-head { 0%, 15% { background-color: color-mix(in srgb, var(--${p}-accent) 14%, var(--${p}-head)); } 100% { background-color: var(--${p}-head); } }
`;
  },

  /** The thin check mark of Windows' menus and Zotero's radio dot, both in the text color. */
  CHECK: "M3.5 8.25l3 3 6-6.5",

  menuIcon(doc, kind) {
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
      const path = doc.createElementNS(NS, "path");
      path.setAttribute("d", this.CHECK);
      path.setAttribute("fill", "none");
      path.setAttribute("stroke", "currentColor");
      path.setAttribute("stroke-width", "1.1");
      path.setAttribute("stroke-linecap", "round");
      path.setAttribute("stroke-linejoin", "round");
      svg.append(path);
    }
    return svg;
  },

  /**
   * Own menus in the style of Zotero's context menu. Classes: .<p>-menu
   * (popup), .<p>-mi (item), .<p>-mi-icon (16 px slot), .<p>-mi-label,
   * .<p>-mi-accel, .<p>-msep (separator), .<p>-mcaption (heading).
   */
  menuCSS() {
    const p = FamilyHost.KIT_PREFIX;
    return `
.${p}-menu { box-sizing: border-box; padding: 4px; border-radius: 8px; font: menu; color: MenuText; color: var(--fill-primary, MenuText);
  background: #ededed; border: 1px solid rgba(0,0,0,.28); box-shadow: 0 8px 16px rgba(0,0,0,.14), 0 1px 3px rgba(0,0,0,.08); /* design-allow: values of Zotero's context menu (design system) */
  -moz-window-dragging: no-drag; }
@media (prefers-color-scheme: dark) {
  .${p}-menu { background: #2c2c2c; border-color: rgba(255,255,255,.16); } /* design-allow: values of Zotero's context menu (design system) */
}
.${p}-mi { appearance: none; -moz-appearance: none; display: flex; align-items: center; gap: 8px; width: 100%; box-sizing: border-box;
  min-height: 21px; margin: 0; padding: 2px 9px; border: 0; border-radius: 4px; background: transparent; color: inherit; font: inherit;
  line-height: calc(17px * var(--${p}-fs, 1)); text-align: start; white-space: nowrap; cursor: default; }
.${p}-mi:hover:not(:disabled), .${p}-mi:focus-visible { background-color: rgba(0,0,0,.06); background-color: -moz-menuhover; color: -moz-menuhovertext; outline: none; } /* design-allow: values of Zotero's context menu (design system) */
@media (prefers-color-scheme: dark) {
  .${p}-mi:hover:not(:disabled), .${p}-mi:focus-visible { background-color: rgba(255,255,255,.08); background-color: -moz-menuhover; } /* design-allow: values of Zotero's context menu (design system) */
}
.${p}-mi:disabled { color: GrayText; }
.${p}-mi-icon { flex: none; display: flex; align-items: center; justify-content: center; width: 16px; height: 16px; color: inherit; }
.${p}-mi-icon > svg { display: block; }
/* The check mark is lighter than the text, as in Windows' menus */
.${p}-mi-icon > svg > path[stroke] { opacity: .75; }
.${p}-mi-label { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.${p}-mi-accel { flex: none; margin-inline-start: 16px; color: var(--fill-secondary, GrayText); font-size: calc(11px * var(--${p}-fs, 1)); font-variant-numeric: tabular-nums; }
.${p}-msep { height: 1px; margin: 4px 10px; background: #dbdbdb; } /* design-allow: values of Zotero's context menu (design system) */
@media (prefers-color-scheme: dark) {
  .${p}-msep { background: rgba(255,255,255,.14); } /* design-allow: values of Zotero's context menu (design system) */
}
.${p}-mcaption { padding: 2px 9px; line-height: calc(17px * var(--${p}-fs, 1)); font-weight: 600; white-space: nowrap; }
`;
  },

  /**
   * Text shared by the family (kit/family-strings.json): key in the plugin's
   * language, else English. {plugin} is the plugin's name.
   */
  text(lang, key, plugin) {
    const all = FamilyHost.FAMILY_STRINGS || {};
    const s = (all[lang] && all[lang][key]) ?? (all.en && all.en[key]);
    return typeof s === "string" ? s.replace(/\{plugin\}/g, plugin || "") : s;
  },
};
