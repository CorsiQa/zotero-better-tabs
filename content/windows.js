/* Better Tabs – windows (roadmap W1–W3)
 *
 * W1: a tab dragged out of the tab bar and dropped where nothing takes it
 * (outside the window, or well below the tab bar, as in Firefox and in
 * Zotero 11) opens in a window of its own at the drop point. Zotero 10
 * opens a reader window per document (Zotero's “Move to New Window”);
 * Zotero 11 a new main window (Zotero's own tear-off), several tabs
 * together in one.
 *
 * W2 (Zotero 10): reader windows get a tab bar (DocBar). Windows coupled
 * by dragging a tab onto such a bar form a window group: all its windows
 * have the same place and size, only the selected one is visible, the
 * others are hidden (no entry in the taskbar); a click on a tab switches,
 * Ctrl+W closes one document, the close button of the window closes the
 * whole group. Groups are kept in groups.json (field “windows”) and formed
 * again when Zotero restores its reader windows after a restart. Zotero 11
 * needs none of this: its document windows are main windows with Better
 * Tabs' tab bar, and tabs move between them by dragging (moveToWindow).
 *
 * W3: a tab dragged from a document window onto the tab bar of the main
 * window opens there, at the drop point and in the group it lands in, and
 * its window closes.
 *
 * A drag can cross windows, so it is kept here (BetterTabs.Windows.drag)
 * and not only in the tab bar that started it. Zotero's interfaces are
 * reached through BetterTabs.TabsAPI only.
 */

/* global Zotero, Services, BetterTabs */

BetterTabs.Windows = {
  /** The drag in progress: { kind: "main" | "doc", win, ids, docWins, keys, pin, offset, handled }. */
  drag: null,
  docs: new Map(), // reader window → { win, itemID, key, bar, group, off: [functions that remove listeners] }
  groups: new Set(), // window groups: { wins: [reader windows in tab order], selected, geom, closing }
  pending: new Map(), // reader window that is still loading → { group, index, select, place: { x, y } }
  restoreUntil: 0,
  seen: new Set(), // keys of documents that had a reader window in this session
  _loading: new Map(), // window whose document is still loading → its load listener

  get SB() {
    return BetterTabs;
  },

  get API() {
    return BetterTabs.TabsAPI;
  },

  /** Settings that change neither the tab bars of document windows nor the window groups. */
  IGNORED: ["uiTab", "uiAdvanced", "recentColors", "conflictDismissed", "conflictWarned", "undoSteps", "shortcuts", "windowTearOff"],

  init() {
    // Zotero opens the reader windows of the last session after the start; their groups are formed again meanwhile
    this.restoreUntil = Date.now() + 60000;
    this._unlisten = this.SB.Store.onChange((what, key) => {
      if (what === "settings") {
        this.onSettings(key);
      }
    });
    if (!this.API.features.readerWindows) {
      return;
    }
    this._wm = {
      onOpenWindow: (appWindow) => {
        try {
          this.watch(appWindow.docShell.domWindow);
        }
        catch (e) {}
      },
      onCloseWindow() {},
    };
    Services.wm.addListener(this._wm);
    for (const win of this.API.readerWindows()) {
      this.watch(win);
    }
  },

  /** Attach a window once its document has loaded (a new window starts with about:blank). */
  watch(win) {
    if (!win || win.closed) {
      return;
    }
    if (win.document && win.document.readyState === "complete" && this.API.isReaderWindow(win)) {
      this.attach(win);
      return;
    }
    if (this._loading.has(win)) {
      return;
    }
    const onLoad = (e) => {
      if (e.target !== win.document) {
        return;
      }
      win.removeEventListener("load", onLoad);
      this._loading.delete(win);
      this.attach(win);
    };
    this._loading.set(win, onLoad);
    win.addEventListener("load", onLoad);
  },

  shutdown() {
    this._unlisten && this._unlisten();
    this._unlisten = null;
    if (this._wm) {
      try {
        Services.wm.removeListener(this._wm);
      }
      catch (e) {}
      this._wm = null;
    }
    for (const [win, fn] of this._loading) {
      try {
        win.removeEventListener("load", fn);
      }
      catch (e) {}
    }
    this._loading.clear();
    // Every hidden window comes back, so that no document is left invisible
    for (const entry of [...this.docs.values()]) {
      this.release(entry, { show: true });
    }
    this.docs.clear();
    this.groups.clear();
    this.pending.clear();
    this.seen.clear();
    this.drag = null;
  },

  /** W2 is active: Zotero 10 and the setting “Show a tab bar in document windows”. */
  barsOn() {
    return !!this.API.features.readerWindows && !!this.SB.setting("windowTabBar");
  },

  onSettings(key) {
    if (!this.API.features.readerWindows || this.IGNORED.includes(key)) {
      return;
    }
    if (key === "windowTabBar" || key === null) {
      if (this.barsOn()) {
        for (const entry of this.docs.values()) {
          if (!entry.bar) {
            this.mountBar(entry);
          }
          if (!entry.group) {
            this.joinInitial(entry, null);
          }
        }
      }
      else {
        // Without tab bars there are no window groups: every window is shown again
        for (const entry of this.docs.values()) {
          this.unmountBar(entry);
          this.showAgain(entry);
          entry.group = null;
        }
        this.groups.clear();
        this.SB.Groups.setWindowGroups([]);
      }
      if (key === "windowTabBar") {
        return;
      }
    }
    for (const entry of this.docs.values()) {
      try {
        entry.bar && entry.bar.applySettings();
      }
      catch (e) {
        this.SB.logError(e);
      }
    }
  },

  // -------------------------------------------------------------------
  // Reader windows (Zotero 10)
  // -------------------------------------------------------------------

  attach(win, attempt = 0) {
    if (!win || win.closed || this.docs.has(win) || !this.API.isReaderWindow(win)) {
      return;
    }
    const itemID = this.API.readerItemID(win);
    if (!itemID) {
      // window.reader is set when the window's document has loaded
      if (attempt < 30) {
        win.setTimeout(() => this.attach(win, attempt + 1), 100);
      }
      return;
    }
    const entry = { win, itemID, key: this.SB.Groups.keyOf(itemID), bar: null, group: null, off: [] };
    this.docs.set(win, entry);
    entry.key && this.seen.add(entry.key);
    const on = (type, fn, capture = false) => {
      win.addEventListener(type, fn, capture);
      entry.off.push(() => win.removeEventListener(type, fn, capture));
    };
    on("unload", (e) => {
      if (e.target === win.document) {
        this.detach(win);
      }
    });
    // The place of a group is that of its visible window
    const remember = () => {
      const g = entry.group;
      if (g && g.selected === win && this.API.isWindowVisible(win)) {
        const geom = this.API.geometry(win);
        if (geom && geom.w > 0) {
          g.geom = geom;
        }
      }
    };
    on("resize", remember);
    on("deactivate", remember);
    on("keydown", e => this.onKey(entry, e), true);
    // The close button of the window closes the whole window group; Ctrl+W (Zotero's cmd_close) one document
    on("close", () => {
      const g = entry.group;
      if (g && g.wins.length > 1 && !Services.startup.shuttingDown) {
        g.closing = true;
        for (const w of g.wins) {
          if (w !== win) {
            this.SB.setTimeout(() => !w.closed && this.API.closeReaderWindow(w), 0);
          }
        }
      }
    });
    // Zotero focuses a document that is opened again: a hidden window is shown first
    entry.off.push(this.API.onReaderFocus(win, () => this.reveal(win)));
    const pending = this.pending.get(win) || null;
    this.pending.delete(win);
    if (this.barsOn()) {
      this.mountBar(entry);
      this.joinInitial(entry, pending);
    }
    else if (pending && pending.place) {
      this.place(win, pending.place);
    }
  },

  /** A reader window closes. */
  detach(win) {
    const entry = this.docs.get(win);
    if (!entry) {
      return;
    }
    if (Services.startup.shuttingDown) {
      // Zotero closes all windows: the groups stay stored for the next start
      this.release(entry, { show: false });
      return;
    }
    const g = entry.group;
    if (g && g.selected === win) {
      const geom = this.API.geometry(win);
      if (geom && geom.w > 0) {
        g.geom = geom;
      }
    }
    this.release(entry, { show: false, keepGroup: true });
    // The next window of the group appears once this one is gone
    this.SB.setTimeout(() => this.leave(entry), 0);
  },

  /** Remove listeners and the tab bar of a window; show it again if asked to. */
  release(entry, { show = false, keepGroup = false } = {}) {
    for (const fn of entry.off.splice(0)) {
      try {
        fn();
      }
      catch (e) {}
    }
    this.unmountBar(entry);
    this.docs.delete(entry.win);
    if (show) {
      this.showAgain(entry);
    }
    if (!keepGroup) {
      entry.group = null;
    }
  },

  /** A hidden window of a group becomes visible at the place of its group. */
  showAgain(entry) {
    const win = entry.win;
    if (!win || win.closed || this.API.isWindowVisible(win)) {
      return;
    }
    const g = entry.group;
    g && g.geom && this.API.setGeometry(win, g.geom);
    this.API.setWindowVisible(win, true);
  },

  mountBar(entry) {
    if (entry.bar) {
      return;
    }
    const bar = new this.SB.DocBar(entry, this);
    try {
      bar.mount();
      entry.bar = bar;
    }
    catch (e) {
      this.SB.logError(e);
      bar.unmount();
    }
  },

  unmountBar(entry) {
    if (entry.bar) {
      try {
        entry.bar.unmount();
      }
      catch (e) {
        this.SB.logError(e);
      }
      entry.bar = null;
    }
  },

  keyOf(win) {
    const e = win && this.docs.get(win);
    return e ? e.key : null;
  },

  // -------------------------------------------------------------------
  // Window groups (W2)
  // -------------------------------------------------------------------

  /** The first group of a new reader window: the one it is dropped into, the stored one, or its own. */
  joinInitial(entry, pending) {
    if (pending && pending.group) {
      this.addToGroup(entry, pending.group, pending.index, { select: pending.select });
      pending.select && pending.place && this.place(entry.win, pending.place);
      return;
    }
    if (pending && pending.place) {
      this.newGroup(entry);
      this.place(entry.win, pending.place);
      return;
    }
    // Restored after a restart (or when the plugin starts): the window group it belonged to
    const saved = (this.SB.Groups.data.windows || []).find(s => entry.key && s.keys.includes(entry.key));
    if (saved) {
      const g = [...this.groups].find(x => x.wins.some(w => saved.keys.includes(this.keyOf(w))));
      if (g) {
        const pos = saved.keys.indexOf(entry.key);
        let index = g.wins.findIndex(w => saved.keys.indexOf(this.keyOf(w)) > pos);
        if (index < 0) {
          index = g.wins.length;
        }
        this.addToGroup(entry, g, index, { select: saved.selected === entry.key, focus: false });
        return;
      }
    }
    this.newGroup(entry);
  },

  newGroup(entry) {
    const g = { wins: [entry.win], selected: entry.win, geom: null, closing: false };
    entry.group = g;
    this.groups.add(g);
    this.render(g);
    return g;
  },

  emptyGroup() {
    return { wins: [], selected: null, geom: null, closing: false };
  },

  /** Put a window into a group at index; the selected window shows, the others are hidden at the same place. */
  addToGroup(entry, group, index, { select = false, focus = true } = {}) {
    if (entry.group === group) {
      this.moveWithin(group, entry.win, index);
      select && this.select(group, entry.win, { focus });
      return;
    }
    if (entry.group) {
      this.leave(entry);
    }
    group.wins = group.wins.filter(w => !w.closed && this.docs.has(w));
    const at = Math.max(0, Math.min(Number.isInteger(index) ? index : group.wins.length, group.wins.length));
    group.wins.splice(at, 0, entry.win);
    entry.group = group;
    this.groups.add(group);
    if (select || !group.selected || !group.wins.includes(group.selected)) {
      this.select(group, entry.win, { focus });
      return;
    }
    this.API.setGeometry(entry.win, group.geom || this.API.geometry(group.selected));
    this.API.setWindowVisible(entry.win, false);
    this.render(group);
    this.persist();
  },

  /** New order inside a group: the window moves before the tab that has this index now. */
  moveWithin(group, win, index) {
    const i = group.wins.indexOf(win);
    if (i < 0) {
      return;
    }
    group.wins.splice(i, 1);
    const at = Math.max(0, Math.min(i < index ? index - 1 : index, group.wins.length));
    group.wins.splice(at, 0, win);
    this.render(group);
    this.persist();
  },

  /** A window leaves its group; if it was the visible one, its neighbor appears in its place. */
  leave(entry) {
    const g = entry.group;
    if (!g) {
      return;
    }
    entry.group = null;
    const i = g.wins.indexOf(entry.win);
    if (i >= 0) {
      g.wins.splice(i, 1);
    }
    g.wins = g.wins.filter(w => !w.closed && this.docs.has(w));
    if (g.selected === entry.win) {
      if (!entry.win.closed) {
        const geom = this.API.geometry(entry.win);
        if (geom && geom.w > 0) {
          g.geom = geom;
        }
      }
      g.selected = null;
      const next = g.wins[Math.min(Math.max(i, 0), g.wins.length - 1)];
      if (next && !g.closing) {
        this.select(g, next);
      }
    }
    if (!g.wins.length) {
      this.groups.delete(g);
    }
    else {
      this.render(g);
    }
    this.persist();
  },

  /** Show a window of its group in the group's place and hide the one shown before. */
  select(group, win, { focus = true } = {}) {
    if (!group || !win || win.closed || !group.wins.includes(win)) {
      return;
    }
    const cur = group.selected && group.selected !== win && !group.selected.closed && group.wins.includes(group.selected)
      ? group.selected
      : null;
    if (cur) {
      const geom = this.API.geometry(cur);
      if (geom && geom.w > 0) {
        group.geom = geom;
      }
    }
    if (group.selected !== win && group.geom) {
      this.API.setGeometry(win, group.geom);
    }
    this.API.setWindowVisible(win, true);
    group.selected = win;
    if (focus) {
      win.focus();
    }
    cur && this.API.setWindowVisible(cur, false);
    this.render(group);
    this.persist();
  },

  /** Zotero is about to focus the document of a hidden window: show it. */
  reveal(win) {
    const e = this.docs.get(win);
    if (!e || !e.group) {
      return;
    }
    if (e.group.selected !== win) {
      this.select(e.group, win);
    }
    else if (!this.API.isWindowVisible(win)) {
      this.API.setWindowVisible(win, true);
    }
  },

  render(group) {
    for (const w of group.wins) {
      const e = this.docs.get(w);
      e && e.bar && e.bar.render();
    }
  },

  /** Store the window groups (groups.json, field “windows”). */
  persist() {
    if (!this.barsOn() || Services.startup.shuttingDown) {
      return;
    }
    const restoring = Date.now() < this.restoreUntil;
    const old = this.SB.Groups.data.windows || [];
    // A stored document without a window in this session yet may still be restored by Zotero; one that had a window was closed
    const waiting = k => !this.seen.has(k);
    const used = new Set();
    const list = [];
    for (const g of this.groups) {
      const keys = g.wins.map(w => this.keyOf(w)).filter(Boolean);
      let selected = this.keyOf(g.selected);
      if (restoring) {
        // Zotero may still be opening the other windows of a group stored before the restart
        const s = old.find(x => x.keys.some(k => keys.includes(k)));
        if (s) {
          used.add(s);
          for (const k of s.keys) {
            if (waiting(k) && !keys.includes(k)) {
              keys.push(k);
            }
          }
          if (waiting(s.selected)) {
            selected = s.selected;
          }
        }
      }
      if (keys.length > 1) {
        list.push({ keys, selected: selected || keys[0] });
      }
    }
    if (restoring) {
      for (const s of old) {
        if (!used.has(s) && s.keys.every(waiting)) {
          list.push(s);
        }
      }
    }
    this.SB.Groups.setWindowGroups(list);
  },

  /** Ctrl+Tab, Ctrl+Shift+Tab, Ctrl+PageDown and Ctrl+PageUp switch between the documents of a group. */
  onKey(entry, e) {
    const g = entry.group;
    if (!g || g.wins.length < 2 || !e.ctrlKey || e.altKey || e.metaKey) {
      return;
    }
    let dir = 0;
    if (e.key === "Tab") {
      dir = e.shiftKey ? -1 : 1;
    }
    else if (e.key === "PageDown" && !e.shiftKey) {
      dir = 1;
    }
    else if (e.key === "PageUp" && !e.shiftKey) {
      dir = -1;
    }
    if (!dir) {
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    const i = Math.max(0, g.wins.indexOf(entry.win));
    this.select(g, g.wins[(i + dir + g.wins.length) % g.wins.length]);
  },

  /** Place a window at a drop point; again a moment later, after Zotero has applied the stored window position. */
  place(win, p) {
    this.API.placeWindow(win, p.x, p.y);
    win.setTimeout(() => this.API.placeWindow(win, p.x, p.y), 150);
  },

  /** A reader window that Zotero has just opened joins a group (or is placed) once it has loaded. */
  expect(win, p) {
    const e = this.docs.get(win);
    if (!e) {
      this.pending.set(win, p);
      return;
    }
    if (this.barsOn() && p.group) {
      this.addToGroup(e, p.group, p.index, { select: p.select });
    }
    p.place && (!p.group || p.select) && this.place(win, p.place);
  },

  // --- Actions of the tab bar of a document window ---

  closeDoc(win) {
    !win.closed && this.API.closeReaderWindow(win);
  },

  closeOthers(win) {
    const e = this.docs.get(win);
    if (!e || !e.group) {
      return;
    }
    for (const w of e.group.wins.slice()) {
      w !== win && this.closeDoc(w);
    }
  },

  /** A document of a group gets a window of its own, a little offset from the group's place. */
  separate(win) {
    const e = this.docs.get(win);
    if (!e || !e.group || e.group.wins.length < 2) {
      return;
    }
    const g = e.group;
    const geom = (g.selected && g.selected !== win && this.API.geometry(g.selected)) || g.geom || this.API.geometry(win);
    this.leave(e);
    this.newGroup(e);
    if (geom) {
      this.API.setGeometry(win, geom.maximized ? geom : Object.assign({}, geom, { x: geom.x + 32, y: geom.y + 32 }));
    }
    this.API.setWindowVisible(win, true);
    win.focus();
    this.persist();
  },

  /** W3 from the menu: the document goes back into the main window as a tab. */
  async moveToMain(win) {
    const main = this.API.mainWindow();
    if (!main || win.closed) {
      return;
    }
    try {
      const id = await this.API.readerWindowToTab(win, main);
      id && main.focus();
    }
    catch (e) {
      this.SB.logError(e);
    }
  },

  /** Zotero 10: number of open document windows (hidden ones of window groups included). */
  countDocWindows() {
    return this.API.features.readerWindows ? this.API.readerWindows().length : 0;
  },

  /** Zotero 10: every document window goes back into the main window as a tab (action of the button). */
  async allToMain() {
    const main = this.API.mainWindow();
    if (!main) {
      return;
    }
    for (const w of this.API.readerWindows()) {
      try {
        await this.API.readerWindowToTab(w, main);
      }
      catch (e) {
        this.SB.logError(e);
      }
    }
    main.focus();
  },

  // -------------------------------------------------------------------
  // Dragging across windows (W1, W3)
  // -------------------------------------------------------------------

  /**
   * Where the pointer grabbed the tab, as an offset from the top left
   * corner of the window that will open (as in Zotero 11's tab bar).
   */
  grabOffset(win, e, base) {
    try {
      const el = (e.target.closest && e.target.closest("[draggable='true']")) || e.target;
      const r = el.getBoundingClientRect();
      const left = base ? base.getBoundingClientRect().left : 4;
      // Zotero 10: the tab bar of a reader window sits below its menu bar (macOS: the menu bar is the system's)
      const menu = this.API.features.readerWindows && !Zotero.isMac ? 22 : 0;
      return {
        x: e.clientX - r.left + left + win.mozInnerScreenX - win.screenX,
        y: e.clientY + win.mozInnerScreenY - win.screenY + menu,
      };
    }
    catch (err) {
      return { x: 40, y: 20 };
    }
  },

  /** Dropped on or just below the tab bar of its own window (then nothing happens), as in Firefox. */
  nearBar(win, barEl, screenX, screenY) {
    if (!screenX && !screenY) {
      // No position (some Linux systems): do nothing rather than guess
      return true;
    }
    const r = barEl.getBoundingClientRect();
    return screenX > win.screenX && screenX < win.screenX + win.outerWidth
      && screenY > win.screenY && screenY < win.mozInnerScreenY + r.bottom + r.height * 1.5;
  },

  inside(win, screenX, screenY) {
    return screenX >= win.screenX && screenX <= win.screenX + win.outerWidth
      && screenY >= win.screenY && screenY <= win.screenY + win.outerHeight;
  },

  /** A drag starts in the tab bar of a main window. */
  mainDragStarted(bar, drag, e) {
    const F = this.API.features;
    if (this.SB.setting("windowTearOff") && !drag.pin) {
      // Outside of drop targets the pointer keeps its arrow instead of the “not allowed” sign (as in Firefox),
      // and inside the window a label says what dropping does
      try {
        e.dataTransfer.mozCursor = "default";
      }
      catch (err) {}
      this.watchTearHint(bar);
    }
    this.drag = {
      kind: "main",
      win: bar.win,
      ids: drag.ids.slice(),
      docWins: [],
      keys: (drag.keys || []).slice(),
      pin: drag.pin || null,
      groupID: drag.groupID || null,
      offset: this.grabOffset(bar.win, e, F.multipleMainWindows ? bar.wrap : null),
      handled: false,
    };
  },

  /**
   * A drag of the tab bar of a main window ended (W1): dropped where
   * nothing took it, away from the tab bar, its tabs open in a window of
   * their own. Pinned tabs and groups stay (as in Zotero 11). Returns true
   * if windows are being opened.
   */
  mainDragEnded(bar, drag, e) {
    this.stopTearHint();
    const shared = this.drag && this.drag.win === bar.win ? this.drag : null;
    if (shared) {
      this.drag = null;
    }
    if (!drag || !e || !e.dataTransfer || (shared && shared.handled)) {
      return false;
    }
    const dt = e.dataTransfer;
    if (dt.mozUserCancelled || dt.dropEffect !== "none" || !this.SB.setting("windowTearOff") || drag.pin) {
      return false;
    }
    const win = bar.win;
    if (this.nearBar(win, bar.bar, e.screenX, e.screenY)) {
      return false;
    }
    const ids = drag.ids.filter(id => this.API.canTearOff(win, id));
    if (!ids.length) {
      return false;
    }
    const off = (shared && shared.offset) || { x: 40, y: 20 };
    this.tearOff(win, ids, e.screenX - off.x, e.screenY - off.y).catch(err => this.SB.logError(err));
    return true;
  },

  /**
   * While a tab is dragged: beside the pointer, where letting go opens the
   * tab in a window of its own (away from the tab bar and from every place
   * that takes the tab), a label “Open in New Window”.
   */
  watchTearHint(bar) {
    this.stopTearHint();
    const doc = bar.doc;
    const win = bar.win;
    const hint = bar.h("div", "btabs-tearhint");
    hint.append(this.SB.Icons.make(doc, "newWindow", 14), doc.createTextNode(this.SB.S("tearHint")));
    hint.hidden = true;
    bar.bar.append(hint);
    const over = (e) => {
      const d = this.drag;
      // A place that takes the drop says so through dropEffect after the event (tab bars, groups)
      const free = d && d.win === win && !d.handled && !this.nearBar(win, bar.bar, e.screenX, e.screenY)
        && !(e.target && e.target.closest && e.target.closest(".btabs-bar, .btabs-ovp, .btabs-popout"));
      hint.hidden = !free;
      if (free) {
        hint.style.left = (e.clientX + 16) + "px";
        hint.style.top = (e.clientY + 18) + "px";
      }
    };
    const leave = (e) => {
      if (!e.relatedTarget) {
        hint.hidden = true;
      }
    };
    doc.addEventListener("dragover", over, true);
    doc.addEventListener("dragleave", leave, true);
    this._tearHint = () => {
      doc.removeEventListener("dragover", over, true);
      doc.removeEventListener("dragleave", leave, true);
      hint.remove();
    };
  },

  stopTearHint() {
    this._tearHint && this._tearHint();
    this._tearHint = null;
  },

  async tearOff(win, ids, x, y) {
    const F = this.API.features;
    this.SB.log("tear off " + ids.length + " tab(s)");
    if (F.multipleMainWindows && F.nativeTearOff) {
      if (ids.length === 1) {
        this.API.tearOffNative(win, ids[0], x, y);
        return;
      }
      await this.tearOffTogether(win, ids, x, y);
      return;
    }
    if (!F.readerWindows) {
      return;
    }
    // Zotero 10: one reader window per document; with tab bars in document windows they form one window group
    const group = this.barsOn() && ids.length > 1 ? this.emptyGroup() : null;
    let n = 0;
    for (const id of ids) {
      const rw = await this.API.moveTabToReaderWindow(win, id);
      if (!rw) {
        continue;
      }
      if (group) {
        this.expect(rw, { group, index: n, select: n === 0, place: n === 0 ? { x, y } : null });
      }
      else {
        this.expect(rw, { group: null, place: { x: x + n * 28, y: y + n * 28 } });
      }
      n++;
    }
  },

  /** Zotero 11: several tabs into one new main window. */
  async tearOffTogether(win, ids, x, y) {
    if (ids.length >= this.API.tabsForBar(win).length) {
      // All tabs of the window: the window itself moves
      this.API.placeWindow(win, x, y);
      return;
    }
    const before = new Set(this.API.mainWindows());
    this.API.tearOffNative(win, ids[0], x, y);
    const target = await this.waitFor(() => this.API.mainWindows().find(w => !before.has(w)
      && w.document.readyState === "complete" && this.API.tabsForBar(w).length > 0), 15000);
    if (!target) {
      return;
    }
    for (const id of ids.slice(1)) {
      await this.API.moveTabToWindow(win, id, target);
    }
  },

  waitFor(test, timeout) {
    return new Promise((resolve) => {
      const start = Date.now();
      const step = () => {
        let found = null;
        try {
          found = test();
        }
        catch (e) {}
        if (found || Date.now() - start > timeout) {
          resolve(found || null);
          return;
        }
        this.SB.setTimeout(step, 100);
      };
      step();
    });
  },

  /**
   * A drag from another window that the tab bar of a main window takes,
   * in the form of a drag of that tab bar: a tab of a document window (W3)
   * or, in Zotero 11, tabs of another main window. Null otherwise.
   */
  foreignDrag(bar) {
    const d = this.drag;
    if (!d || d.win === bar.win || d.handled) {
      return null;
    }
    if (d.kind === "doc") {
      if (!d.docWins.length) {
        return null;
      }
    }
    else if (d.kind !== "main" || !this.API.features.multipleMainWindows || d.pin) {
      return null;
    }
    return { foreign: true, source: d, ids: [], keys: d.keys.slice(), groupID: null, pin: null };
  },

  /** Drop of a foreign drag on the tab bar of a main window, at the target the tab bar computed. */
  dropOnMain(bar, drag, target) {
    const src = drag.source;
    src.handled = true;
    // After the drop event has ended: the window the tab comes from may close
    bar.win.setTimeout(() => this.finishDropOnMain(bar, src, target).catch(e => this.SB.logError(e)), 30);
  },

  async finishDropOnMain(bar, src, target) {
    const ids = [];
    if (src.kind === "doc") {
      for (const w of src.docWins) {
        if (w.closed) {
          continue;
        }
        const id = await this.API.readerWindowToTab(w, bar.win);
        id && ids.push(id);
      }
    }
    else {
      for (const id of src.ids) {
        const moved = await this.API.moveTabToWindow(src.win, id, bar.win);
        moved && ids.push(moved);
      }
    }
    if (!ids.length || !bar.strip) {
      return;
    }
    const keys = ids.map(id => this.SB.Groups.keyOf((this.API.tabInfo(bar.win, id) || {}).itemID)).filter(Boolean);
    bar.batch(() => bar.dropTabs({ ids, keys, groupID: null, pin: null }, target));
    this.API.select(bar.win, ids[0]);
    bar.win.focus();
  },

  /** A drag starts in the tab bar of a document window. */
  docDragStarted(bar, win, e) {
    this.drag = {
      kind: "doc",
      win: bar.win,
      ids: [],
      docWins: [win],
      keys: [this.keyOf(win)].filter(Boolean),
      pin: null,
      groupID: null,
      offset: this.grabOffset(bar.win, e, null),
      handled: false,
    };
  },

  /**
   * A drag of the tab bar of a document window ended where nothing took it:
   * the document leaves its group for a window of its own at the drop
   * point; the only document of a window takes its window along.
   */
  docDragEnded(bar, e) {
    const d = this.drag && this.drag.win === bar.win ? this.drag : null;
    if (d) {
      this.drag = null;
    }
    if (!d || d.handled || !e || !e.dataTransfer) {
      return;
    }
    const dt = e.dataTransfer;
    if (dt.mozUserCancelled || dt.dropEffect !== "none" || !this.SB.setting("windowTearOff")) {
      return;
    }
    if (this.nearBar(bar.win, bar.bar, e.screenX, e.screenY)) {
      return;
    }
    const entry = this.docs.get(d.docWins[0]);
    if (!entry) {
      return;
    }
    const p = { x: e.screenX - d.offset.x, y: e.screenY - d.offset.y };
    if (entry.group && entry.group.wins.length > 1) {
      this.leave(entry);
      this.newGroup(entry);
      this.API.setWindowVisible(entry.win, true);
      this.place(entry.win, p);
      entry.win.focus();
      this.persist();
    }
    else if (!this.inside(entry.win, e.screenX, e.screenY)) {
      this.place(entry.win, p);
    }
  },

  /** Whether the tab bar of a document window takes the drag in progress. */
  docAccepts(bar) {
    const d = this.drag;
    if (!d || d.handled || !bar.entry.group) {
      return false;
    }
    if (d.kind === "doc") {
      return d.docWins.every(w => this.docs.has(w));
    }
    return d.kind === "main" && !d.pin && d.ids.some(id => this.API.canTearOff(d.win, id));
  },

  /** Drop on the tab bar of a document window: reorder, couple a window, or open tabs of the main window here (W2). */
  dropOnDoc(bar, index) {
    const d = this.drag;
    const group = bar.entry.group;
    if (!d || !group) {
      return;
    }
    d.handled = true;
    bar.win.setTimeout(() => this.finishDropOnDoc(group, d, index).catch(e => this.SB.logError(e)), 30);
  },

  async finishDropOnDoc(group, d, index) {
    if (d.kind === "doc") {
      for (const w of d.docWins) {
        const e = this.docs.get(w);
        if (!e) {
          continue;
        }
        if (e.group === group) {
          this.moveWithin(group, w, index);
          index = group.wins.indexOf(w) + 1;
        }
        else {
          this.addToGroup(e, group, index, { select: true });
          index = group.wins.indexOf(w) + 1;
        }
      }
      return;
    }
    let n = 0;
    for (const id of d.ids) {
      if (!this.API.canTearOff(d.win, id)) {
        continue;
      }
      const rw = await this.API.moveTabToReaderWindow(d.win, id);
      if (rw) {
        this.expect(rw, { group, index: index + n, select: n === 0, place: null });
        n++;
      }
    }
  },
};

/**
 * Tab bar of a reader window (Zotero 10, W2): the documents of its window
 * group as tabs in Zotero's look, with the label, size and icon settings of
 * the main tab bar. Click: switch; middle click or ×: close; drag: reorder,
 * into another document window, onto the main window (W3) or out into a
 * window of its own.
 */
BetterTabs.DocBar = class {
  constructor(entry, W) {
    this.entry = entry;
    this.win = entry.win;
    this.doc = this.win.document;
    this.W = W;
    this.SB = BetterTabs;
    this.API = BetterTabs.TabsAPI;
    this.dragging = false;
    this.dirty = false;
  }

  get HTML() {
    return "http://www.w3.org/1999/xhtml";
  }

  h(tag, cls, attrs) {
    const el = this.doc.createElementNS(this.HTML, tag);
    if (cls) {
      el.className = cls;
    }
    for (const [k, v] of Object.entries(attrs || {})) {
      el.setAttribute(k, v);
    }
    return el;
  }

  setting(key) {
    return this.SB.setting(key);
  }

  mount() {
    // reader.xhtml: <window> → <menubar>, <hbox flex="1"> → <vbox id="zotero-reader"> → <browser id="reader">
    const host = this.doc.getElementById("zotero-reader");
    const anchor = host && host.parentNode;
    if (!anchor || !anchor.parentNode) {
      throw new Error("layout of the reader window not found");
    }
    this.style = this.h("style", null, { id: "btabs-docbar-style" });
    this.doc.documentElement.append(this.style);
    this.bar = this.h("div", "btabs-bar btabs-docbar", { role: "tablist" });
    this.strip = this.h("div", "btabs-docstrip");
    this.dropLine = this.h("div", "btabs-drop");
    this.dropLine.hidden = true;
    this.bar.append(this.strip, this.dropLine);
    anchor.parentNode.insertBefore(this.bar, anchor);
    this.bar.addEventListener("dragover", e => this.onDragOver(e));
    this.bar.addEventListener("dragleave", (e) => {
      if (!this.bar.contains(e.relatedTarget)) {
        this.clearDrop();
      }
    });
    this.bar.addEventListener("drop", e => this.onDrop(e));
    // Zotero sets the title of the window once the document has loaded
    this.observer = new this.win.MutationObserver(() => this.entry.group ? this.W.render(this.entry.group) : this.render());
    this.observer.observe(this.doc.documentElement, { attributes: true, attributeFilter: ["title"] });
    this.applySettings();
  }

  unmount() {
    this.hideTip();
    this.observer && this.observer.disconnect();
    this.observer = null;
    this.menu && this.menu.remove();
    this.menu = null;
    this.bar && this.bar.remove();
    this.style && this.style.remove();
    this.bar = this.strip = this.style = null;
  }

  applySettings() {
    if (!this.bar) {
      return;
    }
    this.style.textContent = this.css();
    this.bar.classList.toggle("btabs-noicon", this.setting("tabIcon") === "none");
    this.bar.classList.toggle("btabs-two", !!this.setting("twoLines"));
    this.render();
  }

  css() {
    const s = k => this.setting(k);
    const proto = BetterTabs.TabBar.prototype;
    const min = Math.min(s("tabMinWidth"), s("tabMaxWidth"));
    const max = Math.max(s("tabMinWidth"), s("tabMaxWidth"));
    const size = proto.SIZES[s("tabTextSize")] || proto.SIZES.normal;
    const tabH = s("twoLines") ? size.two : size.tab;
    const accent = proto.accentCSS.call({ setting: s, SB: this.SB });
    return `
${accent}
.btabs-docbar { display: flex; flex: none; position: relative; box-sizing: border-box; min-width: 0; padding: 0 4px;
  background: var(--material-tabbar); border-bottom: var(--material-panedivider, .5px solid rgba(0,0,0,.15));
  --tab-border: .5px solid var(--fill-quinary); --btabs-h: ${tabH}px; }
.btabs-docstrip { display: flex; flex: 1; min-width: 0; align-items: center; column-gap: 4px; padding: 4px 0; overflow: hidden; }
.btabs-docbar .tab { height: var(--btabs-h); min-height: var(--btabs-h); max-height: var(--btabs-h);
  min-width: ${min}px; max-width: ${max}px; flex: 1 1 ${max}px; }
.btabs-docbar .tab:first-child { padding-inline: 6px 22px; }
.btabs-docbar .tab:first-child .tab-close { display: block; }
.btabs-docbar .tab.dragging { opacity: .45; }
.btabs-docbar .tab .tab-name > .btabs-text { display: inline; }
.btabs-docbar .btabs-sepchar { font-weight: 800; padding: 0 .05em; }
${size.font ? `.btabs-docbar .tab { font-size: ${size.font}; }` : ""}
${size.icon !== 1 ? `.btabs-docbar .tab-icon { zoom: ${size.icon}; }` : ""}
.btabs-noicon .btabs-docstrip > .tab .tab-icon { display: none; }
.btabs-noicon .btabs-docstrip > .tab .tab-name { margin-inline-start: 0; }
.btabs-two .btabs-docstrip > .tab .tab-name { white-space: normal; display: -webkit-box; -webkit-box-orient: vertical;
  -webkit-line-clamp: 2; line-height: 1.2; font-size: .88em; }
.btabs-docbar .btabs-drop { position: absolute; top: 3px; bottom: 5px; width: 9px; margin-inline-start: -4.5px; pointer-events: none; z-index: 6;
  display: flex; flex-direction: column; align-items: center; }
.btabs-docbar .btabs-drop::before { content: ""; flex: none; width: 0; height: 0; border-inline: 4.5px solid transparent; border-top: 5px solid var(--btabs-accent); }
.btabs-docbar .btabs-drop::after { content: ""; flex: 1; width: 1.5px; margin-top: -1px; border-radius: 0 0 1px 1px; background: var(--btabs-accent); }
.btabs-docbar .btabs-drop[hidden] { display: none !important; }
.btabs-docbar .btabs-tip { position: fixed; z-index: 2147483647; pointer-events: none; display: flex; flex-direction: column; gap: 2px;
  box-sizing: border-box; width: max-content; max-width: 440px; padding: 4px 8px; border-radius: 5px; font: 12px/1.35 system-ui, -apple-system, "Segoe UI", sans-serif;
  background-color: Canvas; background-image: linear-gradient(var(--material-menu, Canvas), var(--material-menu, Canvas)); color: var(--fill-primary, CanvasText);
  border: var(--material-border-quarternary, 1px solid rgba(127,127,127,.35)); box-shadow: 0 4px 12px rgba(0,0,0,.18); }
.btabs-docbar .btabs-tip-line1 { font-weight: 600; }
.btabs-docbar .btabs-tip-line2 { color: var(--fill-secondary, GrayText); }
`;
  }

  render() {
    if (!this.strip) {
      return;
    }
    if (this.dragging) {
      // The dragged tab must stay in the document until the drag ends
      this.dirty = true;
      return;
    }
    const g = this.entry.group;
    const wins = g ? g.wins.filter(w => !w.closed) : [this.win];
    const settings = BetterTabs.TabBar.prototype.labelSettings.call({ setting: k => this.setting(k) });
    this.hideTip();
    this.strip.replaceChildren(...wins.map(w => this.buildTab(w, settings)));
  }

  buildTab(w, settings) {
    const itemID = this.API.readerItemID(w);
    const title = this.API.readerTitle(w);
    const selected = w === this.win;
    const tab = this.h("div", "tab" + (selected ? " selected" : ""),
      { draggable: "true", role: "tab", "aria-selected": String(selected), tabindex: "-1" });
    const icon = this.h("span", "icon icon-css icon-item-type tab-icon");
    const type = (this.setting("tabIcon") === "itemType" && this.API.parentItemType(itemID)) || this.API.itemIconName(itemID);
    if (type) {
      icon.dataset.itemType = type;
    }
    tab.append(icon);

    const name = this.h("div", "tab-name");
    const text = this.h("span", "btabs-text");
    let data = null;
    try {
      const item = itemID && Zotero.Items.get(itemID);
      data = item ? this.SB.Titles.fromItem(item) : null;
    }
    catch (e) {}
    const pieces = data ? this.SB.Titles.pieces(data, title, settings) : null;
    let plain;
    if (pieces) {
      this.SB.Titles.fill(text, pieces);
      plain = pieces.map(p => p.text).join("");
    }
    else {
      plain = this.API.renderTitle(title, text) || title;
    }
    name.append(text);
    tab.append(name);
    tab.setAttribute("aria-label", plain || "");
    const lines = data
      ? [this.SB.Titles.tooltipLine(data, settings.tooltipLine1, settings), this.SB.Titles.tooltipLine(data, settings.tooltipLine2, settings)]
      : [plain, ""];

    const close = this.h("div", "tab-close");
    close.append(this.h("span", "icon icon-css icon-x-8 icon-16"));
    close.addEventListener("click", (e) => {
      e.stopPropagation();
      this.W.closeDoc(w);
    });
    tab.append(close);

    // A click (not mousedown) switches, so that dragging a tab does not hide this window
    tab.addEventListener("click", (e) => {
      if (e.button === 0 && w !== this.win && !e.target.closest(".tab-close")) {
        this.hideTip();
        this.W.select(this.entry.group, w);
      }
    });
    tab.addEventListener("auxclick", (e) => {
      if (e.button === 1) {
        this.W.closeDoc(w);
      }
    });
    tab.addEventListener("contextmenu", e => this.openMenu(e, w));
    tab.addEventListener("mouseenter", () => this.scheduleTip(tab, lines));
    tab.addEventListener("mouseleave", () => this.hideTip());
    tab.addEventListener("dragstart", (e) => {
      this.hideTip();
      this.dragging = true;
      tab.classList.add("dragging");
      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.setData("application/x-btabs-tab", "doc");
      this.W.docDragStarted(this, w, e);
    });
    tab.addEventListener("dragend", (e) => {
      this.dragging = false;
      tab.classList.remove("dragging");
      this.clearDrop();
      this.W.docDragEnded(this, e);
      if (this.dirty) {
        this.dirty = false;
        this.render();
      }
    });
    return tab;
  }

  // --- Dropping ---

  /** Index before which a drop at clientX lands, and the x position of the line in the bar. */
  dropIndex(clientX) {
    const tabs = [...this.strip.children];
    const left = this.bar.getBoundingClientRect().left;
    for (let i = 0; i < tabs.length; i++) {
      const r = tabs[i].getBoundingClientRect();
      if (clientX < r.left + r.width / 2) {
        return { index: i, x: r.left - left - 2 };
      }
    }
    const last = tabs[tabs.length - 1];
    return { index: tabs.length, x: last ? last.getBoundingClientRect().right - left + 2 : 4 };
  }

  onDragOver(e) {
    if (!this.W.docAccepts(this)) {
      return;
    }
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    const { x } = this.dropIndex(e.clientX);
    this.dropLine.style.insetInlineStart = Math.max(0, x) + "px";
    this.dropLine.hidden = false;
  }

  onDrop(e) {
    if (!this.W.docAccepts(this)) {
      return;
    }
    e.preventDefault();
    const { index } = this.dropIndex(e.clientX);
    this.clearDrop();
    this.W.dropOnDoc(this, index);
  }

  clearDrop() {
    if (this.dropLine) {
      this.dropLine.hidden = true;
    }
  }

  // --- Context menu ---

  openMenu(e, w) {
    e.preventDefault();
    this.hideTip();
    const doc = this.doc;
    const S = k => this.SB.S(k);
    this.menu && this.menu.remove();
    const popup = doc.createXULElement("menupopup");
    popup.id = "btabs-doc-menu";
    const add = (label, fn) => {
      const item = doc.createXULElement("menuitem");
      item.setAttribute("label", label);
      item.addEventListener("command", fn);
      popup.append(item);
    };
    const several = !!(this.entry.group && this.entry.group.wins.length > 1);
    add(S("docToMain"), () => this.W.moveToMain(w));
    if (several) {
      add(S("docToOwnWindow"), () => this.W.separate(w));
    }
    popup.append(doc.createXULElement("menuseparator"));
    add(S("docClose"), () => this.W.closeDoc(w));
    if (several) {
      add(S("docCloseOthers"), () => this.W.closeOthers(w));
    }
    (doc.getElementById("zotero-reader-popupset") || doc.documentElement).append(popup);
    popup.addEventListener("popuphidden", (ev) => {
      if (ev.target === popup) {
        popup.remove();
        if (this.menu === popup) {
          this.menu = null;
        }
      }
    });
    this.menu = popup;
    popup.openPopupAtScreen(e.screenX, e.screenY, true);
  }

  // --- Tooltip: the two lines of the main tab bar's tooltip ---

  scheduleTip(tab, lines) {
    this.hideTip();
    if (!lines.some(Boolean)) {
      return;
    }
    const delay = this.setting("instantTooltip") ? this.setting("tooltipDelay") : 600;
    this.tipTimer = this.win.setTimeout(() => this.showTip(tab, lines), delay);
  }

  showTip(tab, lines) {
    this.tipTimer = null;
    if (this.dragging || !tab.isConnected || !this.bar) {
      return;
    }
    const tip = this.h("div", "btabs-tip");
    lines.forEach((line, i) => {
      if (line) {
        const l = this.h("span", i ? "btabs-tip-line2" : "btabs-tip-line1");
        l.textContent = line;
        tip.append(l);
      }
    });
    tip.style.left = "0px";
    tip.style.top = "0px";
    this.bar.append(tip);
    this.tip = tip;
    const r = tab.getBoundingClientRect();
    const tr = tip.getBoundingClientRect();
    tip.style.left = Math.max(4, Math.min(r.left, this.win.innerWidth - tr.width - 4)) + "px";
    tip.style.top = (r.bottom + 4) + "px";
  }

  hideTip() {
    if (this.tipTimer) {
      this.win.clearTimeout(this.tipTimer);
      this.tipTimer = null;
    }
    this.tip && this.tip.remove();
    this.tip = null;
  }
};
