/* Better Tabs – button with the open tabs and its list (roadmap O1, O2)
 *
 * A button in the style of Zotero's tabs with the number of open documents
 * and a hint of a menu. It opens a list of all tabs in their order, with
 * the groups as headings, and a search field (as in Zotero's “List All
 * Tabs”, which it replaces by default; Zotero's shortcut for that list
 * opens this one). Tabs can be marked with Ctrl/Cmd or Shift and then put
 * into a new or an existing group, or closed together.
 */

/* global Zotero, BetterTabs */

BetterTabs.Overview = class {
  constructor(bar) {
    this.bar = bar;
    this.SB = BetterTabs;
    this.panel = null;
    this.query = "";
    this.active = -1;
  }

  static get CSS() {
    return `
/* Tab overview button: in the color of Zotero's buttons (as the selected library tab), but flat; the
   shadow of the selected tab comes only while the pointer is over it. Click, focus and an open list or
   menu change nothing. Two parts with a line from top to bottom between them: the stack opens the
   actions, the number with the arrow opens the list. The gray box of a part on hover has the size of the
   tools in the list (26 px, at most the height of the tabs less 2 px) and the same distance to the top,
   the bottom and the line (--btabs-ov-inset). */
.btabs-ov { --btabs-ov-box: min(26px, calc(var(--btabs-h) - 2px)); --btabs-ov-inset: calc((var(--btabs-h) - var(--btabs-ov-box)) / 2);
  position: relative; flex: none; display: inline-flex; align-items: center; box-sizing: border-box; height: var(--btabs-h);
  margin: 0 2px; padding: 0 var(--btabs-ov-inset); border-radius: 5px;
  font: inherit; font-weight: 400; line-height: 1; font-variant-numeric: tabular-nums; color: var(--fill-secondary);
  background: transparent; box-shadow: none; transition: background-color .1s ease-out; -moz-window-dragging: no-drag; }
/* Like a tab: the color of the tab bar, gray under the pointer, white with the shadow of the selected tab while
   its list or menu is open (or the field has the cursor) */
.btabs-ov.btabs-ov-on, .btabs-ovs-open.btabs-ov-on, .btabs-ovs-open.btabs-ovs-active {
  background: var(--material-button); box-shadow: var(--btabs-sel, 0 0 0 .5px rgba(0,0,0,.05), 0 .5px 2.5px rgba(0,0,0,.3)); }
.btabs-ov-part { appearance: none; -moz-appearance: none; flex: none; display: inline-flex; align-items: center; justify-content: center; gap: 4px;
  box-sizing: border-box; height: var(--btabs-ov-box); min-width: 26px; margin: 0; padding: 0; border: 0; border-radius: 5px;
  font: inherit; color: inherit; background: transparent; box-shadow: none; cursor: default; }
.btabs-ov-part.btabs-ov-actions { width: 26px; }
.btabs-ov-part.btabs-ov-list { padding: 0 6px; }
.btabs-ov-part:hover { background: var(--fill-quinary, rgba(0,0,0,.07)); }
.btabs-ov-part:focus { outline: none; }
.btabs-ov-part:focus-visible { outline: 2px solid var(--color-accent, var(--accent-blue, #4072e5)); outline-offset: -1px; }
/* The line between the parts: from top to bottom as the line between field and button */
.btabs-ov-sep { flex: none; align-self: stretch; width: 1px; margin: 0 var(--btabs-ov-inset); background: var(--fill-quarternary, rgba(0,0,0,.15)); }
.btabs-ovp:focus { outline: none; }
.btabs-ov .btabs-ov-count { display: block; min-width: 1ch; text-align: center; }
/* Stack in the color of the library icon (setting “Color of the icons”) */
.btabs-ov .btabs-ov-stack, .btabs-ovp-tool .btabs-ov-stack { color: var(--btabs-icon-color, var(--color-accent, var(--accent-blue, #4072e5))); }
/* A filter hides tabs: a dot on the button */
.btabs-filtering .btabs-ov::after { content: ""; position: absolute; top: 2px; inset-inline-end: 2px; width: 6px; height: 6px; border-radius: 50%;
  background: var(--btabs-accent); box-shadow: 0 0 0 1.5px var(--material-button); }
.btabs-ov svg { display: block; flex: none; }
.btabs-ov-start { margin-inline-end: 6px; }
/* The list, in the style of Zotero's “List All Tabs” */
.btabs-ovp { position: fixed; z-index: 2147483645; box-sizing: border-box; display: flex; flex-direction: column; gap: 6px; width: 380px; padding: 8px;
  max-height: calc(100vh - 16px); border-radius: 8px; overflow: visible; font: menu; color: var(--fill-primary, MenuText);
  background-color: Canvas; background-image: linear-gradient(var(--material-sidepane, Canvas), var(--material-sidepane, Canvas));
  border: var(--material-border-quarternary, 1px solid rgba(127,127,127,.35)); box-shadow: var(--btabs-shadow-float); -moz-window-dragging: no-drag; }
/* Search field: magnifier and text inside one rounded frame; the text field itself has no look of its
   own (no-native, no border, no background), so it blends into the frame as the name field of a group tab.
   The frame shows the focus ring in Zotero's accent color. */
.btabs-ovp-search { flex: none; display: flex; align-items: center; gap: 5px; box-sizing: border-box; height: 26px; margin: 0; padding: 0 8px 0 7px;
  border-radius: 5px; border: 0; cursor: text; color: var(--fill-primary, FieldText);
  background: var(--material-background, Field); box-shadow: 0 0 0 1px var(--fill-quarternary, rgba(0,0,0,.2)); }
/* Zotero's --color-focus-border is white on Windows (inner part of its two-part ring): the frame takes the accent color */
.btabs-ovp-search:focus-within, .btabs-ovp-search.btabs-focus { outline: none;
  box-shadow: 0 0 0 2px var(--color-accent, var(--accent-blue, #4072e5)); }
.btabs-ovp-search > svg { flex: none; display: block; color: var(--fill-secondary, GrayText); }
/* Magnifier with a small arrow: the menu of the search scope (as in Zotero's search field, without a separator).
   On hover a gray box with the same distance to the left edge as to the top and bottom edge of the field
   (search field of the list: 26 px high, box 20 px, 3 px all around) */
.btabs-scope { appearance: none; -moz-appearance: none; flex: none; display: flex; align-items: center; justify-content: center; gap: 1px;
  box-sizing: border-box; height: 20px; margin: 0; margin-inline-start: -4px; padding: 0 4px;
  border: 0; border-radius: 4px; background: transparent; color: var(--fill-secondary, GrayText); cursor: default; }
.btabs-scope:hover { background: var(--fill-quinary, rgba(0,0,0,.07)); color: var(--fill-primary); }
.btabs-scope > svg { display: block; flex: none; }
.btabs-ovp-row.btabs-hit { box-shadow: inset 0 0 0 1.5px var(--btabs-accent, #027b6f); }
#btabs-ov-filter, #btabs-ov-filter:focus, #btabs-ov-filter:focus-visible, #btabs-ov-filter:hover {
  -moz-appearance: none !important; appearance: none !important; flex: 1; min-width: 0; height: 100%; box-sizing: border-box;
  margin: 0 !important; padding: 0 !important; border: 0 !important; border-radius: 0 !important; outline: none !important; box-shadow: none !important;
  background: transparent !important; color: inherit; font: inherit; }
#btabs-ov-filter::placeholder { color: var(--fill-secondary, GrayText); opacity: 1; }
/* O6: search field pulled out of the button; both form one element in the height of the tabs */
.btabs-ovs { position: relative; flex: none; display: flex; align-items: center; margin: 0 2px; border-radius: 5px; -moz-window-dragging: no-drag; }
.btabs-ovs > .btabs-ov { margin: 0; }
.btabs-ovs.btabs-ovs-start { margin-inline-end: 6px; }
/* Field and button pulled apart: one element in the look of the button alone (shadow only on hover).
   The cursor in the field changes nothing. */
.btabs-ovs-open { background: transparent; box-shadow: none; transition: background-color .1s ease-out; }
.btabs-ovs-open:not(.btabs-ov-on):not(.btabs-ovs-active):hover { background: var(--fill-quinary, rgba(0,0,0,.05)); }
.btabs-ovs-open > .btabs-ov, .btabs-ovs-open > .btabs-ov:hover { background: transparent; box-shadow: none; }
/* While the list lies over it */
.btabs-ovs-covered { visibility: hidden; }
.btabs-ovs { --btabs-ov-box: min(26px, calc(var(--btabs-h) - 2px)); --btabs-ov-inset: calc((var(--btabs-h) - var(--btabs-ov-box)) / 2); }
.btabs-ovs-field { flex: none; display: flex; align-items: center; gap: 5px; box-sizing: border-box; height: var(--btabs-h); min-width: 0;
  padding: 0; padding-inline: var(--btabs-ov-inset) 6px; cursor: text; color: var(--fill-primary, FieldText); }
/* The magnifier in the field of the tab bar: its gray box has the height and inset of the parts of the button */
.btabs-ovs-field > .btabs-scope { height: var(--btabs-ov-box); margin: 0; border-radius: 5px; }
.btabs-ovs-field.btabs-ovs-collapsed { width: 0 !important; min-width: 0 !important; padding-inline: 0; border-inline-width: 0 !important; overflow: hidden; }
/* Snapping out and in is animated; following the pointer is not */
.btabs-ovs-anim > .btabs-ovs-field { transition: width .15s ease-out, padding .15s ease-out; }
.btabs-ovs-field > svg { flex: none; display: block; color: var(--fill-secondary, GrayText); }
.btabs-ovs-open:not(.btabs-ovs-start) > .btabs-ovs-field { border-inline-end: 1px solid var(--fill-quarternary, rgba(0,0,0,.15)); }
.btabs-ovs-open.btabs-ovs-start > .btabs-ovs-field { border-inline-start: 1px solid var(--fill-quarternary, rgba(0,0,0,.15)); }
.btabs-ovs-input, .btabs-ovs-input:focus, .btabs-ovs-input:focus-visible, .btabs-ovs-input:hover {
  -moz-appearance: none !important; appearance: none !important; flex: 1; min-width: 0; height: 100%; box-sizing: border-box;
  margin: 0 !important; padding: 0 !important; border: 0 !important; border-radius: 0 !important; outline: none !important; box-shadow: none !important;
  background: transparent !important; color: inherit; font: inherit; }
.btabs-ovs-input::placeholder, .btabs-ovs-ph { color: var(--fill-secondary, GrayText); opacity: 1; }
.btabs-ovs-ph { flex: 1; min-width: 0; overflow: hidden; white-space: nowrap; }
/* Grip on the free edge: drag to pull the field out, to change its width, or to push it back into the button */
.btabs-ovs-grip { position: absolute; top: 0; bottom: 0; inset-inline-start: -5px; width: 8px; cursor: ew-resize; z-index: 6; -moz-window-dragging: no-drag; }
.btabs-ovs-start > .btabs-ovs-grip { inset-inline-start: auto; inset-inline-end: -5px; }
/* The list opened from the field lies over it, from the outer edge of the field to the outer edge of the button */
.btabs-ovp-inline { }
/* It grows out of the field and shrinks back into it */
.btabs-ovp-inline.btabs-ovp-anim { transition: width .16s ease-out, left .16s ease-out; }
.btabs-ovp-inline > .btabs-ovp-list, .btabs-ovp-inline > .btabs-ovp-foot { transition: opacity .16s ease-out; }
.btabs-ovp-enter > .btabs-ovp-list, .btabs-ovp-enter > .btabs-ovp-foot { opacity: 0; }
.btabs-ovp-leave { pointer-events: none; }
.btabs-ovp-leave > .btabs-ovp-list, .btabs-ovp-leave > .btabs-ovp-foot { display: none; }
.btabs-ovp-leave .btabs-ovp-top > :not(.btabs-ovp-search) { opacity: 0; transition: opacity .1s ease-out; }
/* Without animations (class of the window, set by the tab bar) */
:root.btabs-still .btabs-ovs-anim > .btabs-ovs-field, :root.btabs-still .btabs-ovp-inline.btabs-ovp-anim, :root.btabs-still .btabs-ovp-inline > .btabs-ovp-list,
:root.btabs-still .btabs-ovp-inline > .btabs-ovp-foot { transition: none !important; }
.btabs-ovp-tool.btabs-ovp-count { width: auto; min-width: 26px; gap: 4px; padding: 0 6px; font-variant-numeric: tabular-nums; }
.btabs-ovp-count svg { display: block; flex: none; }
.btabs-ovp-grip { position: absolute; top: 8px; bottom: 8px; width: 7px; cursor: ew-resize; z-index: 4; }
.btabs-ovp-grip.btabs-grip-start { inset-inline-start: -3px; }
.btabs-ovp-grip.btabs-grip-end { inset-inline-end: -3px; }
.btabs-ovp-top { flex: none; display: flex; align-items: center; gap: 4px; }
.btabs-ovp-top > .btabs-ovp-search { flex: 1; min-width: 0; margin-inline-end: 4px; }
.btabs-ovp-tool { appearance: none; -moz-appearance: none; flex: none; display: flex; align-items: center; justify-content: center; width: 26px; height: 26px;
  margin: 0; padding: 0; border: 0; border-radius: 5px; background: transparent; color: var(--fill-secondary, GrayText); position: relative; }
.btabs-ovp-tool:hover { background: var(--fill-quinary, rgba(0,0,0,.07)); color: var(--fill-primary); }
.btabs-ovp-tool.btabs-on { background: var(--fill-quarternary, rgba(0,0,0,.12)); color: var(--fill-primary); }
.btabs-ovp-tool.btabs-active-filter::after { content: ""; position: absolute; top: 3px; inset-inline-end: 3px; width: 6px; height: 6px; border-radius: 50%;
  background: var(--btabs-accent, var(--color-accent, var(--accent-blue, #4072e5))); box-shadow: 0 0 0 1.5px var(--material-sidepane, Canvas); }
.btabs-ovp-tool:focus-visible { outline: 2px solid var(--color-accent, var(--accent-blue, #4072e5)); outline-offset: -2px; }
.btabs-ovp-menu { position: absolute; z-index: 3; min-width: 220px; max-width: 300px; overflow-y: auto; scrollbar-width: thin; }
.btabs-mi .btabs-ovp-dot { flex: none; }
.btabs-ovp-mhint { padding: 4px 9px 2px 33px; font-size: calc(11px * var(--btabs-fs, 1)); color: var(--fill-secondary, GrayText); white-space: normal; }
.btabs-ovp-mhint.btabs-ovp-mnote { padding-top: 0; margin-top: -2px; }
/* Tags and rankings: one line until opened, then indented below it */
.btabs-mi-expander .btabs-mi-chev { flex: none; margin-inline-start: 6px; color: var(--fill-secondary, GrayText); transform: rotate(-90deg); transition: transform .12s ease-out; }
.btabs-mi-expander[aria-expanded="true"] .btabs-mi-chev { transform: none; }
/* “Tag” opens beside the menu: the arrow points to the side it opens to */
.btabs-mi-side .btabs-mi-chev, .btabs-mi-side[aria-expanded="true"] .btabs-mi-chev { transform: rotate(90deg); }
.btabs-mi-side.btabs-mi-right .btabs-mi-chev { transform: rotate(-90deg); }
.btabs-ovp-flyout { min-width: 230px; }
.btabs-ovp-msub { padding-inline-start: 12px; }
.btabs-ovp-msearch { box-sizing: border-box; width: calc(100% - 18px); margin: 2px 9px 4px; padding: 2px 6px; height: 22px; font: inherit;
  border: 1px solid var(--fill-quarternary, rgba(0,0,0,.2)); border-radius: 4px; background: var(--material-background, #fff); color: inherit; outline: none; }
.btabs-ovp-msearch:focus { box-shadow: 0 0 0 1px var(--color-accent, var(--accent-blue, #4072e5)); border-color: var(--color-accent, var(--accent-blue, #4072e5)); }
.btabs-ovp-row.btabs-filtered-out, .btabs-ovp-group.btabs-filtered-out { opacity: .45; }
.btabs-ovp-savedhead { display: flex; align-items: center; gap: 6px; min-height: 22px; padding: 2px 8px; border-radius: 5px; font-weight: 600; cursor: default;
  color: var(--fill-secondary, GrayText); }
.btabs-ovp-savedhead:hover { background: var(--fill-quinary, rgba(0,0,0,.07)); }
.btabs-ovp-savedhead.btabs-collapsed .btabs-ovp-chev { transform: rotate(-90deg); }
.btabs-ovp-saved .btabs-ovp-savedicon { flex: none; color: var(--g); }
.btabs-ovp-saved:last-of-type { margin-bottom: 4px; }
.btabs-ovp-rename, .btabs-ovp-rename:focus { flex: 0 1 auto; min-width: 4em; margin: 0 !important; padding: 0 !important; border: 0 !important;
  outline: none !important; box-shadow: none !important; background: transparent !important; font: inherit; font-weight: 600; color: inherit; }
.btabs-ovp-hits { flex: none; pointer-events: none; color: var(--fill-secondary, GrayText); font-size: .9em; font-variant-numeric: tabular-nums; }
.btabs-ovp-list { flex: 1; min-height: 0; overflow-x: hidden; overflow-y: auto; scrollbar-width: thin; }
/* No scrollbar while the list grows out of the field */
.btabs-ovp-growing .btabs-ovp-list { overflow: hidden; }
.btabs-ovp-row { position: relative; display: flex; align-items: center; gap: 6px; min-height: 22px; padding: 2px 24px 2px 8px; border-radius: 5px; cursor: default; }
.btabs-ovp-row:hover, .btabs-ovp-row.btabs-active { background: var(--fill-quinary, rgba(0,0,0,.07)); }
.btabs-ovp-row:active { background: var(--fill-quarternary, rgba(0,0,0,.12)); }
.btabs-ovp-row.btabs-marked { background: color-mix(in srgb, var(--btabs-accent) 16%, transparent); }
.btabs-ovp-row.btabs-cur .btabs-ovp-title { font-weight: 600; }
.btabs-ovp-row.btabs-member { margin-inline-start: 12px; }
.btabs-ovp-row.btabs-member::after { content: ""; position: absolute; inset-inline-start: -7px; top: 2px; bottom: 2px; width: 2px; border-radius: 1px; background: var(--g); }
.btabs-ovp-row .tab-icon, .btabs-ovp-row > svg { flex: none; }
.btabs-ovp-text { flex: 1; min-width: 0; display: flex; align-items: baseline; gap: 6px; }
.btabs-ovp-title { flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.btabs-ovp-meta { flex: 1 1 0; min-width: 3em; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--fill-secondary, GrayText); font-size: .92em; }
.btabs-ovp-close { position: absolute; inset-inline-end: 4px; top: 50%; margin-top: -8px; width: 16px; height: 16px; border-radius: 3px; display: none;
  align-items: center; justify-content: center; color: var(--fill-secondary); }
.btabs-ovp-row:hover .btabs-ovp-close { display: flex; }
.btabs-ovp-close:hover { background: var(--fill-quarternary, rgba(0,0,0,.15)); color: var(--fill-primary); }
.btabs-ovp-group { display: flex; align-items: center; gap: 6px; min-height: 22px; margin-top: 4px; padding: 2px 8px; border-radius: 5px; font-weight: 600; cursor: default; }
.btabs-ovp-group:hover, .btabs-ovp-group.btabs-active { background: var(--fill-quinary, rgba(0,0,0,.07)); }
.btabs-ovp-dot { flex: none; width: 9px; height: 9px; border-radius: 2.5px; background: var(--g); }
.btabs-ovp-gname { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.btabs-ovp-gcount { color: var(--fill-secondary, GrayText); font-weight: 400; font-variant-numeric: tabular-nums; }
.btabs-ovp-chev { flex: none; color: var(--fill-secondary, GrayText); transition: transform .12s ease-out; }
.btabs-ovp-group.btabs-collapsed .btabs-ovp-chev { transform: rotate(-90deg); }
.btabs-ovp-empty { padding: 12px; color: var(--fill-secondary, GrayText); text-align: center; }
.btabs-ovp-foot { flex: none; display: flex; align-items: center; gap: 5px; padding-top: 6px; border-top: 1px solid var(--fill-quinary, rgba(0,0,0,.1)); }
.btabs-ovp-foot .btabs-ovp-sel { flex: 1; color: var(--fill-secondary, GrayText); font-size: .92em; }
.btabs-ovp-btn { appearance: none; -moz-appearance: none; margin: 0; padding: 1px 8px; min-height: 20px; font: inherit; color: inherit; border-radius: 4px;
  border: 1px solid var(--fill-quarternary, rgba(0,0,0,.25)); background: var(--material-button, ButtonFace); }
.btabs-ovp-btn:hover { background: var(--fill-quinary, rgba(0,0,0,.07)); }
`;
  }

  /**
   * The button with the number of open documents, in two parts: the stack
   * opens the menu with actions, the number with the arrow opens the list.
   * Hovering opens nothing.
   */
  button() {
    const bar = this.bar;
    const SB = this.SB;
    const b = bar.h("div", "btabs-ov");
    b.setAttribute("role", "group");
    b.setAttribute("aria-label", SB.S("ovTip"));
    const actions = bar.h("button", "btabs-ov-part btabs-ov-actions");
    actions.title = SB.S("ovActionsTip");
    actions.setAttribute("aria-label", SB.S("ovActionsTip"));
    actions.setAttribute("aria-haspopup", "menu");
    const stack = SB.Icons.make(bar.doc, "gStack", 16);
    stack.classList.add("btabs-ov-stack");
    actions.append(stack);
    actions.addEventListener("click", () => this.actionMenu(this.group && this.group.isConnected ? this.group : b));
    const list = bar.h("button", "btabs-ov-part btabs-ov-list");
    list.title = SB.S("ovListTip");
    list.setAttribute("aria-haspopup", "dialog");
    this.count = bar.h("span", "btabs-ov-count");
    list.append(this.count, SB.Icons.make(bar.doc, "chevron", 8));
    list.addEventListener("click", () => this.toggle());
    const sep = bar.h("span", "btabs-ov-sep");
    sep.setAttribute("aria-hidden", "true");
    b.append(actions, sep, list);
    b.addEventListener("mousedown", e => e.stopPropagation());
    b.addEventListener("dblclick", e => e.preventDefault());
    this.btn = b;
    this.listBtn = list;
    this.updateCount();
    return b;
  }

  /** The button (and the field pulled out of it) is white like a selected tab while its list or menu is open. */
  markOn(on) {
    for (const el of [this.btn, this.group]) {
      if (!el) {
        continue;
      }
      el.classList.toggle("btabs-ov-on", !!on);
      // No tooltip of the button over its own list or menu
      for (const x of [el, ...el.querySelectorAll("[title], [data-btabs-title]")]) {
        if (on && x.hasAttribute("title")) {
          x.dataset.btabsTitle = x.getAttribute("title");
          x.removeAttribute("title");
        }
        else if (!on && x.dataset.btabsTitle !== undefined) {
          x.setAttribute("title", x.dataset.btabsTitle);
          delete x.dataset.btabsTitle;
        }
      }
    }
  }

  updateCount() {
    if (!this.count) {
      return;
    }
    const n = this.bar.API.tabsForBar(this.bar.win).filter(t => !t.library).length;
    // A small joke for very many tabs
    this.count.textContent = n > 50 ? "xD" : String(n);
    this.listBtn && this.listBtn.setAttribute("aria-label", this.SB.S("ovListTip") + " (" + n + ")");
    if (this.countText) {
      this.countText.textContent = this.count.textContent;
    }
  }

  /**
   * O6 (advanced setting): the button with a search field pulled out of it.
   * Its free edge has a grip: dragging pulls the field out of the button
   * (with a snap to its smallest width), changes its width, or pushes it
   * back in (again with a snap). Typing opens the list from the field.
   */
  searchGroup(btn) {
    const bar = this.bar;
    const SB = this.SB;
    const start = SB.setting("overviewPosition") === "start";
    const open = SB.setting("overviewSearchOpen");
    const group = bar.h("div", "btabs-ovs" + (open ? " btabs-ovs-open" : "") + (start ? " btabs-ovs-start" : ""));
    // A div, not a label: a label passes its hover on to the first button inside (the magnifier would
    // turn gray whenever the pointer is anywhere over the field)
    const field = bar.h("div", "btabs-ovs-field");
    field.style.width = SB.setting("overviewSearchWidth") + "px";
    field.classList.toggle("btabs-ovs-collapsed", !open);
    const input = bar.h("input", "btabs-ovs-input");
    input.disabled = !open;
    input.type = "text";
    input.spellcheck = false;
    input.setAttribute("no-native", "true");
    input.placeholder = this.scopeLabel();
    input.setAttribute("aria-label", SB.S("ovSearch"));
    // The magnifier opens only the menu of the search scope (the list opens with the number on the button or by typing)
    const scope = this.scopeButton(b => this.scopePopup(b));
    field.append(scope, input);
    // Clicks and keys stay in the field: no selection of a tab, no window dragging, no tab navigation of Zotero
    field.addEventListener("mousedown", (e) => {
      e.stopPropagation();
      this.focusFromFrame(e, input);
    });
    input.addEventListener("keydown", (e) => {
      e.stopPropagation();
      if (e.key === "ArrowDown") {
        e.preventDefault();
        this.open({ inline: true });
      }
      else if (e.key === "Escape") {
        input.value = "";
        input.blur();
        bar.API.refocus(bar.win);
      }
    });
    input.addEventListener("keypress", e => e.stopPropagation());
    input.addEventListener("focus", () => group.classList.add("btabs-ovs-active"));
    input.addEventListener("blur", () => group.classList.remove("btabs-ovs-active"));
    input.addEventListener("input", () => {
      if (input.value) {
        this.open({ inline: true });
      }
    });
    const grip = bar.h("div", "btabs-ovs-grip");
    grip.title = SB.S("ovSearchGripTip");
    grip.addEventListener("mousedown", e => this.searchGripDown(e, group, field));
    grip.addEventListener("click", e => e.stopPropagation());
    if (start) {
      group.append(btn, field, grip);
    }
    else {
      group.append(grip, field, btn);
    }
    this.group = group;
    this.inlineField = field;
    this.inlineInput = input;
    return group;
  }

  /**
   * Width of a text in the font of el (a hidden span inside it).
   */
  textWidth(el, text) {
    const span = this.bar.h("span");
    span.textContent = text;
    span.style.cssText = "position: absolute; visibility: hidden; white-space: pre; pointer-events: none;";
    el.append(span);
    const w = span.getBoundingClientRect().width;
    span.remove();
    return w;
  }

  /** The placeholder that sets the smallest width of the search fields: “Tab label”. */
  get minText() {
    return this.SB.S("scope_label");
  }

  /**
   * Smallest width of the field in the tab bar: the placeholder “Tab label”
   * fits whole beside the magnifier. Called once the field is in the window
   * (also while it is pushed into the button, for the drag that pulls it out).
   */
  fitField() {
    const field = this.inlineField;
    if (!field) {
      return;
    }
    if (!field.isConnected) {
      // The tab bar is not in the window yet: measure in the next frame
      this.bar.win.requestAnimationFrame(() => field.isConnected && field === this.inlineField && this.fitField());
      return;
    }
    // Measured with the look of the field pulled out, also while it is pushed into the button
    const collapsed = field.classList.contains("btabs-ovs-collapsed");
    collapsed && field.classList.remove("btabs-ovs-collapsed");
    const cs = this.bar.win.getComputedStyle(field);
    const scope = field.querySelector(".btabs-scope");
    const px = v => parseFloat(v) || 0;
    // Padding and border of the field, the magnifier, the gap and 2 px for the cursor
    this.fieldMin = Math.ceil(px(cs.paddingInlineStart) + px(cs.paddingInlineEnd) + px(cs.borderInlineStartWidth) + px(cs.borderInlineEndWidth)
      + (scope ? scope.getBoundingClientRect().width : 0) + px(cs.columnGap) + this.textWidth(field, this.minText) + 2);
    collapsed && field.classList.add("btabs-ovs-collapsed");
    field.style.minWidth = this.fieldMin + "px";
    this.bar.updateArrows && this.bar.updateArrows();
  }

  /** The same for the search box of the list (the count of hits stays outside, it shows only while searching). */
  fitBox(box) {
    const cs = this.bar.win.getComputedStyle(box);
    const px = v => parseFloat(v) || 0;
    const scope = box.querySelector(".btabs-scope");
    const w = Math.ceil(px(cs.paddingInlineStart) + px(cs.paddingInlineEnd) + (scope ? scope.getBoundingClientRect().width + px(scope.style.marginInlineStart || this.bar.win.getComputedStyle(scope).marginInlineStart) : 0)
      + px(cs.columnGap) + this.textWidth(box, this.minText) + 2);
    box.style.minWidth = w + "px";
    return w;
  }

  /** The search field of the tab bar can take the keyboard (shortcut “Search tabs”). */
  focusInline() {
    if (this.inlineAvailable()) {
      this.close();
      this.inlineInput.focus();
      return true;
    }
    return false;
  }

  /** The search field is pulled out of the button (O6). */
  inlineAvailable() {
    return !!(this.group && this.group.isConnected && this.inlineField
      && !this.inlineField.classList.contains("btabs-ovs-collapsed"));
  }

  /**
   * Drag on the free edge of the button. p is the pointer as a width of the
   * field (0: edge of the button). Snaps need a third of the smallest width:
   * out when the pointer is a third beyond the point where the field went in
   * (at the start: the edge of the button), in when it is a third below the
   * smallest width (or below the point where it came out). Between two
   * snaps the pointer must travel a third, so the field does not flutter.
   */
  searchGripDown(e, group, field) {
    if (e.button !== 0) {
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    const SB = this.SB;
    const bar = this.bar;
    const rule = SB.SCHEMA.overviewSearchWidth;
    // Smallest width: the setting's limit, or more where the placeholder “Tab label” needs it
    const minW = Math.max(rule.min, this.fieldMin || 0);
    const start = SB.setting("overviewPosition") === "start";
    const rtl = bar.win.getComputedStyle(group).direction === "rtl";
    // At the right end the field grows to the left, before the library tab to the right
    const dir = (start ? 1 : -1) * (rtl ? -1 : 1);
    const wasOpen = SB.setting("overviewSearchOpen");
    const startW = wasOpen ? Math.max(minW, SB.setting("overviewSearchWidth")) : 0;
    const third = Math.round(minW / 3);
    let open = wasOpen;
    let w = wasOpen ? startW : minW;
    let openedAt = wasOpen ? startW : null;
    let closedAt = wasOpen ? null : 0;
    let animTimer = null;
    this.close();
    bar.hideTip();
    const snap = () => {
      group.classList.add("btabs-ovs-anim");
      animTimer && bar.win.clearTimeout(animTimer);
      animTimer = bar.win.setTimeout(() => {
        group.classList.remove("btabs-ovs-anim");
        bar.updateArrows();
      }, 180);
    };
    const show = () => {
      field.classList.toggle("btabs-ovs-collapsed", !open);
      this.inlineInput && (this.inlineInput.disabled = !open);
      group.classList.toggle("btabs-ovs-open", open);
      field.style.width = w + "px";
      bar.updateArrows();
    };
    bar.bar.classList.add("btabs-resizing");
    SB.dragEdge(e, bar.bar, {
      onMove: (dx) => {
        const p = startW + dx * dir;
        if (open && p < Math.min(minW - third, openedAt - third)) {
          open = false;
          closedAt = p;
          snap();
        }
        else if (!open && p > closedAt + third) {
          open = true;
          openedAt = p;
          snap();
        }
        if (open) {
          w = Math.round(Math.max(minW, Math.min(rule.max, p)));
        }
        show();
      },
      onEnd: () => {
        bar.bar.classList.remove("btabs-resizing");
        if (open !== wasOpen || (open && w !== startW)) {
          // The new drawing of the tab bar waits for the end of the snap animation
          bar.win.setTimeout(() => {
            SB.Store.setSettings(open ? { overviewSearchOpen: true, overviewSearchWidth: w } : { overviewSearchOpen: false })
              .catch(err => SB.logError(err));
          }, animTimer ? 180 : 0);
        }
      },
    });
  }

  get isOpen() {
    return !!this.panel;
  }

  // --- Menu with actions (click on the button) ---

  /**
   * Actions for all tabs: collapse or expand all groups, group by,
   * dissolve all groups, sort, unload inactive tabs, bring every document
   * window back (Zotero 10), close all tabs. Zotero's own menu (XUL).
   */
  actionMenu(anchor) {
    const bar = this.bar;
    const SB = this.SB;
    const doc = bar.doc;
    this.close();
    bar.hideTip();
    doc.getElementById("btabs-ov-actions")?.remove();
    const popup = doc.createXULElement("menupopup");
    popup.id = "btabs-ov-actions";
    this.fillActionMenu(popup);
    (doc.getElementById("mainPopupSet") || doc.documentElement).append(popup);
    this.actionsOpen = true;
    this.markOn(true);
    popup.addEventListener("popuphidden", (e) => {
      if (e.target === popup) {
        this.actionsOpen = false;
        this.markOn(false);
        popup.remove();
      }
    });
    const start = SB.setting("overviewPosition") === "start";
    popup.openPopup(anchor, start ? "after_start" : "after_end", 0, 2, false, false);
  }

  /**
   * The entries of the action menu, into a menupopup: for the menu of the
   * button with the open tabs and for “View ▸ Better Tabs Actions”.
   */
  fillActionMenu(popup) {
    const bar = this.bar;
    const SB = this.SB;
    const G = SB.Groups;
    const doc = popup.ownerDocument;
    const S = (k, a) => SB.S(k, a);
    const K = SB.Shortcuts;
    const item = (parent, label, fn, disabled = false, action = null) => {
      const mi = doc.createXULElement("menuitem");
      mi.setAttribute("label", label);
      if (disabled) {
        mi.setAttribute("disabled", "true");
      }
      // The shortcut beside the label, as in Zotero's menus
      action && K.label(mi, action);
      mi.addEventListener("command", () => {
        try {
          const r = fn();
          r && r.catch && r.catch(e => SB.logError(e));
        }
        catch (e) {
          SB.logError(e);
        }
      });
      parent.append(mi);
      return mi;
    };
    // A colored dot before a group (an image, as XUL menus show icons)
    const dot = (mi, color) => {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"><circle cx="8" cy="8" r="4.5" fill="${color}"/></svg>`;
      mi.classList.add("menuitem-iconic");
      mi.setAttribute("image", "data:image/svg+xml," + encodeURIComponent(svg));
    };
    const sep = parent => parent.append(doc.createXULElement("menuseparator"));
    const sub = (label, disabled = false, parent = popup) => {
      const menu = doc.createXULElement("menu");
      menu.setAttribute("label", label);
      if (disabled) {
        menu.setAttribute("disabled", "true");
      }
      const p = doc.createXULElement("menupopup");
      menu.append(p);
      parent.append(menu);
      return p;
    };
    const tabs = bar.API.tabsForBar(bar.win).filter(t => !t.library);
    const keyOf = t => G.keyOf(t.itemID);
    const groupsOn = SB.setting("groupsEnabled");
    const groups = G.data.groups.filter(g => !G.isPinnedGroup(g.id) && tabs.some(t => g.members.includes(keyOf(t))));
    const free = tabs.filter(t => t.itemID && keyOf(t) && !G.groupOfKey(keyOf(t)) && !G.isPinnedKey(keyOf(t)));

    // Groups
    item(popup, S("actCollapseAll"), () => bar.setAllCollapsed(true), !groupsOn || !groups.some(g => !g.collapsed), "collapseAllGroups");
    item(popup, S("actExpandAll"), () => bar.setAllCollapsed(false), !groupsOn || !groups.some(g => g.collapsed), "expandAllGroups");
    const by = sub(S("actGroupBy"), !groupsOn || !free.length);
    for (const mode of ["collection", "subcollection", "tags", "itemType"]) {
      item(by, S("actBy_" + mode), () => bar.groupAllBy(mode));
    }
    item(popup, S("actUngroupAll"), () => G.ungroupAll(), !G.data.groups.length, "ungroupAll");
    sep(popup);
    // Order (the same sorting as in the list)
    const sort = sub(S("ovSortBy"), tabs.length < 2);
    const sortBy = (key) => {
      const dir = this.sortDir || "asc";
      const changed = bar.sortTabs(key, dir);
      this.sortedBy = changed || bar.lastOrder ? { by: key, dir } : this.sortedBy;
    };
    for (const key of ["title", "author", "year", "recent", "opened", "annotations"]) {
      item(sort, S("sort_" + key), () => sortBy(key));
    }
    if (SB.setting("sortReading") && SB.Integrations.Ethereal.state() === "ok") {
      item(sort, S("sort_reading"), () => sortBy("reading"));
    }
    if (SB.setting("sortRanking") && SB.Integrations.Rankings.available()) {
      this.rankingDBs().forEach(db => item(sort, S("sort_rankingOf", { db }), () => sortBy("ranking:" + db)));
    }
    if (bar.lastOrder) {
      sep(sort);
      item(sort, S("ovUndoSortMenu"), () => {
        bar.undoSort();
        this.sortedBy = null;
      });
    }
    sep(popup);
    // S3: recently closed tabs and groups (the newest one with the shortcut)
    const closed = SB.Closed.entries;
    const rc = sub(S("actRecentlyClosed"), !closed.length);
    // Entries named and drawn as the tabs were (label, icon of the item type), with the tooltip and preview on hover
    const tabSettings = bar.labelSettings();
    closed.forEach((entry, i) => {
      const mi = item(rc, this.closedLabel(entry, tabSettings), () => SB.Closed.reopen(bar.win, entry), false, i === 0 ? "reopenClosed" : null);
      if (entry.kind === "group") {
        dot(mi, G.colorOf({ color: entry.color }));
      }
      else {
        const src = tabSettings.tabIcon !== "none" && this.itemIconURL(entry.items[0].itemID, tabSettings);
        if (src) {
          mi.classList.add("menuitem-iconic");
          mi.setAttribute("image", src);
        }
      }
      this.closedTip(mi, entry, tabSettings);
    });
    rc.addEventListener("popuphidden", (e) => {
      if (e.target === rc) {
        bar.hideTip();
        bar.hover.cancel();
      }
    });
    // S1: saved groups
    if (SB.setting("savedGroupsEnabled")) {
      const saved = G.data.saved;
      const sg = sub(S("actOpenSaved"), !saved.length);
      for (const x of saved) {
        const mi = item(sg, G.displayName(x) + (G.openOf(x.id) ? " · " + S("ovSavedOpen") : ""), () => bar.openSaved(x.id));
        dot(mi, G.colorOf(x));
      }
    }
    // S2: workspaces
    const W = SB.Workspaces;
    const spaces = W.list();
    const ws = sub(S("actOpenWorkspace"), !spaces.length);
    for (const x of spaces) {
      item(ws, S("wsEntry", { name: x.name, n: x.tabs.length }), () => W.open(bar.win, x.id));
    }
    item(popup, S("actSaveWorkspace"), () => W.saveAs(bar.win), !tabs.length, "saveWorkspace");
    sep(popup);
    // Tabs and windows
    item(popup, S("actUnload"), () => bar.API.unloadInactive(bar.win), !bar.API.countUnloadable(bar.win), "unloadInactive");
    if (bar.API.features.readerWindows) {
      item(popup, S("actAllToMain"), () => SB.Windows.allToMain(), !SB.Windows.countDocWindows(), "allToMain");
    }
    item(popup, S("actCloseAll"), () => bar.closeAllTabs(), !tabs.some(t => !(keyOf(t) && G.isPinnedKey(keyOf(t)))), "closeAllTabs");
    sep(popup);
    item(popup, S("actSettings"), () => SB.openPrefs());
  }

  // --- Recently closed: entries as the tabs were ---

  /** A closed tab as its tab, in Better Tabs' label: the format of the tab bar, or Zotero's title. */
  closedTabLabel(x, settings) {
    const d = this.bar.itemData({ itemID: x.itemID });
    return (d && this.SB.Titles.format(d, x.title, settings)) || x.title;
  }

  /** Heading of the tooltip of a closed group or of several tabs. */
  closedHead(entry) {
    const S = (k, a) => this.SB.S(k, a);
    return entry.kind === "group"
      ? S("closedGroupHead", { name: this.SB.Groups.displayName(entry), n: entry.items.length })
      : S("closedTabsHead", { n: entry.items.length });
  }

  closedLabel(entry, settings) {
    const SB = this.SB;
    if (entry.kind === "tab") {
      return this.closedTabLabel(entry.items[0], settings);
    }
    if (entry.kind === "tabs") {
      return SB.S("closedTabs", { n: entry.items.length, title: this.closedTabLabel(entry.items[0], settings) });
    }
    return SB.Closed.label(entry);
  }

  /**
   * Picture of the icon a tab of this item shows (item type of the parent or
   * the document, after the setting “Icon”), for a XUL menu item: Zotero's
   * CSS icon is drawn once, hidden, and its picture read from the style.
   */
  itemIconURL(itemID, settings) {
    const bar = this.bar;
    try {
      const item = Zotero.Items.get(itemID);
      if (!item) {
        return null;
      }
      const type = settings.tabIcon === "itemType" && this.SB.TabsAPI.parentItemType(itemID) || item.getItemTypeIconName(true);
      const probe = bar.cssIcon("item-type");
      probe.dataset.itemType = type;
      probe.style.cssText = "position: fixed; visibility: hidden; pointer-events: none;";
      bar.bar.append(probe);
      const bg = bar.win.getComputedStyle(probe).backgroundImage;
      probe.remove();
      const m = /url\(["']?([^"')]+)["']?\)/.exec(bg || "");
      return m ? m[1] : null;
    }
    catch (e) {
      return null;
    }
  }

  /**
   * Better Tabs' tooltip (with the preview, if it is on) beside the menu
   * while the pointer is on an entry. A closed tab shows the tooltip of its
   * tab; several tabs or a group list their labels. The menu lies above
   * the window, so the tooltip goes beside all open menus, never under them.
   */
  closedTip(mi, entry, settings) {
    const bar = this.bar;
    const SB = this.SB;
    if (!settings.tooltipEnabled) {
      return;
    }
    if (!settings.instantTooltip) {
      // Zotero's tooltip with the same lines
      const lines = entry.kind === "tab"
        ? bar.tipLines({ itemID: entry.items[0].itemID, title: entry.items[0].title }, settings)
        : [this.closedHead(entry), ...entry.items.map(x => this.closedTabLabel(x, settings))];
      mi.setAttribute("tooltiptext", lines.filter(Boolean).join("\n"));
      return;
    }
    const anchor = this.menuAnchor(mi);
    mi.addEventListener("DOMMenuItemActive", () => {
      if (entry.kind === "tab") {
        const x = entry.items[0];
        const t = { itemID: x.itemID, title: x.title };
        bar.scheduleTip(anchor, t, settings, "side");
        bar.hover.schedule(anchor, x.itemID, "side");
      }
      else {
        // A group or several tabs: a heading and the labels of the tabs, as in the tab bar
        bar.showLinesTip(anchor, entry.items.map(x => this.closedTabLabel(x, settings)), "side", this.closedHead(entry));
      }
    });
    mi.addEventListener("DOMMenuItemInactive", () => {
      bar.hideTip();
      bar.hover.cancel();
    });
  }

  /**
   * Something to place a tooltip at, for an item of a XUL menu: its height,
   * and the width of all open menus of the chain (in window coordinates).
   */
  menuAnchor(mi) {
    const win = this.bar.win;
    const rectOf = (popup) => {
      try {
        const r = popup.getOuterScreenRect();
        return { left: r.x - win.mozInnerScreenX, top: r.y - win.mozInnerScreenY, width: r.width, height: r.height };
      }
      catch (e) {
        const r = popup.getBoundingClientRect();
        return { left: r.left, top: r.top, width: r.width, height: r.height };
      }
    };
    return {
      getBoundingClientRect() {
        const popup = mi.parentNode;
        const own = rectOf(popup);
        const ir = mi.getBoundingClientRect();
        const pb = popup.getBoundingClientRect();
        const top = own.top + (ir.top - pb.top);
        let left = own.left;
        let right = own.left + own.width;
        for (let p = popup.parentNode && popup.parentNode.closest && popup.parentNode.closest("menupopup"); p; p = p.parentNode && p.parentNode.closest && p.parentNode.closest("menupopup")) {
          const r = rectOf(p);
          left = Math.min(left, r.left);
          right = Math.max(right, r.left + r.width);
        }
        return { left, right, top, bottom: top + ir.height, width: right - left, height: ir.height, x: left, y: top };
      },
      get isConnected() {
        return mi.isConnected && mi.parentNode && mi.parentNode.state === "open";
      },
      matches() {
        return mi.hasAttribute("_moz-menuactive");
      },
    };
  }

  toggle() {
    if (this.panel) {
      this.close();
    }
    else {
      // O6: with the search field pulled out, the button opens the list from the field
      this.open({ inline: this.inlineAvailable() });
    }
  }

  /**
   * Open the list. inline: from the search field of the tab bar (O6); the
   * list lies over the field and the button, takes over the text typed so
   * far, and shows the number of tabs beside the filter.
   */
  open({ inline = false } = {}) {
    const bar = this.bar;
    const SB = this.SB;
    inline = inline && this.inlineAvailable();
    this.finishClosing();
    if (this.panel) {
      if (!!this.inline === inline) {
        this.search.focus();
        return;
      }
      this.close();
    }
    this.inline = inline;
    this.markOn(true);
    bar.hideTip();
    SB.GroupPanel.close(true);
    const h = (tag, cls) => bar.h(tag, cls);
    const panel = h("div", "btabs-ovp");
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", SB.S("ovTip"));
    // A div for the same reason as the field in the tab bar (hover of the magnifier only on the magnifier)
    const box = h("div", "btabs-ovp-search");
    this.search = h("input");
    this.search.id = "btabs-ov-filter";
    this.search.type = "text";
    this.search.spellcheck = false;
    this.search.setAttribute("no-native", "true"); // without Zotero's input style on Windows
    this.search.placeholder = this.scopeLabel();
    this.search.setAttribute("aria-label", SB.S("ovSearch"));
    // Items, annotations and notes may have changed since the last search
    SB.TabSearch.reset();
    this.hitOf = new Map();
    this.search.value = "";
    this.query = "";
    this.hits = h("span", "btabs-ovp-hits");
    // Focus ring around the whole field (a class as well, in case :focus-within does not reach the label)
    this.search.addEventListener("focus", () => box.classList.add("btabs-focus"));
    this.search.addEventListener("blur", () => box.classList.remove("btabs-focus"));
    this.scopeBtn = this.scopeButton(btn => this.toggleMenu("scope", btn));
    box.append(this.scopeBtn, this.search, this.hits);
    box.addEventListener("mousedown", e => this.focusFromFrame(e, this.search));
    // O3, O4: sort and filter beside the search field
    const top = h("div", "btabs-ovp-top");
    this.sortBtn = this.toolButton("sort", SB.S("ovSort"), e => this.toggleMenu("sort", e.currentTarget));
    this.sortBtn.title = SB.S("ovSortTip");
    this.filterBtn = this.toolButton("filter", SB.S("ovFilter"), e => this.toggleMenu("filter", e.currentTarget));
    top.append(box, this.sortBtn, this.filterBtn);
    if (inline) {
      // The two parts of the button, which the list covers: the stack opens the actions, the number closes the list
      const actions = h("button", "btabs-ovp-tool btabs-ovp-actions");
      actions.title = SB.S("ovActionsTip");
      actions.setAttribute("aria-label", SB.S("ovActionsTip"));
      actions.setAttribute("aria-haspopup", "menu");
      const stack = SB.Icons.make(bar.doc, "gStack", 16);
      stack.classList.add("btabs-ov-stack");
      actions.append(stack);
      actions.addEventListener("click", () => this.actionMenu(this.group && this.group.isConnected ? this.group : actions));
      const count = h("button", "btabs-ovp-tool btabs-ovp-count");
      count.title = SB.S("ovCloseListTip");
      this.countText = h("span", "btabs-ov-count");
      this.countText.textContent = this.count ? this.count.textContent : "";
      count.append(this.countText, SB.Icons.make(bar.doc, "chevron", 8));
      count.addEventListener("click", () => this.close());
      top.append(actions, count);
    }
    this.list = h("div", "btabs-ovp-list");
    this.list.setAttribute("role", "listbox");
    this.list.setAttribute("aria-multiselectable", "true");
    this.foot = h("div", "btabs-ovp-foot");
    if (inline) {
      panel.classList.add("btabs-ovp-inline");
      panel.append(top, this.list, this.foot, this.widthGrip(panel, true));
    }
    else {
      panel.append(top, this.list, this.foot, this.widthGrip(panel));
      panel.style.width = SB.setting("overviewWidth") + "px";
    }
    this.panel = panel;
    bar.bar.append(panel);
    inline || this.fitBox(box);
    if (inline) {
      // Smallest width: the search box as wide as the placeholder “Tab label” needs, and beside it sort,
      // filter and both parts of the button (measured from the first to the last tool)
      const win = bar.win;
      const boxMin = this.fitBox(box);
      const tools = [...top.children].filter(c => c !== box).map(c => c.getBoundingClientRect());
      const gap = parseFloat(win.getComputedStyle(top).columnGap) || 4;
      const boxGap = parseFloat(win.getComputedStyle(box).marginInlineEnd) || 0;
      const toolsW = Math.max(...tools.map(r => r.right)) - Math.min(...tools.map(r => r.left));
      // 18: padding (2 × 8 px) and border (2 × 1 px) of the list
      this.inlineMinWidth = Math.ceil(Math.max(SB.SCHEMA.overviewSearchWidth.min, boxMin) + boxGap + gap + toolsW + 18);
      this.group.classList.add("btabs-ovs-covered");
    }

    this.search.addEventListener("input", () => {
      this.query = this.search.value.trim().toLowerCase();
      this.active = -1;
      if (this.textFilter) {
        bar.setFilter({ text: this.query });
      }
      this.renderList();
    });
    this.textFilter = !!bar.filter.text;
    if (inline) {
      // The text typed into the field of the tab bar so far
      this.search.value = this.inlineInput.value;
      this.query = this.search.value.trim().toLowerCase();
      this.textFilter && bar.setFilter({ text: this.query });
    }
    else if (this.textFilter) {
      this.search.value = bar.filter.text;
      this.query = bar.filter.text;
    }
    panel.addEventListener("keydown", e => this.onKey(e));
    this.renderList();
    if (inline && !this.reducedMotion()) {
      // It grows out of the field: from the size of field and button to its own
      const g = this.inlineGeometry();
      panel.classList.add("btabs-ovp-enter");
      Object.assign(panel.style, { left: g.from.left + "px", width: g.from.width + "px", top: g.top + "px" });
      panel.getBoundingClientRect();
      panel.classList.add("btabs-ovp-anim", "btabs-ovp-growing");
      panel.classList.remove("btabs-ovp-enter");
      bar.win.setTimeout(() => panel.classList.remove("btabs-ovp-growing"), 200);
    }
    this.position();
    this.search.focus();
    if (inline) {
      const end = this.search.value.length;
      this.search.setSelectionRange(end, end);
      // The focus leaves the list (Tab key): back to the field in the tab bar
      panel.addEventListener("focusout", (e) => {
        if (e.relatedTarget && !panel.contains(e.relatedTarget)) {
          this.close();
        }
      });
    }

    // Inside: a click outside a menu of the list closes the menu; a click on the free part of the
    // list takes the focus from the search field (the list keeps the keyboard)
    const onDown = (e) => {
      if (!panel.contains(e.target)) {
        return;
      }
      if (this.menu && !this.menu.el.contains(e.target) && !this.menu.anchor.contains(e.target)
        && !(this.menu.flyout && this.menu.flyout.contains(e.target))) {
        this.closeMenu();
      }
      const field = e.target.closest && e.target.closest("input, textarea");
      if (!field && bar.doc.activeElement === this.search) {
        this.search.blur();
        panel.focus({ preventScroll: true });
      }
    };
    const onResize = () => this.close();
    panel.setAttribute("tabindex", "-1");
    panel.addEventListener("mousedown", onDown, true);
    bar.win.addEventListener("resize", onResize);
    // Outside: any click, also on the tab bar and the menu bar, another document or window (SB.watchOutside)
    const stopWatch = this.SB.watchOutside(bar.win, {
      inside: t => panel.contains(t) || !!(this.btn && this.btn.contains(t)) || !!(inline && this.group && this.group.contains(t)),
      close: () => this.close(),
      focusRoot: panel,
    });
    this.cleanup = () => {
      stopWatch();
      bar.win.removeEventListener("resize", onResize);
    };
  }

  close() {
    if (!this.panel) {
      return;
    }
    this.markOn(false);
    this.menu = null;
    this.cleanup && this.cleanup();
    this.cleanup = null;
    const panel = this.panel;
    this.panel = null;
    this.countText = null;
    if (!this.inline) {
      panel.remove();
      return;
    }
    // Back to the start: an empty field in the tab bar that passes into the button
    this.inline = false;
    if (this.inlineInput) {
      this.inlineInput.value = "";
    }
    const group = this.group;
    if (!group || !group.isConnected || this.reducedMotion()) {
      panel.remove();
      group && group.classList.remove("btabs-ovs-covered");
      return;
    }
    // The list goes, the field shrinks back into the tab bar
    const g = this.inlineGeometry();
    panel.classList.add("btabs-ovp-leave");
    panel.style.left = g.from.left + "px";
    panel.style.width = g.from.width + "px";
    this.closing = { panel, group };
    this.closingTimer = this.bar.win.setTimeout(() => this.finishClosing(), 170);
  }

  /** End of the animation of closing: the field of the tab bar shows again. */
  finishClosing() {
    if (!this.closing) {
      return;
    }
    try {
      this.bar.win.clearTimeout(this.closingTimer);
    }
    catch (e) {}
    this.closing.panel.remove();
    this.closing.group.classList.remove("btabs-ovs-covered");
    this.closing = null;
  }

  /** No animations: the setting, or the system's reduced motion unless “Animate anyway”. */
  reducedMotion() {
    return !this.SB.motionAllowed(this.bar.win);
  }

  /**
   * Place of the list opened from the field: it covers field and button
   * (a little beyond, so their ring does not show), at least as wide as its
   * smallest width; it grows away from the button. from: the place of field
   * and button, where it starts and ends.
   */
  inlineGeometry() {
    const win = this.bar.win;
    const r = this.group.getBoundingClientRect();
    // The search box of the list starts where the field of the tab bar starts: padding and border of the list lie outside
    const EXT = 9;
    const start = this.SB.setting("overviewPosition") === "start";
    const from = { left: Math.round(r.left - EXT), width: Math.round(r.width + 2 * EXT) };
    // Width: at least field and button and the smallest width; wider after dragging its free edge
    const width = Math.min(win.innerWidth - 8, Math.max(from.width, this.inlineMinWidth || 0, this.SB.setting("overviewInlineWidth") || 0));
    let left = start ? from.left : from.left + from.width - width;
    left = Math.max(4, Math.min(left, win.innerWidth - width - 4));
    // The search row lies over the field
    const top = Math.round(r.top + (r.height - 26) / 2 - 9);
    return { left: Math.round(left), width, top, from };
  }

  position() {
    const p = this.panel;
    const win = this.bar.win;
    if (this.inline && this.group && this.group.isConnected) {
      const g = this.inlineGeometry();
      p.style.width = g.width + "px";
      p.style.left = g.left + "px";
      p.style.top = g.top + "px";
      p.style.maxHeight = Math.max(200, win.innerHeight - g.top - 8) + "px";
      return;
    }
    const anchor = (this.btn && this.btn.isConnected ? this.btn : this.bar.bar).getBoundingClientRect();
    const w = p.offsetWidth || 400;
    let left = this.SB.setting("overviewPosition") === "start" ? anchor.left : anchor.right - w;
    left = Math.max(4, Math.min(left, win.innerWidth - w - 4));
    p.style.left = left + "px";
    p.style.top = (anchor.bottom + 6) + "px";
    // The list uses the room down to the bottom of the window before it scrolls
    p.style.maxHeight = Math.max(200, win.innerHeight - anchor.bottom - 14) + "px";
  }

  /**
   * Grip on the free edge of the list (left if the list hangs from the
   * button at the right end): dragging changes its width within the limits
   * of the setting “Width of the list” and stores it. inline: the list
   * opened from the search field (O6); its width is stored separately and
   * never gets smaller than field and button.
   */
  widthGrip(panel, inline = false) {
    const SB = this.SB;
    const atEnd = SB.setting("overviewPosition") !== "start";
    const grip = this.bar.h("div", "btabs-ovp-grip " + (atEnd ? "btabs-grip-start" : "btabs-grip-end"));
    grip.title = SB.S("ovGripTip");
    grip.addEventListener("mousedown", (e) => {
      if (e.button !== 0) {
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      const rule = SB.SCHEMA.overviewWidth;
      const startW = panel.getBoundingClientRect().width;
      const min = inline ? Math.max(this.inlineGeometry().from.width, this.inlineMinWidth || 0) : rule.min;
      inline && panel.classList.remove("btabs-ovp-anim");
      // The list keeps its anchored edge: only its width changes, without moving it each time
      const r = panel.getBoundingClientRect();
      const win = this.bar.win;
      if (atEnd) {
        panel.style.left = "auto";
        panel.style.right = (win.innerWidth - r.right) + "px";
      }
      let w = startW;
      SB.dragEdge(e, this.bar.bar, {
        onMove: (dx) => {
          w = Math.round(Math.max(min, Math.min(rule.max, startW + dx * (atEnd ? -1 : 1))));
          panel.style.width = w + "px";
        },
        onEnd: () => {
          panel.style.right = "";
          if (w !== startW) {
            SB.Store.setSetting(inline ? "overviewInlineWidth" : "overviewWidth", w);
          }
          this.panel === panel && this.position();
          inline && panel.classList.add("btabs-ovp-anim");
        },
      });
    });
    return grip;
  }

  /** Text that the search compares with: title, label, authors, year, publication, group. */
  haystack(t, group) {
    const d = this.bar.itemData(t);
    const parts = [t.title, group ? group.name : ""];
    if (d) {
      parts.push(this.SB.Titles.authors(d, "long"), d.year, d.publication, d.shortTitle);
    }
    return parts.filter(Boolean).join(" ").toLowerCase();
  }

  matches(t, group) {
    if (!this.query) {
      return true;
    }
    const hit = this.SB.TabSearch.match(this.bar, t, group, this.query);
    this.hitOf && this.hitOf.set(t.id, hit);
    return !!hit;
  }

  /**
   * A press on the frame of a search field outside the text and the
   * magnifier puts the cursor into the text field (what a label would do).
   */
  focusFromFrame(e, input) {
    if (e.button !== 0 || !input || input.disabled || e.target === input
      || (e.target.closest && e.target.closest("button"))) {
      return;
    }
    e.preventDefault();
    input.focus();
    const end = input.value.length;
    input.setSelectionRange(end, end);
  }

  /**
   * Button with the magnifier and a small arrow (as in Zotero's search
   * field): a click opens the menu of the search scope. Same size as the
   * library icon and the stack on the button.
   */
  scopeButton(onClick) {
    const SB = this.SB;
    const b = this.bar.h("button", "btabs-scope");
    b.title = SB.S("scopeTip");
    b.setAttribute("aria-haspopup", "menu");
    b.append(SB.Icons.make(this.bar.doc, "search", 16), SB.Icons.make(this.bar.doc, "chevron", 8));
    b.addEventListener("mousedown", (e) => {
      e.preventDefault();
      e.stopPropagation();
    });
    b.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      onClick(b);
    });
    return b;
  }

  /** Placeholder of the search fields: the scope, as in Zotero. */
  scopeLabel() {
    return this.SB.S("scope_" + this.SB.TabSearch.scope());
  }

  /** A new scope: placeholders of both fields; an open list searches again. */
  setScope(scope) {
    const SB = this.SB;
    return SB.Store.setSetting("searchScope", scope).then(() => {
      this.search && (this.search.placeholder = this.scopeLabel());
      this.inlineInput && (this.inlineInput.placeholder = this.scopeLabel());
      this.panel && this.renderList();
    });
  }

  /**
   * Menu of the search scope for the field in the tab bar, as Zotero's menu
   * of its search field (XUL): the list itself does not open.
   */
  scopePopup(anchor) {
    const SB = this.SB;
    const doc = this.bar.doc;
    doc.getElementById("btabs-scope-menu")?.remove();
    const popup = doc.createXULElement("menupopup");
    popup.id = "btabs-scope-menu";
    const current = SB.TabSearch.scope();
    // The list (and the cursor in the field) come back after the menu, so that the search goes on
    const input = this.inlineInput;
    const listOpen = !!(this.panel && this.inline);
    let chosen = false;
    SB.TabSearch.SCOPES.forEach((scope, i) => {
      const mi = doc.createXULElement("menuitem");
      mi.setAttribute("type", "radio");
      mi.setAttribute("label", SB.S("scope_" + scope));
      scope === current && mi.setAttribute("checked", "true");
      mi.addEventListener("command", () => {
        chosen = true;
        this.setScope(scope).then(() => {
          if (input && input.isConnected) {
            input.focus();
            (listOpen || input.value) && !this.panel && this.open({ inline: true });
          }
        }).catch(e => SB.logError(e));
      });
      popup.append(mi);
      // The label of the tab stands apart, as “All Fields & Tags” in Zotero's menu
      i === 0 && popup.append(doc.createXULElement("menuseparator"));
    });
    (doc.getElementById("mainPopupSet") || doc.documentElement).append(popup);
    popup.addEventListener("popuphidden", (e) => {
      if (e.target === popup) {
        popup.remove();
        // Closed without a choice: back to the field and its list as they were
        if (!chosen && input && input.isConnected && (listOpen || input.value)) {
          input.focus();
          listOpen && !this.panel && this.open({ inline: true });
        }
      }
    });
    popup.openPopup(anchor, "after_start", 0, 2, false, false);
  }

  fillScopeMenu(el) {
    const SB = this.SB;
    const current = SB.TabSearch.scope();
    SB.TabSearch.SCOPES.forEach((scope, i) => {
      i === 1 && el.append(this.bar.h("div", "btabs-msep"));
      this.menuItem(el, SB.S("scope_" + scope), {
        checked: scope === current,
        radio: true,
        onClick: () => {
          this.setScope(scope).then(() => {
            this.closeMenu();
            this.search && this.search.focus();
          });
        },
      });
    });
  }

  /** Rows in the order of the tab bar, with group headings; the list is rebuilt after every change. */
  renderList() {
    if (!this.panel) {
      return;
    }
    const bar = this.bar;
    const SB = this.SB;
    const G = SB.Groups;
    const S = (k, a) => SB.S(k, a);
    const h = (tag, cls) => bar.h(tag, cls);
    const tabs = bar.API.tabsForBar(bar.win);
    const groupsOn = SB.setting("groupsEnabled");
    this.rows = [];
    const out = [];
    let lastGroup = null;
    let shown = 0;
    const docs = tabs.filter(t => !t.library);
    const filtering = bar.filterActive();
    for (const t of tabs) {
      const g = !t.library && groupsOn ? G.groupOfKey(G.keyOf(t.itemID)) : null;
      if (!this.matches(t, g)) {
        continue;
      }
      if (g && (!lastGroup || lastGroup.id !== g.id)) {
        const members = docs.filter(x => G.groupOfKey(G.keyOf(x.itemID)) === g);
        // A group whose tabs the filter hides is grayed out like its rows
        const groupHidden = filtering && !members.some(m => bar.passesFilter(m, g));
        const head = h("div", "btabs-ovp-group" + (g.collapsed ? " btabs-collapsed" : "") + (groupHidden ? " btabs-filtered-out" : ""));
        head.style.setProperty("--g", G.colorOf(g));
        const dot = h("span", "btabs-ovp-dot");
        const name = h("span", "btabs-ovp-gname");
        name.textContent = SB.Groups.displayName(g);
        const count = h("span", "btabs-ovp-gcount");
        count.textContent = String(members.length);
        head.append(SB.Icons.make(bar.doc, "chevron", 8), dot, name, count);
        head.firstChild.classList.add("btabs-ovp-chev");
        head.title = S(g.collapsed ? "menuExpand" : "menuCollapse");
        head.addEventListener("click", (e) => {
          if (e.ctrlKey || e.metaKey || e.shiftKey) {
            this.markMany(members.map(m => m.id), true);
            return;
          }
          bar.toggleGroup(g.id);
          this.bar.win.setTimeout(() => this.renderList(), 260);
        });
        this.rows.push({ el: head, group: g });
        out.push(head);
      }
      lastGroup = g;
      shown += t.library ? 0 : 1;
      const hidden = filtering && !t.library && !bar.passesFilter(t, g);
      const row = h("div", "btabs-ovp-row" + (t.selected ? " btabs-cur" : "") + (g ? " btabs-member" : "")
        + (bar.marked.has(t.id) ? " btabs-marked" : "") + (hidden ? " btabs-filtered-out" : ""));
      if (hidden) {
        row.title = S("ovFilteredOut");
      }
      row.setAttribute("role", "option");
      row.setAttribute("aria-selected", bar.marked.has(t.id) ? "true" : "false");
      if (g) {
        row.style.setProperty("--g", G.colorOf(g));
      }
      let icon;
      if (t.library) {
        icon = bar.cssIcon(t.icon || "library", "tab-icon");
      }
      else if (t.isItemType) {
        icon = bar.cssIcon("item-type", "tab-icon");
        icon.dataset.itemType = bar.iconType(t);
      }
      else {
        icon = bar.cssIcon(t.icon || "document", "tab-icon");
      }
      const text = h("div", "btabs-ovp-text");
      const title = h("span", "btabs-ovp-title");
      title.textContent = t.library ? (bar.libPath || [t.title]).join(" › ") : t.title;
      text.append(title);
      const d = t.library ? null : bar.itemData(t);
      if (d) {
        const meta = [SB.Titles.authors(d, "short"), d.year, d.publication].filter(Boolean).join(" · ");
        if (meta) {
          const m = h("span", "btabs-ovp-meta");
          m.textContent = meta;
          text.append(m);
        }
      }
      // O8: the words of the search in the accent color; a hit that the row does not show marks the whole row
      if (this.query && !t.library) {
        const marked = SB.TabSearch.highlight(text, this.query);
        if (!marked || this.hitOf.get(t.id) === "item") {
          row.classList.add("btabs-hit");
        }
      }
      row.append(icon, text);
      if (!t.library) {
        const close = h("span", "btabs-ovp-close");
        close.title = S("ovCloseTab");
        close.append(SB.Icons.make(bar.doc, "close", 14));
        close.addEventListener("click", (e) => {
          e.stopPropagation();
          bar.API.close(bar.win, t.id);
          this.bar.win.setTimeout(() => this.renderList(), 50);
        });
        row.append(close);
      }
      row.addEventListener("click", e => this.onRowClick(e, t));
      this.rows.push({ el: row, tab: t });
      out.push(row);
    }
    if (!out.length) {
      const empty = h("div", "btabs-ovp-empty");
      empty.textContent = S("ovNoMatch");
      out.push(empty);
    }
    // Below the open tabs: saved groups (S1) and workspaces (S2)
    this.renderSaved(out);
    this.renderWorkspaces(out);
    this.list.replaceChildren(...out);
    this.hits.textContent = !this.query ? ""
      : SB.TabSearch.searching(this.query) ? S("ovSearching") : S("ovHits", { n: shown, total: docs.length });
    this.sortBtn.classList.toggle("btabs-on", !!(this.menu && this.menu.kind === "sort"));
    this.filterBtn.classList.toggle("btabs-on", filtering || !!(this.menu && this.menu.kind === "filter"));
    this.filterBtn.classList.toggle("btabs-active-filter", filtering);
    if (this.active >= this.rows.length) {
      this.active = this.rows.length - 1;
    }
    this.markActive();
    this.renderFoot();
  }

  renderFoot() {
    const bar = this.bar;
    const SB = this.SB;
    const S = (k, a) => SB.S(k, a);
    const h = (tag, cls) => bar.h(tag, cls);
    const n = bar.marked.size;
    this.foot.replaceChildren();
    if (!n) {
      const hint = h("span", "btabs-ovp-sel");
      if (bar.lastOrder && this.sortedBy) {
        hint.textContent = S("ovSorted", { by: this.sortedBy.by.startsWith("ranking:") ? S("sort_rankingOf", { db: this.sortedBy.by.slice(8) }) : S("sort_" + this.sortedBy.by), dir: this.sortedBy.dir === "desc" ? "↓" : "↑" });
        const undo = h("button", "btabs-ovp-btn");
        undo.textContent = S("ovUndoSort");
        undo.addEventListener("click", () => {
          bar.undoSort();
          this.sortedBy = null;
          this.renderList();
        });
        this.foot.append(hint, undo);
        return;
      }
      if (bar.filterActive()) {
        const hiddenN = bar.API.tabsForBar(bar.win).filter(t => !t.library && !bar.passesFilter(t, bar.groupOfTab.get(t.id) || null)).length;
        hint.textContent = S("ovFilterActive", { n: hiddenN });
        const clear = h("button", "btabs-ovp-btn");
        clear.textContent = S("ovClearFilter");
        clear.addEventListener("click", () => {
          bar.clearFilter();
          this.textFilter = false;
          this.renderList();
        });
        this.foot.append(hint, clear);
        return;
      }
      hint.textContent = S("ovHint");
      this.foot.append(hint);
      return;
    }
    const sel = h("span", "btabs-ovp-sel");
    sel.textContent = S("ovMarked", { n });
    const btn = (label, fn) => {
      const b = h("button", "btabs-ovp-btn");
      b.textContent = label;
      b.addEventListener("click", fn);
      return b;
    };
    this.foot.append(sel);
    if (SB.setting("groupsEnabled")) {
      this.foot.append(btn(S("ovNewGroup"), () => {
        const g = bar.groupMarked();
        this.close();
        g && SB.GroupPanel.open(bar, g.id);
      }));
      if (SB.Groups.data.groups.length) {
        const add = btn(S("ovAddToGroup") + " ▾", (e) => {
          this.groupMenu(e.currentTarget);
        });
        this.foot.append(add);
      }
    }
    this.foot.append(btn(S("ovCloseMarked"), () => {
      const ids = [...bar.marked];
      bar.clearMarks();
      bar.API.close(bar.win, ids);
      this.bar.win.setTimeout(() => this.renderList(), 50);
    }));
  }

  toolButton(icon, label, onClick) {
    const b = this.bar.h("button", "btabs-ovp-tool");
    b.title = label;
    b.setAttribute("aria-label", label);
    b.setAttribute("aria-haspopup", "true");
    b.append(this.SB.Icons.make(this.bar.doc, icon, 14));
    b.addEventListener("click", onClick);
    return b;
  }

  /** The menus of sorting and filtering lie inside the panel (a click in them does not close it). */
  toggleMenu(kind, anchor) {
    if (this.menu && this.menu.kind === kind) {
      this.closeMenu();
      return;
    }
    this.closeMenu();
    const el = this.bar.h("div", "btabs-ovp-menu btabs-menu");
    el.setAttribute("role", "menu");
    this.menu = { kind, el, anchor };
    this.panel.append(el);
    this.fillMenu();
    this.renderList();
  }

  closeMenu() {
    this.menu?.flyout?.remove();
    this.menu?.el.remove();
    this.menu = null;
    this.panel && this.renderList();
  }

  fillMenu() {
    const m = this.menu;
    if (!m) {
      return;
    }
    m.el.replaceChildren();
    m.flyout && m.flyout.remove();
    m.flyout = null;
    if (m.kind === "sort") {
      this.fillSortMenu(m.el);
    }
    else if (m.kind === "scope") {
      this.fillScopeMenu(m.el);
    }
    else {
      this.fillFilterMenu(m.el);
    }
    // Below its button, right-aligned in the panel (the menu of the search scope: left-aligned under the magnifier)
    const pr = this.panel.getBoundingClientRect();
    const ar = m.anchor.getBoundingClientRect();
    m.el.style.top = (ar.bottom - pr.top + 4) + "px";
    if (m.kind === "scope") {
      m.el.style.left = Math.max(6, ar.left - pr.left) + "px";
      m.el.style.right = "auto";
    }
    else {
      m.el.style.right = Math.max(6, pr.right - ar.right) + "px";
    }
    this.fitMenu(m.el, ar.bottom + 4);
    this.placeFlyout();
  }

  /** A menu uses the room down to the bottom of the window; it scrolls only when there is not enough. */
  fitMenu(el, top) {
    el.style.maxHeight = Math.max(160, this.bar.win.innerHeight - top - 8) + "px";
  }

  menuItem(parent, label, { checked = null, radio = false, onClick, swatch = null, count = null, disabled = false }) {
    const bar = this.bar;
    const b = bar.h("button", "btabs-mi");
    b.setAttribute("role", radio ? "menuitemradio" : checked === null ? "menuitem" : "menuitemcheckbox");
    checked !== null && b.setAttribute("aria-checked", checked ? "true" : "false");
    // As in Zotero: items that can be checked keep a 16 px place for the check mark or dot
    if (checked !== null) {
      const slot = bar.h("span", "btabs-mi-icon");
      checked && slot.append(this.SB.Kit.menuIcon(bar.doc, radio ? "radio" : "check"));
      b.append(slot);
    }
    if (swatch) {
      const dot = bar.h("span", "btabs-ovp-dot");
      dot.style.setProperty("--g", swatch);
      b.append(dot);
    }
    const l = bar.h("span", "btabs-mi-label");
    l.textContent = label;
    b.append(l);
    if (count !== null) {
      const c = bar.h("span", "btabs-mi-accel");
      c.textContent = String(count);
      b.append(c);
    }
    b.disabled = disabled;
    b.addEventListener("click", (e) => {
      e.stopPropagation();
      onClick();
    });
    parent.append(b);
    return b;
  }

  menuHead(parent, text) {
    const el = this.bar.h("div", "btabs-mcaption");
    el.textContent = text;
    parent.append(el);
  }

  /**
   * Sorting changes the order of the tabs; groups keep their places. Reading
   * time and ranking appear when they are switched on in the settings
   * (sortReading, sortRanking); without their plugin they are grayed out.
   */
  fillSortMenu(el) {
    const SB = this.SB;
    const S = (k, a) => SB.S(k, a);
    const bar = this.bar;
    this.sortDir = this.sortDir || "asc";
    this.menuHead(el, S("ovSortBy"));
    const I = SB.Integrations;
    const item = (by, label, { disabled = false, note = null } = {}) => {
      const b = this.menuItem(el, label, {
        checked: !!(this.sortedBy && this.sortedBy.by === by),
        radio: true,
        disabled,
        onClick: () => {
          const changed = bar.sortTabs(by, this.sortDir);
          this.sortedBy = changed || bar.lastOrder ? { by, dir: this.sortDir } : this.sortedBy;
          this.closeMenu();
        },
      });
      // Grayed out: the reason stands below the entry
      if (note) {
        const hint = this.bar.h("div", "btabs-ovp-mhint btabs-ovp-mnote");
        hint.textContent = note;
        el.append(hint);
      }
      return b;
    };
    for (const by of ["title", "author", "year", "recent", "opened", "annotations"]) {
      item(by, S("sort_" + by));
    }
    if (SB.setting("sortReading")) {
      const es = I.Ethereal.state();
      item("reading", S("sort_reading"), { disabled: es !== "ok", note: es === "ok" ? null : S(es === "off" ? "needEtherealOff" : "needEthereal") });
    }
    // Rankings of Publication Rankings: one entry per database that ranks an open tab
    if (SB.setting("sortRanking")) {
      const dbs = I.Rankings.available() ? this.rankingDBs() : [];
      if (dbs.length) {
        dbs.forEach(db => item("ranking:" + db, S("sort_rankingOf", { db })));
      }
      else {
        item("ranking:", S("sort_ranking"), { disabled: true, note: S(I.Rankings.available() ? "noRankings" : "needRankings") });
      }
    }
    el.append(this.bar.h("div", "btabs-msep"));
    for (const dir of ["asc", "desc"]) {
      const b = this.menuItem(el, S("sortDir_" + dir), {
        checked: this.sortDir === dir,
        radio: true,
        onClick: () => {
          this.sortDir = dir;
          if (this.sortedBy) {
            bar.sortTabs(this.sortedBy.by, dir);
            this.sortedBy.dir = dir;
          }
          this.fillMenu();
          this.renderList();
        },
      });
      b.title = S("sortDirTip");
    }
    el.append(this.bar.h("div", "btabs-msep"));
    // Back to the order before sorting
    this.menuItem(el, S("ovUndoSortMenu"), {
      disabled: !bar.lastOrder,
      onClick: () => {
        bar.undoSort();
        this.sortedBy = null;
        this.closeMenu();
      },
    });
  }

  /** Ranking databases that rank at least one open tab, in the order of the column. */
  rankingDBs() {
    const bar = this.bar;
    const dbs = [];
    for (const t of bar.API.tabsForBar(bar.win)) {
      if (!t.library) {
        for (const r of bar.facets(t).rankings) {
          dbs.includes(r.db) || dbs.push(r.db);
        }
      }
    }
    return dbs;
  }

  /** Filters hide tabs in the tab bar: type, group, collection, tag and the search text. */
  fillFilterMenu(el) {
    const SB = this.SB;
    const S = (k, a) => SB.S(k, a);
    const bar = this.bar;
    const f = bar.filter;
    const tabs = bar.API.tabsForBar(bar.win).filter(t => !t.library);
    const count = (list, valueOf) => {
      const m = new Map();
      for (const t of tabs) {
        for (const v of [].concat(valueOf(t))) {
          m.set(v, (m.get(v) || 0) + 1);
        }
      }
      return list ? list.filter(v => m.has(v)).map(v => [v, m.get(v)]) : [...m.entries()];
    };
    const toggle = (set, v) => {
      const next = new Set(set);
      next.has(v) ? next.delete(v) : next.add(v);
      return next;
    };
    const entry = (box, key, v, n, labelOf, colorOf) => {
      this.menuItem(box, labelOf(v), {
        checked: f[key].has(v),
        swatch: colorOf ? colorOf(v) : null,
        count: n,
        onClick: () => {
          bar.setFilter({ [key]: toggle(f[key], v) });
          this.fillMenu();
          this.renderList();
        },
      });
    };
    const section = (title, entries, key, labelOf, colorOf) => {
      if (!entries.length) {
        return;
      }
      this.menuHead(el, title);
      const box = this.bar.h("div", "btabs-ovp-msection");
      for (const [v, n] of entries) {
        entry(box, key, v, n, labelOf, colorOf);
      }
      el.append(box);
    };
    /*
     * Long lists (tags, rankings) take one line until they are opened: a row
     * with a chevron and the number of chosen values. Tags open with a search
     * field and the most frequent tags; chosen tags always stay visible.
     */
    this.expanded = this.expanded || new Set();
    const expandable = (title, entries, key, labelOf, { search = false, top = 0, target = el } = {}) => {
      if (!entries.length) {
        return;
      }
      const open = this.expanded.has(key);
      const row = this.menuItem(target, title, {
        count: f[key].size ? S("filterChosen", { n: f[key].size }) : String(entries.length),
        onClick: () => {
          open ? this.expanded.delete(key) : this.expanded.add(key);
          this.fillMenu();
        },
      });
      row.classList.add("btabs-mi-expander");
      row.setAttribute("aria-expanded", open ? "true" : "false");
      const chev = SB.Icons.make(bar.doc, "chevron", 8);
      chev.classList.add("btabs-mi-chev");
      row.append(chev);
      if (!open) {
        return;
      }
      const box = this.bar.h("div", "btabs-ovp-msection btabs-ovp-msub");
      let list = entries;
      if (search) {
        const field = bar.h("input", "btabs-ovp-msearch");
        field.type = "search";
        field.placeholder = S("filterSearchTags");
        field.value = this.tagQuery || "";
        field.setAttribute("no-native", "true");
        field.addEventListener("input", () => {
          this.tagQuery = field.value;
          const pos = field.selectionStart;
          this.fillMenu();
          const again = this.menu && (this.menu.flyout || this.menu.el).querySelector(".btabs-ovp-msearch");
          if (again) {
            again.focus();
            again.setSelectionRange(pos, pos);
          }
        });
        field.addEventListener("keydown", e => e.stopPropagation());
        box.append(field);
        const q = (this.tagQuery || "").trim().toLowerCase();
        list = q ? entries.filter(([v]) => String(labelOf(v)).toLowerCase().includes(q)) : entries;
      }
      const shown = top && list.length > top ? list.slice(0, top) : list;
      // Chosen values that are not among the first ones stay visible
      for (const x of list) {
        if (f[key].has(x[0]) && !shown.includes(x)) {
          shown.push(x);
        }
      }
      for (const [v, n] of shown) {
        entry(box, key, v, n, labelOf);
      }
      if (shown.length < list.length) {
        const more = this.bar.h("div", "btabs-ovp-mhint");
        more.textContent = S("filterMoreTags", { n: list.length - shown.length });
        box.append(more);
      }
      if (search && !list.length) {
        const none = this.bar.h("div", "btabs-ovp-mhint");
        none.textContent = S("filterNoTags");
        box.append(none);
      }
      target.append(box);
    };
    if (SB.setting("groupsEnabled")) {
      const groups = count(null, t => (bar.groupOfTab.get(t.id) || { id: "" }).id);
      groups.sort((a, b) => (a[0] === "") - (b[0] === ""));
      section(S("filterGroup"), groups, "groups",
        v => (v ? (SB.Groups.get(v) || { name: "?" }).name : S("filterNoGroup")),
        v => (v ? SB.Groups.colorOf(SB.Groups.get(v) || { color: 0 }) : "var(--fill-quarternary)"));
    }
    const collections = count(null, t => bar.facets(t).collections)
      .map(([id, n]) => [id, n, Zotero.Collections.get(id)]).filter(x => x[2])
      .sort((a, b) => b[1] - a[1] || a[2].name.localeCompare(b[2].name)).slice(0, 30).map(([id, n]) => [id, n]);
    section(S("filterCollection"), collections, "collections", id => Zotero.Collections.get(id).name);
    // O5: annotations, reading time (Ethereal Style, when switched on)
    const I = SB.Integrations;
    section(S("filterAnnotations"), count(["none", "some", "many"], t => I.annotationBucket(bar.facets(t).annotations)), "annotations",
      v => S("annots_" + v));
    if (SB.setting("sortReading") && I.Ethereal.available()) {
      section(S("filterReading"), count(["none", "short", "medium", "long"], t => I.Ethereal.bucket(bar.facets(t).reading)), "reading",
        v => S("reading_" + v));
    }
    // Kind of document: the five most common item types in research (book and book section together)
    section(S("filterType"), count(bar.constructor.FILTER_TYPES.map(x => x[0]), t => bar.facets(t).kind), "types",
      v => bar.constructor.kindLabel(v));
    // Last, as one line each until opened: tags (with a search) and rankings (when switched on)
    const byCount = (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]);
    const tags = count(null, t => bar.facets(t).tags).sort(byCount);
    const annTags = count(null, t => bar.facets(t).annotationTags).sort(byCount);
    const noteTags = count(null, t => bar.facets(t).noteTags).sort(byCount);
    let ranks = [];
    if (SB.setting("sortRanking") && I.Rankings.available()) {
      ranks = count(null, t => {
        const list = bar.facets(t).rankings;
        return list.length ? list.map(r => r.db + ":" + r.cls) : [""];
      });
      ranks.sort((a, b) => (a[0] === "") - (b[0] === "") || a[0].split(":")[0].localeCompare(b[0].split(":")[0])
        || I.Rankings.classIndex(a[0].split(":")[1]) - I.Rankings.classIndex(b[0].split(":")[1]));
    }
    const anyTags = tags.length || annTags.length || noteTags.length;
    if (anyTags || ranks.length) {
      el.append(this.bar.h("div", "btabs-msep"));
    }
    // Tags open beside the menu (toward the middle of the window): tags of items, of annotations, of notes
    if (anyTags) {
      const chosen = f.tags.size + f.annotationTags.size + f.noteTags.size;
      const row = this.menuItem(el, S("filterTag"), {
        count: chosen ? S("filterChosen", { n: chosen }) : String(tags.length + annTags.length + noteTags.length),
        onClick: () => {
          this.tagFlyout = !this.tagFlyout;
          this.fillMenu();
        },
      });
      row.classList.add("btabs-mi-expander", "btabs-mi-side", SB.setting("overviewPosition") === "start" ? "btabs-mi-right" : "btabs-mi-left");
      row.setAttribute("aria-expanded", this.tagFlyout ? "true" : "false");
      const chev = SB.Icons.make(bar.doc, "chevron", 8);
      chev.classList.add("btabs-mi-chev");
      row.append(chev);
      if (this.tagFlyout) {
        const fly = this.bar.h("div", "btabs-ovp-menu btabs-menu btabs-ovp-flyout");
        fly.setAttribute("role", "menu");
        this.menu.flyout = fly;
        this.menu.flyoutRow = row;
        expandable(S("filterTagItems"), tags, "tags", v => v, { search: true, top: 8, target: fly });
        expandable(S("filterTagAnnotations"), annTags, "annotationTags", v => v, { search: true, top: 8, target: fly });
        expandable(S("filterTagNotes"), noteTags, "noteTags", v => v, { search: true, top: 8, target: fly });
        if (!fly.childNodes.length) {
          const none = this.bar.h("div", "btabs-ovp-mhint");
          none.textContent = S("filterNoTags");
          fly.append(none);
        }
      }
    }
    expandable(S("filterRanking"), ranks, "rankings", v => (v ? v.replace(":", " ") : S("filterNoRanking")));
    el.append(this.bar.h("div", "btabs-msep"));
    this.menuItem(el, S("filterText"), {
      checked: this.textFilter,
      onClick: () => {
        this.textFilter = !this.textFilter;
        bar.setFilter({ text: this.textFilter ? this.query : "" });
        this.fillMenu();
        this.renderList();
      },
    });
    this.menuItem(el, S("ovClearFilter"), {
      disabled: !bar.filterActive(),
      onClick: () => {
        bar.clearFilter();
        this.textFilter = false;
        this.fillMenu();
        this.renderList();
      },
    });
  }

  /** The tag menu beside the filter menu: left of it when the button is at the right end, else right of it. */
  placeFlyout() {
    const m = this.menu;
    if (!m || !m.flyout) {
      return;
    }
    const fly = m.flyout;
    this.panel.append(fly);
    const pr = this.panel.getBoundingClientRect();
    const mr = m.el.getBoundingClientRect();
    const rr = (m.flyoutRow || m.el).getBoundingClientRect();
    const w = fly.offsetWidth || 240;
    const win = this.bar.win;
    const toLeft = this.SB.setting("overviewPosition") !== "start";
    let left = toLeft ? mr.left - w - 4 : mr.right + 4;
    // Not out of the window: the other side if there is no room
    if (left < 4 || left + w > win.innerWidth - 4) {
      left = toLeft ? mr.right + 4 : mr.left - w - 4;
    }
    left = Math.max(4, Math.min(left, win.innerWidth - w - 4));
    fly.style.left = (left - pr.left) + "px";
    fly.style.right = "auto";
    const top = Math.max(4, Math.min(rr.top - 4, win.innerHeight - fly.offsetHeight - 8));
    fly.style.top = (top - pr.top) + "px";
    this.fitMenu(fly, top);
  }

  /** S1: saved groups at the top of the list, like bookmark folders. */
  renderSaved(out) {
    const SB = this.SB;
    const G = SB.Groups;
    const bar = this.bar;
    const S = (k, a) => SB.S(k, a);
    if (!SB.setting("savedGroupsEnabled") || !G.data.saved.length) {
      return;
    }
    const list = G.data.saved.filter(x => !this.query || x.name.toLowerCase().includes(this.query));
    if (!list.length) {
      return;
    }
    const head = bar.h("div", "btabs-ovp-savedhead" + (bar.savedCollapsed ? " btabs-collapsed" : ""));
    head.append(SB.Icons.make(bar.doc, "chevron", 8));
    head.firstChild.classList.add("btabs-ovp-chev");
    const t = bar.h("span", "btabs-ovp-gname");
    t.textContent = S("ovSavedGroups");
    const c = bar.h("span", "btabs-ovp-gcount");
    c.textContent = String(list.length);
    head.append(t, c);
    head.addEventListener("click", () => {
      bar.savedCollapsed = !bar.savedCollapsed;
      this.renderList();
    });
    out.push(head);
    this.rows.push({ el: head, savedHead: true });
    if (bar.savedCollapsed) {
      return;
    }
    for (const saved of list) {
      const open = G.openOf(saved.id);
      const row = bar.h("div", "btabs-ovp-row btabs-ovp-saved");
      row.style.setProperty("--g", G.colorOf(saved));
      const icon = SB.Icons.make(bar.doc, "bookmark", 14);
      icon.classList.add("btabs-ovp-savedicon");
      const text = bar.h("div", "btabs-ovp-text");
      const name = bar.h("span", "btabs-ovp-title");
      name.textContent = SB.Groups.displayName(saved);
      const meta = bar.h("span", "btabs-ovp-meta");
      meta.textContent = S("pvTabs", { n: saved.keys.length }) + (open ? " · " + S("ovSavedOpen") : "");
      text.append(name, meta);
      row.append(icon, text);
      row.title = S(open ? "ovSavedShowTip" : "ovSavedOpenTip");
      row.addEventListener("click", () => {
        this.close();
        bar.openSaved(saved.id);
      });
      row.addEventListener("contextmenu", (e) => {
        e.preventDefault();
        this.savedMenu(saved, row, e);
      });
      out.push(row);
      this.rows.push({ el: row, saved });
    }
  }

  /** S2: workspaces below the open tabs (and the saved groups). */
  renderWorkspaces(out) {
    const SB = this.SB;
    const bar = this.bar;
    const S = (k, a) => SB.S(k, a);
    const list = SB.Workspaces.list().filter(x => !this.query || x.name.toLowerCase().includes(this.query));
    if (!list.length) {
      return;
    }
    const head = bar.h("div", "btabs-ovp-savedhead btabs-ovp-wshead" + (bar.wsCollapsed ? " btabs-collapsed" : ""));
    head.append(SB.Icons.make(bar.doc, "chevron", 8));
    head.firstChild.classList.add("btabs-ovp-chev");
    const t = bar.h("span", "btabs-ovp-gname");
    t.textContent = S("ovWorkspaces");
    const c = bar.h("span", "btabs-ovp-gcount");
    c.textContent = String(list.length);
    head.append(t, c);
    head.addEventListener("click", () => {
      bar.wsCollapsed = !bar.wsCollapsed;
      this.renderList();
    });
    out.push(head);
    this.rows.push({ el: head, wsHead: true });
    if (bar.wsCollapsed) {
      return;
    }
    for (const ws of list) {
      const row = bar.h("div", "btabs-ovp-row btabs-ovp-saved btabs-ovp-ws");
      const icon = SB.Icons.make(bar.doc, "gGrid", 14);
      icon.classList.add("btabs-ovp-savedicon");
      const text = bar.h("div", "btabs-ovp-text");
      const name = bar.h("span", "btabs-ovp-title");
      name.textContent = ws.name;
      const meta = bar.h("span", "btabs-ovp-meta");
      meta.textContent = [S("pvTabs", { n: ws.tabs.length }), ws.groups.length ? S("wsGroups", { n: ws.groups.length }) : "",
        new Date(ws.savedAt).toLocaleDateString(Zotero.locale || undefined)].filter(Boolean).join(" · ");
      text.append(name, meta);
      row.append(icon, text);
      row.title = S("wsOpenTip");
      row.addEventListener("click", () => {
        this.close();
        SB.Workspaces.open(bar.win, ws.id).catch(e => SB.logError(e));
      });
      row.addEventListener("contextmenu", (e) => {
        e.preventDefault();
        this.wsMenu(ws, row, e);
      });
      out.push(row);
      this.rows.push({ el: row, workspace: ws });
    }
  }

  /** Context menu of a workspace: open, open and close the other tabs, update, rename, delete. */
  wsMenu(ws, row, e) {
    this.closeMenu();
    // closeMenu() draws the list again: the row of the click is a new element now
    row = (this.rows.find(r => r.workspace && r.workspace.id === ws.id) || {}).el || row;
    const SB = this.SB;
    const W = SB.Workspaces;
    const S = k => SB.S(k);
    const el = this.bar.h("div", "btabs-ovp-menu btabs-menu");
    this.menu = { kind: "ws", el, anchor: row };
    this.panel.append(el);
    const win = this.bar.win;
    const run = p => p && p.catch && p.catch(e => SB.logError(e));
    this.menuItem(el, S("wsOpen"), { onClick: () => { this.close(); run(W.open(win, ws.id)); } });
    this.menuItem(el, S("wsOpenReplace"), { onClick: () => { this.close(); run(W.open(win, ws.id, { replace: true })); } });
    this.menuItem(el, S("wsUpdate"), { onClick: () => { W.update(win, ws.id); this.closeMenu(); } });
    this.menuItem(el, S("savedRename"), { onClick: () => { this.closeMenu(); this.renameSaved(ws, true); } });
    this.menuItem(el, S("savedDelete"), { onClick: () => { SB.Groups.deleteWorkspace(ws.id); this.closeMenu(); } });
    this.placeContextMenu(el, e, row);
  }

  /** Context menu of a saved group: open, update from the open group, rename, delete. */
  savedMenu(saved, row, e) {
    this.closeMenu();
    // closeMenu() draws the list again: the row of the click is a new element now
    row = (this.rows.find(r => r.saved && r.saved.id === saved.id) || {}).el || row;
    const SB = this.SB;
    const G = SB.Groups;
    const S = k => SB.S(k);
    const el = this.bar.h("div", "btabs-ovp-menu btabs-menu");
    this.menu = { kind: "saved", el, anchor: row };
    this.panel.append(el);
    const open = G.openOf(saved.id);
    this.menuItem(el, S(open ? "savedShow" : "savedOpen"), {
      onClick: () => {
        this.close();
        this.bar.openSaved(saved.id);
      },
    });
    if (open) {
      this.menuItem(el, S("savedUpdate"), {
        onClick: () => {
          G.saveGroup(open.id);
          this.closeMenu();
        },
      });
    }
    this.menuItem(el, S("savedRename"), {
      onClick: () => {
        this.closeMenu();
        this.renameSaved(saved);
      },
    });
    this.menuItem(el, S("savedDelete"), {
      onClick: () => {
        G.deleteSaved(saved.id);
        this.closeMenu();
      },
    });
    this.placeContextMenu(el, e, row);
  }

  /**
   * A context menu of a row opens at the pointer, like Zotero's context
   * menus (from the keyboard: below the row). It stays inside the panel
   * horizontally and inside the window vertically.
   */
  placeContextMenu(el, e, row) {
    this.menu.anchor = row;
    const pr = this.panel.getBoundingClientRect();
    const rr = row.getBoundingClientRect();
    const byPointer = e && (e.clientX || e.clientY);
    const x = byPointer ? e.clientX : rr.left + 24;
    let y = byPointer ? e.clientY : rr.bottom;
    el.style.right = "auto";
    const w = el.offsetWidth;
    el.style.left = Math.max(6, Math.min(x - pr.left, pr.width - w - 6)) + "px";
    // Not enough room below: open upwards from the pointer
    const h = el.offsetHeight;
    const winH = this.bar.win.innerHeight;
    if (y + h + 8 > winH && y - h - 2 > 8) {
      y = y - h - 2;
    }
    el.style.top = (y - pr.top + 2) + "px";
    this.fitMenu(el, y + 2);
  }

  /** Rename a saved group in its row (plain text field, Enter saves, Esc keeps the name). */
  renameSaved(saved, workspace = false) {
    const r = (this.rows || []).find(x => (workspace ? x.workspace : x.saved) && (workspace ? x.workspace : x.saved).id === saved.id);
    if (!r) {
      return;
    }
    const title = r.el.querySelector(".btabs-ovp-title");
    const input = this.bar.h("input", "btabs-ovp-rename");
    input.setAttribute("no-native", "true");
    input.value = saved.name;
    title.replaceWith(input);
    input.focus();
    input.select();
    let done = false;
    const finish = (keep) => {
      if (done) {
        return;
      }
      done = true;
      keep && (workspace ? this.SB.Groups.renameWorkspace(saved.id, input.value) : this.SB.Groups.renameSaved(saved.id, input.value));
      this.renderList();
    };
    input.addEventListener("click", e => e.stopPropagation());
    input.addEventListener("keydown", (e) => {
      e.stopPropagation();
      if (e.key === "Enter") {
        finish(true);
      }
      else if (e.key === "Escape") {
        finish(false);
      }
    });
    input.addEventListener("blur", () => finish(true));
  }

  /** Menu with the groups for “Add to Group”. */
  groupMenu(anchor) {
    const bar = this.bar;
    const SB = this.SB;
    const doc = bar.doc;
    const popup = doc.createXULElement("menupopup");
    for (const g of SB.Groups.data.groups) {
      const mi = doc.createXULElement("menuitem");
      mi.className = "menuitem-iconic";
      mi.setAttribute("label", this.SB.Groups.displayName(g));
      mi.setAttribute("image", SB.Menus.dot(SB.Groups.colorOf(g)));
      mi.addEventListener("command", () => {
        SB.Groups.placeMany(bar.markedKeys(), g.id);
        bar.clearMarks();
        this.renderList();
      });
      popup.append(mi);
    }
    (doc.getElementById("mainPopupSet") || doc.documentElement).append(popup);
    popup.addEventListener("popuphidden", (e) => {
      if (e.target === popup) {
        popup.remove();
      }
    });
    popup.openPopup(anchor, "before_start", 0, -2, false, false);
  }

  onRowClick(e, t) {
    const bar = this.bar;
    const accel = Zotero.isMac ? e.metaKey : e.ctrlKey;
    if (!t.library && (accel || e.shiftKey)) {
      if (e.shiftKey && this.anchorID) {
        const ids = this.rows.filter(r => r.tab && !r.tab.library).map(r => r.tab.id);
        const a = ids.indexOf(this.anchorID);
        const b = ids.indexOf(t.id);
        if (a >= 0 && b >= 0) {
          this.markMany(ids.slice(Math.min(a, b), Math.max(a, b) + 1), true);
          return;
        }
      }
      bar.toggleMark(t.id);
      this.anchorID = t.id;
      this.renderList();
      return;
    }
    bar.clearMarks();
    this.close();
    bar.API.select(bar.win, t.id);
  }

  markMany(ids, on) {
    for (const id of ids) {
      if (on) {
        this.bar.marked.add(id);
      }
      else {
        this.bar.marked.delete(id);
      }
    }
    this.bar.render();
    this.renderList();
  }

  markActive() {
    (this.rows || []).forEach((r, i) => r.el.classList.toggle("btabs-active", i === this.active));
    const r = this.rows && this.rows[this.active];
    r && r.el.scrollIntoView({ block: "nearest" });
  }

  onKey(e) {
    const rows = this.rows || [];
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      if (this.menu) {
        this.closeMenu();
      }
      else if (this.search.value && !this.textFilter) {
        this.search.value = "";
        this.query = "";
        this.renderList();
      }
      else {
        this.close();
        this.SB.TabsAPI.refocus(this.bar.win);
      }
      return;
    }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!rows.length) {
        return;
      }
      const d = e.key === "ArrowDown" ? 1 : -1;
      this.active = this.active < 0 ? (d > 0 ? 0 : rows.length - 1) : (this.active + d + rows.length) % rows.length;
      this.markActive();
      return;
    }
    if (e.key === "Enter") {
      e.preventDefault();
      const r = rows[this.active >= 0 ? this.active : 0];
      if (!r) {
        return;
      }
      if (r.saved) {
        this.close();
        this.bar.openSaved(r.saved.id);
      }
      else if (r.workspace) {
        this.close();
        this.SB.Workspaces.open(this.bar.win, r.workspace.id).catch(err => this.SB.logError(err));
      }
      else if (r.savedHead) {
        this.bar.savedCollapsed = !this.bar.savedCollapsed;
        this.renderList();
      }
      else if (r.wsHead) {
        this.bar.wsCollapsed = !this.bar.wsCollapsed;
        this.renderList();
      }
      else if (r.group) {
        this.bar.toggleGroup(r.group.id);
        this.bar.win.setTimeout(() => this.renderList(), 260);
      }
      else {
        this.onRowClick({ ctrlKey: e.ctrlKey, metaKey: e.metaKey, shiftKey: e.shiftKey }, r.tab);
      }
      return;
    }
    if (e.key === " " && e.target !== this.search && this.active >= 0) {
      e.preventDefault();
      const r = rows[this.active];
      if (r && r.tab && !r.tab.library) {
        this.bar.toggleMark(r.tab.id);
        this.renderList();
      }
      return;
    }
    // Ctrl/Cmd+F: back to the search field (as in Zotero's list)
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "f") {
      e.preventDefault();
      this.search.focus();
      this.search.select();
    }
  }
};
