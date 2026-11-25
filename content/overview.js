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
.btabs-ov { appearance: none; -moz-appearance: none; flex: none; display: inline-flex; align-items: center; justify-content: center; gap: 4px;
  box-sizing: border-box; height: var(--btabs-h); min-width: var(--btabs-h); margin: 0 2px; padding: 0 7px; border: 0; border-radius: 5px;
  font: inherit; font-weight: 400; line-height: 1; font-variant-numeric: tabular-nums; color: var(--fill-secondary);
  background: transparent; box-shadow: none; transition: background-color .1s ease-out, box-shadow .1s ease-out; -moz-window-dragging: no-drag; }
/* Flat like a tab that is not selected; raised like the selected tab on hover and while its list is open */
.btabs-ov:hover, .btabs-ov.btabs-open { background: var(--material-button); box-shadow: 0 0 0 .5px rgba(0,0,0,.05), 0 .5px 2.5px rgba(0,0,0,.3); }
.btabs-ov:active { background: var(--fill-quinary); box-shadow: none; }
.btabs-ovp:focus { outline: none; }
.btabs-ov:focus-visible { outline: var(--focus-border, 2px solid var(--accent-blue)); outline-offset: 1px; }
.btabs-ov .btabs-ov-count { display: block; min-width: 1ch; text-align: center; }
/* Stack before the number, in the color of the library icon (setting “Color of the icons”) */
.btabs-ov .btabs-ov-stack { color: var(--btabs-icon-color, var(--accent-blue)); }
/* A filter hides tabs: a dot on the button */
.btabs-ov { position: relative; }
.btabs-filtering .btabs-ov::after { content: ""; position: absolute; top: 3px; inset-inline-end: 3px; width: 6px; height: 6px; border-radius: 50%;
  background: var(--btabs-accent); box-shadow: 0 0 0 1.5px var(--material-tabbar); }
.btabs-ov svg { display: block; flex: none; }
.btabs-ov-start { margin-inline-end: 6px; }
/* The list, in the style of Zotero's “List All Tabs” */
.btabs-ovp { position: fixed; z-index: 2147483645; box-sizing: border-box; display: flex; flex-direction: column; gap: 6px; width: 380px; padding: 8px;
  max-height: min(70vh, 600px); border-radius: 8px; overflow: visible; font: menu; color: var(--fill-primary, MenuText);
  background-color: Canvas; background-image: linear-gradient(var(--material-sidepane, Canvas), var(--material-sidepane, Canvas));
  border: var(--material-border-quarternary, 1px solid rgba(127,127,127,.35)); box-shadow: 0 8px 24px rgba(0,0,0,.24); -moz-window-dragging: no-drag; }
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
#btabs-ov-filter, #btabs-ov-filter:focus, #btabs-ov-filter:focus-visible, #btabs-ov-filter:hover {
  -moz-appearance: none !important; appearance: none !important; flex: 1; min-width: 0; height: 100%; box-sizing: border-box;
  margin: 0 !important; padding: 0 !important; border: 0 !important; border-radius: 0 !important; outline: none !important; box-shadow: none !important;
  background: transparent !important; color: inherit; font: inherit; }
#btabs-ov-filter::placeholder { color: var(--fill-secondary, GrayText); opacity: 1; }
/* O6: search field pulled out of the button; both form one element in the height of the tabs */
.btabs-ovs { position: relative; flex: none; display: flex; align-items: center; margin: 0 2px; border-radius: 5px; -moz-window-dragging: no-drag; }
.btabs-ovs > .btabs-ov { margin: 0; }
.btabs-ovs.btabs-ovs-start { margin-inline-end: 6px; }
.btabs-ovs-open { box-shadow: inset 0 0 0 1px var(--fill-quarternary, rgba(0,0,0,.15)); transition: background-color .1s ease-out, box-shadow .1s ease-out; }
/* Not active: the color of the tab bar. Cursor in the field: the color of the selected library tab and the accent ring */
.btabs-ovs-open.btabs-ovs-active { background: var(--material-button); box-shadow: 0 0 0 2px var(--color-accent, var(--accent-blue, #4072e5)); }
/* While the list lies over it */
.btabs-ovs-covered { visibility: hidden; }
.btabs-ovs-field { flex: none; display: flex; align-items: center; gap: 5px; box-sizing: border-box; height: var(--btabs-h); min-width: 0;
  padding: 0 6px 0 8px; cursor: text; color: var(--fill-primary, FieldText); }
.btabs-ovs-field.btabs-ovs-collapsed { width: 0 !important; padding-inline: 0; border-inline-width: 0 !important; overflow: hidden; }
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
.btabs-ovs-grip { position: absolute; top: 0; bottom: 0; inset-inline-start: -5px; width: 8px; cursor: ew-resize; z-index: 6; }
.btabs-ovs-start > .btabs-ovs-grip { inset-inline-start: auto; inset-inline-end: -5px; }
/* The list opened from the field lies over it, from the outer edge of the field to the outer edge of the button */
.btabs-ovp-inline { max-height: min(60vh, 520px); }
/* It grows out of the field and shrinks back into it */
.btabs-ovp-inline.btabs-ovp-anim { transition: width .16s ease-out, left .16s ease-out; }
.btabs-ovp-inline > .btabs-ovp-list, .btabs-ovp-inline > .btabs-ovp-foot { transition: opacity .16s ease-out; }
.btabs-ovp-enter > .btabs-ovp-list, .btabs-ovp-enter > .btabs-ovp-foot { opacity: 0; }
.btabs-ovp-leave { pointer-events: none; }
.btabs-ovp-leave > .btabs-ovp-list, .btabs-ovp-leave > .btabs-ovp-foot { display: none; }
.btabs-ovp-leave .btabs-ovp-top > :not(.btabs-ovp-search) { opacity: 0; transition: opacity .1s ease-out; }
@media (prefers-reduced-motion: reduce) {
  .btabs-ovs-anim > .btabs-ovs-field, .btabs-ovp-inline.btabs-ovp-anim, .btabs-ovp-inline > .btabs-ovp-list, .btabs-ovp-inline > .btabs-ovp-foot { transition: none !important; }
}
.btabs-ovp-tool.btabs-ovp-count { width: auto; min-width: 26px; gap: 3px; padding: 0 6px; font-variant-numeric: tabular-nums; }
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
  background: var(--btabs-accent, var(--accent-blue)); box-shadow: 0 0 0 1.5px var(--material-sidepane, Canvas); }
.btabs-ovp-tool:focus-visible { outline: var(--focus-border, 2px solid var(--accent-blue)); outline-offset: -2px; }
.btabs-ovp-menu { position: absolute; z-index: 3; min-width: 220px; max-width: 300px; max-height: min(60vh, 460px); overflow-y: auto; scrollbar-width: thin; }
.btabs-mi .btabs-ovp-dot { flex: none; }
.btabs-ovp-mhint { padding: 4px 9px 2px 33px; font-size: 11px; color: var(--fill-secondary, GrayText); white-space: normal; }
.btabs-ovp-mhint.btabs-ovp-mnote { padding-top: 0; margin-top: -2px; }
/* Tags and rankings: one line until opened, then indented below it */
.btabs-mi-expander .btabs-mi-chev { flex: none; margin-inline-start: 6px; color: var(--fill-secondary, GrayText); transform: rotate(-90deg); transition: transform .12s ease-out; }
.btabs-mi-expander[aria-expanded="true"] .btabs-mi-chev { transform: none; }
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

  /** The button with the number of open documents. */
  button() {
    const b = this.bar.h("button", "btabs-ov");
    b.setAttribute("aria-haspopup", "menu");
    this.count = this.bar.h("span", "btabs-ov-count");
    const stack = this.SB.Icons.make(this.bar.doc, "gStack", 14);
    stack.classList.add("btabs-ov-stack");
    b.append(stack, this.count, this.SB.Icons.make(this.bar.doc, "chevron", 8));
    b.addEventListener("mousedown", e => e.stopPropagation());
    // Hover: the list of open tabs; click: the menu with actions
    b.addEventListener("mouseenter", () => this.hoverEnter());
    b.addEventListener("mouseleave", () => this.hoverLeave());
    b.addEventListener("click", () => this.actionMenu(this.group && this.group.isConnected ? this.group : b));
    b.addEventListener("dblclick", e => e.preventDefault());
    this.btn = b;
    this.updateCount();
    return b;
  }

  updateCount() {
    if (!this.count) {
      return;
    }
    const n = this.bar.API.tabsForBar(this.bar.win).filter(t => !t.library).length;
    // A small joke for very many tabs
    this.count.textContent = n > 50 ? "xD" : String(n);
    this.btn.setAttribute("aria-label", this.SB.S("ovTip") + " (" + n + ")");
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
    const field = bar.h("label", "btabs-ovs-field");
    field.style.width = SB.setting("overviewSearchWidth") + "px";
    field.classList.toggle("btabs-ovs-collapsed", !open);
    const input = bar.h("input", "btabs-ovs-input");
    input.disabled = !open;
    input.type = "text";
    input.spellcheck = false;
    input.setAttribute("no-native", "true");
    input.placeholder = SB.S("ovSearch");
    input.setAttribute("aria-label", SB.S("ovSearch"));
    field.append(SB.Icons.make(bar.doc, "search", 14), input);
    // Clicks and keys stay in the field: no selection of a tab, no window dragging, no tab navigation of Zotero
    field.addEventListener("mousedown", e => e.stopPropagation());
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
    const start = SB.setting("overviewPosition") === "start";
    const rtl = bar.win.getComputedStyle(group).direction === "rtl";
    // At the right end the field grows to the left, before the library tab to the right
    const dir = (start ? 1 : -1) * (rtl ? -1 : 1);
    const wasOpen = SB.setting("overviewSearchOpen");
    const startW = wasOpen ? SB.setting("overviewSearchWidth") : 0;
    const third = Math.round(rule.min / 3);
    let open = wasOpen;
    let w = wasOpen ? startW : rule.min;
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
        if (open && p < Math.min(rule.min - third, openedAt - third)) {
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
          w = Math.round(Math.max(rule.min, Math.min(rule.max, p)));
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

  // --- Opening on hover ---
  // The list opens while the pointer rests on the button and closes shortly
  // after the pointer has left button and list, unless it is in use (a click,
  // a key or the focus inside it): then a click outside closes it.

  get HOVER_OPEN() {
    return 300;
  }

  get HOVER_CLOSE() {
    return 350;
  }

  hoverEnter() {
    this.cancelHoverClose();
    if (this.panel || this.hoverTimer || this.bar.drag || this.bar.bar.classList.contains("btabs-resizing")) {
      return;
    }
    this.hoverTimer = this.bar.win.setTimeout(() => {
      this.hoverTimer = null;
      if (!this.panel && this.btn && this.btn.matches(":hover") && !this.actionsOpen) {
        this.open({ inline: this.inlineAvailable(), hover: true });
      }
    }, this.HOVER_OPEN);
  }

  hoverLeave() {
    if (this.hoverTimer) {
      this.bar.win.clearTimeout(this.hoverTimer);
      this.hoverTimer = null;
    }
    if (!this.panel || this.engaged) {
      return;
    }
    this.cancelHoverClose();
    this.leaveTimer = this.bar.win.setTimeout(() => {
      this.leaveTimer = null;
      if (this.panel && !this.engaged && !this.pointerInside()) {
        this.close();
      }
    }, this.HOVER_CLOSE);
  }

  cancelHoverClose() {
    if (this.leaveTimer) {
      this.bar.win.clearTimeout(this.leaveTimer);
      this.leaveTimer = null;
    }
  }

  pointerInside() {
    const over = el => !!(el && el.isConnected && el.matches(":hover"));
    return over(this.panel) || over(this.btn) || (this.menu && over(this.menu.el));
  }

  /** The list is in use: it no longer closes when the pointer leaves it. */
  engage() {
    this.engaged = true;
    this.cancelHoverClose();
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
    const G = SB.Groups;
    const doc = bar.doc;
    const S = (k, a) => SB.S(k, a);
    if (this.hoverTimer) {
      bar.win.clearTimeout(this.hoverTimer);
      this.hoverTimer = null;
    }
    this.close();
    bar.hideTip();
    doc.getElementById("btabs-ov-actions")?.remove();
    const popup = doc.createXULElement("menupopup");
    popup.id = "btabs-ov-actions";
    const item = (parent, label, fn, disabled = false) => {
      const mi = doc.createXULElement("menuitem");
      mi.setAttribute("label", label);
      if (disabled) {
        mi.setAttribute("disabled", "true");
      }
      mi.addEventListener("command", () => {
        try {
          fn();
        }
        catch (e) {
          SB.logError(e);
        }
      });
      parent.append(mi);
      return mi;
    };
    const sep = parent => parent.append(doc.createXULElement("menuseparator"));
    const sub = (label, disabled = false) => {
      const menu = doc.createXULElement("menu");
      menu.setAttribute("label", label);
      if (disabled) {
        menu.setAttribute("disabled", "true");
      }
      const p = doc.createXULElement("menupopup");
      menu.append(p);
      popup.append(menu);
      return p;
    };
    const tabs = bar.API.tabsForBar(bar.win).filter(t => !t.library);
    const keyOf = t => G.keyOf(t.itemID);
    const groupsOn = SB.setting("groupsEnabled");
    const groups = G.data.groups.filter(g => !G.isPinnedGroup(g.id) && tabs.some(t => g.members.includes(keyOf(t))));
    const free = tabs.filter(t => t.itemID && keyOf(t) && !G.groupOfKey(keyOf(t)) && !G.isPinnedKey(keyOf(t)));

    // Groups
    item(popup, S("actCollapseAll"), () => bar.setAllCollapsed(true), !groupsOn || !groups.some(g => !g.collapsed));
    item(popup, S("actExpandAll"), () => bar.setAllCollapsed(false), !groupsOn || !groups.some(g => g.collapsed));
    const by = sub(S("actGroupBy"), !groupsOn || !free.length);
    for (const mode of ["collection", "subcollection", "tags", "itemType"]) {
      item(by, S("actBy_" + mode), () => bar.groupAllBy(mode));
    }
    item(popup, S("actUngroupAll"), () => G.ungroupAll(), !G.data.groups.length);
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
    // Tabs and windows
    item(popup, S("actUnload"), () => bar.API.unloadInactive(bar.win), !bar.API.countUnloadable(bar.win));
    if (bar.API.features.readerWindows) {
      item(popup, S("actAllToMain"), () => SB.Windows.allToMain().catch(e => SB.logError(e)), !SB.Windows.countDocWindows());
    }
    item(popup, S("actCloseAll"), () => bar.closeAllTabs(), !tabs.some(t => !(keyOf(t) && G.isPinnedKey(keyOf(t)))));

    (doc.getElementById("mainPopupSet") || doc.documentElement).append(popup);
    this.actionsOpen = true;
    popup.addEventListener("popuphidden", (e) => {
      if (e.target === popup) {
        this.actionsOpen = false;
        popup.remove();
      }
    });
    const start = SB.setting("overviewPosition") === "start";
    popup.openPopup(anchor, start ? "after_start" : "after_end", 0, 2, false, false);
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
  open({ inline = false, hover = false } = {}) {
    const bar = this.bar;
    const SB = this.SB;
    inline = inline && this.inlineAvailable();
    this.finishClosing();
    this.cancelHoverClose();
    if (this.panel) {
      if (!!this.inline === inline) {
        if (!hover) {
          this.engage();
          this.search.focus();
        }
        return;
      }
      this.close();
    }
    this.inline = inline;
    // Opened on hover: not in use yet (closes when the pointer leaves); by typing or the keyboard: in use
    this.engaged = !hover;
    bar.hideTip();
    SB.GroupPanel.close(true);
    const h = (tag, cls) => bar.h(tag, cls);
    const panel = h("div", "btabs-ovp");
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", SB.S("ovTip"));
    const box = h("label", "btabs-ovp-search");
    this.search = h("input");
    this.search.id = "btabs-ov-filter";
    this.search.type = "text";
    this.search.spellcheck = false;
    this.search.setAttribute("no-native", "true"); // without Zotero's input style on Windows
    this.search.placeholder = SB.S("ovSearch");
    this.search.value = "";
    this.query = "";
    this.hits = h("span", "btabs-ovp-hits");
    // Focus ring around the whole field (a class as well, in case :focus-within does not reach the label)
    this.search.addEventListener("focus", () => box.classList.add("btabs-focus"));
    this.search.addEventListener("blur", () => box.classList.remove("btabs-focus"));
    const loupe = SB.Icons.make(bar.doc, "search", 14);
    box.append(loupe, this.search, this.hits);
    // O3, O4: sort and filter beside the search field
    const top = h("div", "btabs-ovp-top");
    this.sortBtn = this.toolButton("sort", SB.S("ovSort"), e => this.toggleMenu("sort", e.currentTarget));
    this.sortBtn.title = SB.S("ovSortTip");
    this.filterBtn = this.toolButton("filter", SB.S("ovFilter"), e => this.toggleMenu("filter", e.currentTarget));
    top.append(box, this.sortBtn, this.filterBtn);
    if (inline) {
      // The content of the button: the number of open tabs; a click closes the list
      const count = h("button", "btabs-ovp-tool btabs-ovp-count");
      count.title = SB.S("ovActionsTip");
      this.countText = h("span", "btabs-ov-count");
      this.countText.textContent = this.count ? this.count.textContent : "";
      count.append(this.countText, SB.Icons.make(bar.doc, "chevron", 8));
      count.addEventListener("click", () => this.actionMenu(this.group && this.group.isConnected ? this.group : count));
      top.append(count);
    }
    this.list = h("div", "btabs-ovp-list");
    this.list.setAttribute("role", "listbox");
    this.list.setAttribute("aria-multiselectable", "true");
    this.foot = h("div", "btabs-ovp-foot");
    if (inline) {
      panel.classList.add("btabs-ovp-inline");
      panel.append(top, this.list, this.foot);
    }
    else {
      panel.append(top, this.list, this.foot, this.widthGrip(panel));
      panel.style.width = SB.setting("overviewWidth") + "px";
    }
    this.panel = panel;
    bar.bar.append(panel);
    if (inline) {
      // Smallest width: the smallest width of the field in the tab bar, and beside it sort, filter and number
      const win = bar.win;
      const tools = [...top.children].filter(c => c !== box);
      const gap = parseFloat(win.getComputedStyle(top).columnGap) || 4;
      const boxGap = parseFloat(win.getComputedStyle(box).marginInlineEnd) || 0;
      const toolsW = tools.reduce((sum, c) => sum + c.getBoundingClientRect().width, 0);
      this.inlineMinWidth = Math.ceil(SB.SCHEMA.overviewSearchWidth.min + toolsW + gap * tools.length + boxGap + 18);
      this.group.classList.add("btabs-ovs-covered");
    }
    else {
      this.btn && this.btn.classList.add("btabs-open");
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
    // Any use keeps the list open; leaving it closes a list that is not in use
    panel.addEventListener("mousedown", () => this.engage(), true);
    panel.addEventListener("keydown", () => this.engage(), true);
    panel.addEventListener("focusin", () => this.engage());
    panel.addEventListener("mouseenter", () => this.cancelHoverClose());
    panel.addEventListener("mouseleave", () => this.hoverLeave());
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
    if (!hover) {
      this.search.focus();
    }
    if (inline) {
      const end = this.search.value.length;
      !hover && this.search.setSelectionRange(end, end);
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
      if (this.menu && !this.menu.el.contains(e.target) && !this.menu.anchor.contains(e.target)) {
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
    this.menu = null;
    this.cleanup && this.cleanup();
    this.cleanup = null;
    const panel = this.panel;
    this.panel = null;
    this.countText = null;
    this.engaged = false;
    this.cancelHoverClose();
    this.btn && this.btn.classList.remove("btabs-open");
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

  reducedMotion() {
    try {
      return this.bar.win.matchMedia("(prefers-reduced-motion: reduce)").matches;
    }
    catch (e) {
      return false;
    }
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
    const width = Math.max(from.width, this.inlineMinWidth || 0);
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
      return;
    }
    const anchor = (this.btn && this.btn.isConnected ? this.btn : this.bar.bar).getBoundingClientRect();
    const w = p.offsetWidth || 400;
    let left = this.SB.setting("overviewPosition") === "start" ? anchor.left : anchor.right - w;
    left = Math.max(4, Math.min(left, win.innerWidth - w - 4));
    p.style.left = left + "px";
    p.style.top = (anchor.bottom + 6) + "px";
  }

  /**
   * Grip on the free edge of the list (left if the list hangs from the
   * button at the right end): dragging changes its width within the limits
   * of the setting “Width of the list” and stores it.
   */
  widthGrip(panel) {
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
          w = Math.round(Math.max(rule.min, Math.min(rule.max, startW + dx * (atEnd ? -1 : 1))));
          panel.style.width = w + "px";
        },
        onEnd: () => {
          panel.style.right = "";
          this.position();
          if (w !== startW) {
            SB.Store.setSetting("overviewWidth", w);
          }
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
    const hay = this.haystack(t, group);
    return this.query.split(/\s+/).every(w => hay.includes(w));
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
    this.renderSaved(out);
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
        name.textContent = g.name;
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
    if (!out.some(el => !el.classList.contains("btabs-ovp-saved") && !el.classList.contains("btabs-ovp-savedhead"))) {
      const empty = h("div", "btabs-ovp-empty");
      empty.textContent = S("ovNoMatch");
      out.push(empty);
    }
    this.list.replaceChildren(...out);
    this.hits.textContent = this.query ? S("ovHits", { n: shown, total: docs.length }) : "";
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
    if (m.kind === "sort") {
      this.fillSortMenu(m.el);
    }
    else {
      this.fillFilterMenu(m.el);
    }
    // Below its button, right-aligned in the panel
    const pr = this.panel.getBoundingClientRect();
    const ar = m.anchor.getBoundingClientRect();
    m.el.style.top = (ar.bottom - pr.top + 4) + "px";
    m.el.style.right = Math.max(6, pr.right - ar.right) + "px";
  }

  menuItem(parent, label, { checked = null, radio = false, onClick, swatch = null, count = null, disabled = false }) {
    const bar = this.bar;
    const b = bar.h("button", "btabs-mi");
    b.setAttribute("role", radio ? "menuitemradio" : checked === null ? "menuitem" : "menuitemcheckbox");
    checked !== null && b.setAttribute("aria-checked", checked ? "true" : "false");
    // As in Zotero: items that can be checked keep a 16 px place for the check mark or dot
    if (checked !== null) {
      const slot = bar.h("span", "btabs-mi-icon");
      checked && slot.append(this.SB.MenuStyle.icon(bar.doc, radio ? "radio" : "check"));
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
    const expandable = (title, entries, key, labelOf, { search = false, top = 0 } = {}) => {
      if (!entries.length) {
        return;
      }
      const open = this.expanded.has(key);
      const row = this.menuItem(el, title, {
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
          const again = this.menu && this.menu.el.querySelector(".btabs-ovp-msearch");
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
      el.append(box);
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
    const tags = count(null, t => bar.facets(t).tags).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    let ranks = [];
    if (SB.setting("sortRanking") && I.Rankings.available()) {
      ranks = count(null, t => {
        const list = bar.facets(t).rankings;
        return list.length ? list.map(r => r.db + ":" + r.cls) : [""];
      });
      ranks.sort((a, b) => (a[0] === "") - (b[0] === "") || a[0].split(":")[0].localeCompare(b[0].split(":")[0])
        || I.Rankings.classIndex(a[0].split(":")[1]) - I.Rankings.classIndex(b[0].split(":")[1]));
    }
    if (tags.length || ranks.length) {
      el.append(this.bar.h("div", "btabs-msep"));
    }
    expandable(S("filterTag"), tags, "tags", v => v, { search: true, top: 8 });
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
      name.textContent = saved.name;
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
        this.savedMenu(saved, row);
      });
      out.push(row);
      this.rows.push({ el: row, saved });
    }
  }

  /** Context menu of a saved group: open, update from the open group, rename, delete. */
  savedMenu(saved, row) {
    this.closeMenu();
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
    const pr = this.panel.getBoundingClientRect();
    const rr = row.getBoundingClientRect();
    el.style.top = (rr.bottom - pr.top + 2) + "px";
    el.style.right = "12px";
  }

  /** Rename a saved group in its row (plain text field, Enter saves, Esc keeps the name). */
  renameSaved(saved) {
    const r = (this.rows || []).find(x => x.saved && x.saved.id === saved.id);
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
      keep && this.SB.Groups.renameSaved(saved.id, input.value);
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
      mi.setAttribute("label", g.name);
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
      else if (r.savedHead) {
        this.bar.savedCollapsed = !this.bar.savedCollapsed;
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
