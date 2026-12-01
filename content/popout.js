/* Better Tabs – list of a collapsed or pinned group (roadmap V1–V4)
 *
 * Hovering over a collapsed group tab opens, after a short delay, a
 * vertical list of its tabs below it. A pinned group shows its name first
 * and the list a moment later (two stages, V4); a click on it opens the
 * list at once. With many tabs the list scrolls or shows several columns.
 * Tabs can be dragged inside the list, from the list onto the tab bar, and
 * from the tab bar into the list (V3).
 */

/* global Zotero, BetterTabs */

BetterTabs.Popout = class {
  constructor(bar) {
    this.bar = bar;
    this.SB = BetterTabs;
    this.el = null;
    this.groupID = null;
    this.anchor = null;
    this.timer = null;
    this.closeTimer = null;
  }

  /** Limits of the width “Fitting”. */
  static get FIT_MIN() {
    return 180;
  }

  static get FIT_MAX() {
    return 480;
  }

  static get CSS() {
    return `
.btabs-pop { position: fixed; z-index: 2147483644; box-sizing: border-box; display: flex; flex-direction: column; gap: 2px; padding: 4px;
  max-height: calc(100vh - 16px); overflow-y: auto; overflow-x: hidden; border-radius: 8px; font: menu; color: var(--fill-primary, MenuText);
  background-color: Canvas; background-image: linear-gradient(var(--material-sidepane, Canvas), var(--material-sidepane, Canvas));
  border: var(--material-border-quarternary, 1px solid rgba(127,127,127,.35)); box-shadow: 0 8px 24px rgba(0,0,0,.22);
  -moz-window-dragging: no-drag; scrollbar-width: thin; }
.btabs-pop.btabs-pop-matrix { display: grid; grid-auto-flow: column; grid-template-rows: repeat(var(--rows), auto); overflow-x: auto; overflow-y: hidden; max-width: calc(100vw - 16px); }
.btabs-pop-head { display: flex; align-items: center; gap: 6px; padding: 3px 6px 4px; font-weight: 600; color: var(--fill-primary); }
.btabs-pop-head .btabs-ovp-dot { flex: none; }
.btabs-pop-row { position: relative; box-sizing: border-box; display: flex; align-items: center; gap: 6px; height: 28px; padding: 0 26px 0 8px;
  border-radius: 5px; cursor: default; white-space: nowrap; }
.btabs-pop-small .btabs-pop-row { height: 22px; font-size: .92em; }
.btabs-pop-row:hover { background: var(--fill-quinary, rgba(0,0,0,.07)); }
.btabs-pop-row.btabs-cur { background: var(--material-button, #fff); box-shadow: 0 0 0 .5px rgba(0,0,0,.05), 0 .5px 2.5px rgba(0,0,0,.3); }
.btabs-pop-row.dragging { opacity: .45; }
.btabs-pop-row::before { content: ""; position: absolute; left: 2px; top: 6px; bottom: 6px; width: 2px; border-radius: 1px; background: var(--g); }
.btabs-pop-text { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.btabs-pop-row .tab-icon, .btabs-pop-row .btabs-tint-icon { flex: none; }
.btabs-pop .btabs-tint-icon { width: 16px; height: 16px; color: var(--g); }
.btabs-pop-close { position: absolute; inset-inline-end: 5px; top: 50%; margin-top: -8px; width: 16px; height: 16px; border-radius: 3px; display: none;
  align-items: center; justify-content: center; color: var(--fill-secondary); }
.btabs-pop-row:hover .btabs-pop-close { display: flex; }
.btabs-pop-close:hover { background: var(--fill-quarternary, rgba(0,0,0,.15)); color: var(--fill-primary); }
/* Right edge: drag to set a fixed width */
.btabs-pop-grip { position: fixed; z-index: 2147483645; width: 7px; cursor: ew-resize; -moz-window-dragging: no-drag; }
.btabs-pop-line { position: absolute; left: 6px; right: 6px; height: 1.5px; margin-top: -1px; border-radius: 1px; background: var(--btabs-accent); pointer-events: none; }
`;
  }

  get open() {
    return !!this.el;
  }

  /** Pointer over a collapsed group tab (or a pinned group): open after the delay. */
  hover(groupID, anchor, pinned) {
    if (!this.SB.setting("popoutEnabled") || this.bar.drag || this.bar.editing || this.bar.overview.isOpen) {
      return;
    }
    this.cancelClose();
    if (this.el && this.groupID === groupID) {
      return;
    }
    this.clearTimer();
    let delay = this.SB.delay("popout");
    if (pinned && this.SB.setting("pinGroupUnfold") !== "off") {
      // A pinned group unfolds to its full size (CSS, after the delay of unfolding) and shows its tabs at the same time
      delay = this.SB.delay("unfold") + 60;
    }
    this.timer = this.bar.win.setTimeout(() => this.show(groupID, anchor), delay);
  }

  /** Click on a pinned group: open or close the list at once. */
  toggle(groupID, anchor) {
    if (this.el && this.groupID === groupID) {
      this.close(true);
    }
    else {
      this.clearTimer();
      this.show(groupID, anchor);
    }
  }

  leave() {
    this.clearTimer();
    if (this.el && !this.bar.drag && !this.resizing) {
      this.cancelClose();
      this.closeTimer = this.bar.win.setTimeout(() => this.close(), this.SB.setting("hideDelay"));
    }
  }

  clearTimer() {
    if (this.timer) {
      this.bar.win.clearTimeout(this.timer);
      this.timer = null;
    }
  }

  cancelClose() {
    if (this.closeTimer) {
      this.bar.win.clearTimeout(this.closeTimer);
      this.closeTimer = null;
    }
  }

  show(groupID, anchor) {
    this.timer = null;
    const g = this.SB.Groups.get(groupID);
    if (!g || !anchor || !anchor.isConnected) {
      return;
    }
    this.bar.hideTip();
    this.close(true);
    const el = this.bar.h("div", "btabs-pop" + (this.SB.setting("popoutSize") === "small" ? " btabs-pop-small" : ""));
    el.setAttribute("role", "listbox");
    el.addEventListener("mouseenter", () => this.cancelClose());
    el.addEventListener("mouseleave", () => this.leave());
    el.addEventListener("dragover", e => this.onDragOver(e));
    el.addEventListener("dragleave", (e) => {
      if (!el.contains(e.relatedTarget)) {
        this.line && (this.line.hidden = true);
      }
    });
    el.addEventListener("drop", e => this.onDrop(e));
    this.el = el;
    this.groupID = groupID;
    this.anchor = anchor;
    this.bar.bar.append(el);
    this.fill();
    // A pinned group grows while it unfolds: place the list again when it has its full width
    if (anchor.classList.contains("btabs-pin-group")) {
      const onEnd = (e) => {
        if (e.propertyName === "width") {
          anchor.removeEventListener("transitionend", onEnd);
          this.anchor === anchor && this.position();
        }
      };
      anchor.addEventListener("transitionend", onEnd);
    }
  }

  /** Rows of the list: the open tabs of the group in their order. */
  fill() {
    const bar = this.bar;
    const SB = this.SB;
    const G = SB.Groups;
    const g = G.get(this.groupID);
    const el = this.el;
    if (!g || !el) {
      this.close(true);
      return;
    }
    const color = G.colorOf(g);
    const settings = bar.labelSettings();
    const tabs = bar.API.tabsForBar(bar.win).filter(t => !t.library && g.members.includes(G.keyOf(t.itemID)));
    if (!tabs.length) {
      this.close(true);
      return;
    }
    el.replaceChildren();
    el.style.setProperty("--g", color);
    const fit = SB.setting("popoutWidthMode") === "fit";
    el.style.width = fit ? "max-content" : SB.setting("popoutWidth") + "px";
    const head = bar.h("div", "btabs-pop-head");
    const dot = bar.h("span", "btabs-ovp-dot");
    const name = bar.h("span");
    name.textContent = this.SB.Groups.displayName(g);
    head.append(dot, name);
    el.append(head);
    this.rows = [];
    for (const t of tabs) {
      const row = bar.h("div", "btabs-pop-row" + (t.selected ? " btabs-cur" : ""));
      row.setAttribute("role", "option");
      row.setAttribute("draggable", "true");
      row.dataset.id = t.id;
      let icon;
      if (settings.memberStyle === "icon") {
        icon = SB.Icons.make(bar.doc, "documentFilled", 16);
        icon.setAttribute("class", "btabs-tint-icon");
      }
      else {
        icon = t.isItemType ? bar.cssIcon("item-type", "tab-icon") : bar.cssIcon(t.icon || "library", "tab-icon");
        if (t.isItemType && t.icon) {
          icon.dataset.itemType = bar.iconType(t);
        }
      }
      const text = bar.h("span", "btabs-pop-text");
      const pieces = bar.labelPieces(t, settings);
      if (pieces) {
        SB.Titles.fill(text, pieces);
      }
      else {
        text.textContent = t.title;
      }
      // Tooltip beside the row (switchable); the preview of the document (H1) appears in it
      const tips = SB.setting("tooltipEnabled") && SB.setting("popoutTooltip");
      if (tips && SB.setting("instantTooltip")) {
        row.addEventListener("mouseenter", () => bar.scheduleTip(row, t, settings, "side"));
        row.addEventListener("mouseleave", () => bar.leaveTip());
      }
      else if (tips) {
        row.title = bar.tipLines(t, settings).filter(Boolean).join("\n");
      }
      row.addEventListener("mouseenter", () => bar.hover.schedule(row, t.itemID, "side"));
      row.addEventListener("mouseleave", () => bar.hover.leave());
      const close = bar.h("span", "btabs-pop-close");
      close.title = SB.S("ovCloseTab");
      close.append(SB.Icons.make(bar.doc, "close", 14));
      close.addEventListener("click", (e) => {
        e.stopPropagation();
        bar.API.close(bar.win, t.id);
      });
      row.append(icon, text, close);
      row.addEventListener("click", () => {
        this.close(true);
        bar.API.select(bar.win, t.id);
      });
      row.addEventListener("auxclick", (e) => {
        if (e.button === 1) {
          bar.API.close(bar.win, t.id);
        }
      });
      row.addEventListener("contextmenu", (e) => {
        e.preventDefault();
        const { screenX, screenY } = e;
        bar.win.setTimeout(() => bar.API.openMenu(bar.win, screenX, screenY, t.id), 0);
      });
      row.addEventListener("dragstart", (e) => {
        bar.startDrag({ ids: [t.id] }, e);
        row.classList.add("dragging");
      });
      row.addEventListener("dragend", e => bar.onDragEnd(e));
      el.append(row);
      this.rows.push({ el: row, tab: t });
    }
    this.line = bar.h("div", "btabs-pop-line");
    this.line.hidden = true;
    el.append(this.line);
    // T14: reading progress in the rows as in the tabs
    try {
      SB.Progress.apply(bar, el);
    }
    catch (e) {
      SB.logError(e);
    }
    // “Fitting”: as wide as the longest row with its label and the close button, at most FIT_MAX
    let width = SB.setting("popoutWidth");
    if (fit) {
      width = Math.round(Math.min(this.constructor.FIT_MAX, Math.max(this.constructor.FIT_MIN, el.getBoundingClientRect().width + 1)));
      el.style.width = width + "px";
    }
    // Many tabs: columns side by side (V2), or scrolling
    const rowH = SB.setting("popoutSize") === "small" ? 24 : 30;
    const maxRows = Math.max(4, Math.floor((Math.min(bar.win.innerHeight * 0.6, 520) - 40) / rowH));
    const matrix = SB.setting("popoutOverflow") === "matrix" && tabs.length > maxRows;
    el.classList.toggle("btabs-pop-matrix", matrix);
    if (matrix) {
      el.style.setProperty("--rows", String(maxRows + 1));
      el.style.width = "auto";
      el.style.gridAutoColumns = width - 8 + "px";
    }
    this.grip = this.bar.h("div", "btabs-pop-grip");
    this.grip.addEventListener("mousedown", e => this.startResize(e));
    el.append(this.grip);
    this.position();
  }

  /** Drag the right edge of the list: a fixed width (setting “Fixed”), kept for the next lists. */
  startResize(e) {
    if (e.button !== 0 || !this.el) {
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    const SB = this.SB;
    const el = this.el;
    const rule = SB.SCHEMA.popoutWidth;
    const startW = el.getBoundingClientRect().width;
    let w = startW;
    this.resizing = true;
    this.cancelClose();
    SB.dragEdge(e, this.bar.bar, {
      onMove: (dx) => {
        w = Math.round(Math.max(rule.min, Math.min(rule.max, startW + dx)));
        if (el.classList.contains("btabs-pop-matrix")) {
          el.style.gridAutoColumns = w - 8 + "px";
        }
        else {
          el.style.width = w + "px";
        }
        this.placeGrip();
      },
      onEnd: (moved) => {
        this.resizing = false;
        if (moved && Math.abs(w - startW) >= 1) {
          SB.Store.setSettings({ popoutWidthMode: "fixed", popoutWidth: w });
        }
        // The pointer may have left the list while dragging
        if (this.el && !this.el.matches(":hover") && !(this.anchor && this.anchor.matches(":hover"))) {
          this.leave();
        }
      },
    });
  }

  /** The grip follows the right edge of the list (it is fixed, so it does not scroll with the rows). */
  placeGrip() {
    if (!this.grip || !this.el) {
      return;
    }
    const r = this.el.getBoundingClientRect();
    this.grip.style.left = (r.right - 4) + "px";
    this.grip.style.top = r.top + "px";
    this.grip.style.height = r.height + "px";
  }

  position() {
    if (!this.el || !this.anchor) {
      return;
    }
    const r = this.anchor.getBoundingClientRect();
    const w = this.el.offsetWidth || this.SB.setting("popoutWidth");
    const left = Math.max(4, Math.min(r.left, this.bar.win.innerWidth - w - 4));
    this.el.style.left = left + "px";
    this.el.style.top = (r.bottom + 4) + "px";
    // As long as there is room below, all rows show: a scrollbar only when the window is too low
    this.el.style.maxHeight = Math.max(120, this.bar.win.innerHeight - r.bottom - 12) + "px";
    this.placeGrip();
  }

  /** After a change of the tabs: draw the list again (or close it). */
  refresh() {
    if (!this.el) {
      return;
    }
    const g = this.SB.Groups.get(this.groupID);
    const anchor = this.bar.heads.get(this.groupID) || this.bar.pinNodes.get("g:" + this.groupID);
    if (!g || !anchor || (!g.collapsed && !this.SB.Groups.isPinnedGroup(g.id))) {
      this.close(true);
      return;
    }
    this.anchor = anchor;
    this.fill();
  }

  close(now) {
    this.clearTimer();
    this.cancelClose();
    this.bar.hover && this.bar.hover.anchor && this.el && this.el.contains(this.bar.hover.anchor) && this.bar.hover.cancel();
    if (this.bar.drag && !now) {
      return;
    }
    this.el && this.el.remove();
    this.el = null;
    this.groupID = null;
    this.rows = null;
  }

  dragEnded() {
    if (this.el && !this.el.matches(":hover")) {
      this.close(true);
    }
  }

  // --- Dragging in the list (V3) -------------------------------------------

  /** Row before which a drop at clientY lands. */
  rowTarget(clientY) {
    const rows = this.rows || [];
    for (const r of rows) {
      const rect = r.el.getBoundingClientRect();
      if (clientY < rect.top + rect.height / 2) {
        return { before: r, y: rect.top };
      }
    }
    const last = rows[rows.length - 1];
    return { before: null, after: last, y: last ? last.el.getBoundingClientRect().bottom : 0 };
  }

  onDragOver(e) {
    // Tabs from another window (W3) land in the tab bar, not in the list
    if (!this.bar.drag || this.bar.drag.groupID || this.bar.drag.foreign) {
      return;
    }
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    this.cancelClose();
    const t = this.rowTarget(e.clientY);
    const top = this.el.getBoundingClientRect().top;
    this.line.style.top = (t.y - top + this.el.scrollTop - 1) + "px";
    this.line.hidden = false;
  }

  onDrop(e) {
    const bar = this.bar;
    if (!bar.drag || bar.drag.groupID || bar.drag.foreign) {
      return;
    }
    e.preventDefault();
    const drag = bar.drag;
    const t = this.rowTarget(e.clientY);
    this.line.hidden = true;
    const ids = bar.API.tabsForBar(bar.win).map(x => x.id);
    const index = t.before ? ids.indexOf(t.before.tab.id) : ids.indexOf(t.after.tab.id) + 1;
    bar.batch(() => {
      if (drag.pin && drag.pin.kind === "tab") {
        this.SB.Groups.setPinnedTabs([drag.pin.key], false);
      }
      bar.dropTabs(drag, { index, group: this.groupID });
      bar.marked.clear();
    });
  }
};
