/* Better Tabs – the only place that touches Zotero's internal tab interfaces
 *
 * Zotero_Tabs (chrome/content/zotero/tabs.js) and the React tab bar
 * (components/tabBar.jsx) are internal and change without notice. Every
 * other file of the plugin goes through this object, so an update of
 * Zotero needs changes here only. Functions that a Zotero version lacks are
 * reported by `features` instead of failing.
 *
 * Checked against Zotero 10.0.8 and the Zotero 11 development branch
 * (main, 2026-11-20). Zotero 11 adds native pinned tabs, tear-off into new
 * windows and several library tabs; see `features`.
 */

/* global Zotero, Services, Components, BetterTabs */

BetterTabs.TabsAPI = {
  features: {},
  _notifierID: null,
  _listeners: new Set(),

  get SB() {
    return BetterTabs;
  },

  init() {
    this.features = this.detect();
    try {
      this._notifierID = Zotero.Notifier.registerObserver({
        notify: (event, type, ids, extraData) => this.emit(event, ids, extraData),
      }, ["tab"], "betterTabs");
    }
    catch (e) {
      this.SB.logError(e);
    }
  },

  shutdown() {
    if (this._notifierID) {
      try {
        Zotero.Notifier.unregisterObserver(this._notifierID);
      }
      catch (e) {}
      this._notifierID = null;
    }
    this._listeners.clear();
  },

  /** What the running Zotero offers. */
  detect() {
    const win = this.mainWindow();
    const tabs = win && win.Zotero_Tabs;
    const major = parseInt(String(Zotero.version || "0"), 10) || 0;
    return {
      zotero: major,
      tabs: !!tabs,
      menuManager: !!(Zotero.MenuManager && Zotero.MenuManager.registerMenu),
      // Zotero 10: getSelectedCollections(); the singular getters throw
      collectionsPlural: !!(win && win.ZoteroPane && typeof win.ZoteroPane.getSelectedCollections === "function"),
      // Zotero 11: native pinned tabs and tear-off
      nativePinning: !!(tabs && typeof tabs.setPinned === "function"),
      nativeTearOff: !!(tabs && (typeof tabs._onTabTearOff === "function" || typeof tabs.moveToWindow === "function")),
      multipleMainWindows: typeof Zotero.getMainWindows === "function" && major >= 11,
      // Zotero 10: a document opened “in a new window” is a reader window (reader.xhtml) with one document
      readerWindows: major < 11 && !!(Zotero.Reader && typeof Zotero.Reader.open === "function"),
    };
  },

  describe() {
    const f = this.features;
    return "Zotero " + f.zotero + ", features: " + Object.entries(f)
      .filter(([k, v]) => k !== "zotero" && v).map(([k]) => k).join(", ");
  },

  mainWindow() {
    try {
      return Zotero.getMainWindow();
    }
    catch (e) {
      return null;
    }
  },

  // --- Tab events ------------------------------------------------------

  /** Observers for tab events: fn(event, ids, extraData); event is add, close, select, load, unload. */
  onTabEvent(fn) {
    this._listeners.add(fn);
    return () => this._listeners.delete(fn);
  },

  emit(event, ids, extraData) {
    for (const fn of [...this._listeners]) {
      try {
        fn(event, ids, extraData);
      }
      catch (e) {
        this.SB.logError(e);
      }
    }
  },

  // --- Reading ---------------------------------------------------------

  /** The tabs of a main window: [{ id, type, title, itemID, selected }]. */
  getTabs(win) {
    const tabs = win && win.Zotero_Tabs;
    if (!tabs || !Array.isArray(tabs._tabs)) {
      return [];
    }
    return tabs._tabs.map(t => ({
      id: t.id,
      type: t.type,
      title: t.title,
      itemID: t.data && t.data.itemID,
      selected: t.id === tabs.selectedID,
      pinned: !!t.pinned,
    }));
  },

  selectedID(win) {
    return win && win.Zotero_Tabs ? win.Zotero_Tabs.selectedID : null;
  },

  /**
   * Everything the tab bar needs to draw one tab, in Zotero's order. Mirrors
   * what Zotero_Tabs._update() passes to the React tab bar (Zotero 10.0.8).
   */
  tabsForBar(win) {
    const tabs = win && win.Zotero_Tabs;
    if (!tabs || !Array.isArray(tabs._tabs)) {
      return [];
    }
    return tabs._tabs.map((t, index) => {
      const contentType = String(t.type || "").split("-")[0];
      const library = t.id === "zotero-pane" || contentType === "library";
      return {
        id: t.id,
        index,
        type: t.type,
        contentType,
        library,
        title: t.title || "",
        renderTitle: contentType === "reader",
        selected: t.id === tabs.selectedID,
        isItemType: !library,
        icon: (t.data && t.data.icon) || null,
        // Icon of the item type of the parent (journal article, report, …), if there is one
        parentType: library ? null : this.parentItemType(t.data && t.data.itemID),
        itemID: t.data && t.data.itemID,
        audioStatus: t.audioStatus || null,
        // When Zotero last left the tab (for “recently used”)
        timeUnselected: Number(t.timeUnselected) || 0,
      };
    });
  },

  /** Item type of the parent item of an attachment (for its icon), or null. */
  parentItemType(itemID) {
    try {
      const item = itemID && Zotero.Items.get(itemID);
      const parent = item && item.parentItem;
      return parent && parent.isRegularItem && parent.isRegularItem() ? parent.itemType : null;
    }
    catch (e) {
      return null;
    }
  },

  /** Text and markup (italics etc.) of a title, as Zotero shows it in its tab bar. */
  renderTitle(title, target) {
    try {
      return Zotero.Utilities.Internal.renderItemTitle(title, target);
    }
    catch (e) {
      target.textContent = title;
      return title;
    }
  },

  /**
   * Call fn after every redraw of Zotero's tab bar: Zotero_Tabs._update()
   * runs after each change (add, close, select, move, rename, load).
   * Returns a function that removes the hook.
   */
  hookUpdate(win, fn) {
    const tabs = win && win.Zotero_Tabs;
    if (!tabs || typeof tabs._update !== "function") {
      throw new Error("Zotero_Tabs._update not found");
    }
    const original = tabs._update;
    const wrapper = function (...args) {
      const result = original.apply(this, args);
      try {
        fn();
      }
      catch (e) {
        BetterTabs.logError(e);
      }
      return result;
    };
    wrapper.btabsOriginal = original;
    tabs._update = wrapper;
    return () => {
      if (tabs._update === wrapper) {
        tabs._update = original;
      }
      else {
        // Another plugin wrapped it after us: leave the chain intact, stop calling fn
        fn = () => {};
      }
    };
  },

  /**
   * Zotero's “List All Tabs” (button and shortcut) calls
   * Zotero_Tabs.showTabsMenu(visibility, button). Calls without Zotero's
   * own button (the shortcut) go to fn while it returns true.
   */
  hookTabsMenu(win, fn) {
    const tabs = win && win.Zotero_Tabs;
    if (!tabs || typeof tabs.showTabsMenu !== "function") {
      return () => {};
    }
    const original = tabs.showTabsMenu;
    const wrapper = function (visibility, button) {
      try {
        if (button === undefined && fn(visibility)) {
          return undefined;
        }
      }
      catch (e) {
        BetterTabs.logError(e);
      }
      return original.call(this, visibility, button);
    };
    tabs.showTabsMenu = wrapper;
    return () => {
      if (tabs.showTabsMenu === wrapper) {
        tabs.showTabsMenu = original;
      }
      else {
        fn = () => false;
      }
    };
  },

  // --- Actions -----------------------------------------------------------

  select(win, id) {
    win.Zotero_Tabs.select(id);
  },

  close(win, ids) {
    win.Zotero_Tabs.close(ids);
  },

  /**
   * Unload documents that are not shown (Zotero's own unloading: the tab
   * stays, the document loads again when the tab is selected). Returns the
   * number of tabs unloaded.
   */
  unloadInactive(win) {
    const tabs = win.Zotero_Tabs;
    let n = 0;
    for (const tab of tabs._tabs.slice()) {
      if (tab.id === tabs.selectedID || tab.id === "zotero-pane") {
        continue;
      }
      let loaded = false;
      try {
        loaded = tabs.parseTabType(tab.type).tabState !== "unloaded" && typeof tabs.canUnload === "function" && tabs.canUnload(tab.id);
      }
      catch (e) {}
      if (loaded) {
        tabs.unload(tab.id);
        n++;
      }
    }
    return n;
  },

  /** Number of tabs that unloadInactive would unload. */
  countUnloadable(win) {
    const tabs = win.Zotero_Tabs;
    try {
      return tabs._tabs.filter(tab => tab.id !== tabs.selectedID && tab.id !== "zotero-pane"
        && tabs.parseTabType(tab.type).tabState !== "unloaded" && typeof tabs.canUnload === "function" && tabs.canUnload(tab.id)).length;
    }
    catch (e) {
      return 0;
    }
  },

  /** index as in Zotero: position before the tab that has this index now (1 … number of tabs). */
  move(win, id, index) {
    win.Zotero_Tabs.move(id, index);
  },

  /**
   * Move several tabs together so that they stand, in their present order,
   * before the tab that has the index “index” now (1 … number of tabs).
   */
  /** Put the tabs into this order (ids of all tabs; the library tab stays first). */
  setOrder(win, ids) {
    const tabs = win.Zotero_Tabs;
    for (let i = 1; i < ids.length; i++) {
      const now = tabs._tabs.findIndex(t => t.id === ids[i]);
      if (now > 0 && now !== i) {
        tabs.move(ids[i], i);
      }
    }
  },

  /** Item ID of "libraryID/key", or null. */
  itemIDOfKey(key) {
    const [lib, k] = String(key || "").split("/");
    const item = lib && k && Zotero.Items.getByLibraryAndKey(Number(lib), k);
    return item ? item.id : null;
  },

  /** Open attachments in tabs in the background (a saved group); returns the IDs that were opened. */
  async openItems(win, itemIDs) {
    const opened = [];
    for (const id of itemIDs) {
      try {
        await Zotero.Reader.open(id, null, { openInBackground: true });
        opened.push(id);
      }
      catch (e) {
        BetterTabs.logError(e);
      }
    }
    return opened;
  },

  moveBlock(win, ids, index) {
    const order = win.Zotero_Tabs._tabs.map(t => t.id);
    const moving = order.filter(id => ids.includes(id));
    if (!moving.length) {
      return;
    }
    const before = order.slice(0, index).filter(id => !moving.includes(id)).length;
    const rest = order.filter(id => !moving.includes(id));
    const target = [...rest.slice(0, before), ...moving, ...rest.slice(before)];
    for (let i = 1; i < target.length; i++) {
      const now = win.Zotero_Tabs._tabs.findIndex(t => t.id === target[i]);
      if (now !== i && now > 0) {
        win.Zotero_Tabs.move(target[i], i);
      }
    }
  },

  /**
   * New collection with the items of these tabs (parent items of
   * attachments), in the library of the first item. Returns the number of
   * items added.
   */
  async saveAsCollection(name, itemIDs) {
    const items = [];
    for (const id of itemIDs) {
      const item = Zotero.Items.get(id);
      if (!item) {
        continue;
      }
      const top = item.parentItemID ? Zotero.Items.get(item.parentItemID) : item;
      if (top && !items.includes(top)) {
        items.push(top);
      }
    }
    if (!items.length) {
      return 0;
    }
    const libraryID = items[0].libraryID;
    const ids = items.filter(i => i.libraryID === libraryID).map(i => i.id);
    const collection = new Zotero.Collection();
    collection.libraryID = libraryID;
    collection.name = name;
    await collection.saveTx();
    await Zotero.DB.executeTransaction(async () => {
      await collection.addItems(ids);
    });
    return ids.length;
  },

  /** Zotero's context menu of a tab (screen coordinates). */
  openMenu(win, screenX, screenY, id) {
    win.Zotero_Tabs._openMenu(screenX, screenY, id);
  },

  toggleAudio(win, id) {
    win.Zotero_Tabs.toggleAudio(id);
  },

  refocus(win) {
    try {
      win.Zotero_Tabs.refocus();
    }
    catch (e) {}
  },

  /** Reopen the tabs closed last (Zotero's “Reopen Closed Tab”). */
  undoClose(win) {
    try {
      win.Zotero_Tabs.undoClose();
    }
    catch (e) {
      BetterTabs.logError(e);
    }
  },

  // --- Library --------------------------------------------------------------

  /**
   * Names from the library to the selected collection, e.g.
   * ["My Library", "Projects", "Theory"]; null if several rows are selected.
   * Zotero 10: getCollectionTreeRows() (the singular getter throws with a
   * multiple selection).
   */
  /** The one selected collection in the library, or null. */
  selectedCollection(win) {
    try {
      const pane = win.ZoteroPane;
      const list = this.features.collectionsPlural ? pane.getSelectedCollections() : [pane.getSelectedCollection()];
      return list && list.length === 1 ? list[0] : null;
    }
    catch (e) {
      return null;
    }
  },

  libraryPath(win) {
    try {
      const pane = win.ZoteroPane;
      const rows = typeof pane.getCollectionTreeRows === "function" ? pane.getCollectionTreeRows() : [pane.getCollectionTreeRow()];
      if (!rows || rows.length !== 1 || !rows[0]) {
        return null;
      }
      const row = rows[0];
      const libraryID = row.ref && row.ref.libraryID;
      const libName = libraryID ? Zotero.Libraries.getName(libraryID) : null;
      if (typeof row.isLibrary === "function" && row.isLibrary(true)) {
        return [row.getName()];
      }
      if (typeof row.isCollection === "function" && row.isCollection()) {
        const names = [];
        let c = row.ref;
        let guard = 0;
        while (c && guard++ < 50) {
          names.unshift(c.name);
          c = c.parentID ? Zotero.Collections.get(c.parentID) : null;
        }
        return libName ? [libName, ...names] : names;
      }
      return libName ? [libName, row.getName()] : [row.getName()];
    }
    catch (e) {
      return null;
    }
  },

  // --- Windows (W1–W3) ------------------------------------------------------------
  //
  // Zotero 10: “Move Tab → Move to New Window” (tab hook moveToNewWindow)
  // closes the tab and opens the document in a reader window
  // (chrome://zotero/content/reader.xhtml, windowtype “zotero:reader”, one
  // document per window; window.reader is its ReaderWindow, set when the
  // window's document has loaded). Zotero 11: every window is a main window
  // with tabs; Zotero_Tabs._onTabTearOff() and moveToWindow() move tabs.

  /** A tab of a main window: { tab, index, type ("reader", "note", "library"), itemID, pinned }, or null. */
  tabInfo(win, id) {
    const tabs = win && win.Zotero_Tabs;
    let found = null;
    try {
      found = tabs._getTab(id);
    }
    catch (e) {
      return null;
    }
    const tab = found && found.tab;
    if (!tab) {
      return null;
    }
    let type = id === "zotero-pane" ? "library" : String(tab.type || "").split("-")[0];
    try {
      type = tabs.parseTabType(tab.type).tabContentType || type;
    }
    catch (e) {}
    return { tab, index: found.tabIndex, type, itemID: tab.data && tab.data.itemID, pinned: !!tab.pinned };
  },

  /** Whether Zotero can move this tab into a window of its own. */
  canTearOff(win, id) {
    const info = this.tabInfo(win, id);
    if (!info || info.type === "library" || info.pinned) {
      return false;
    }
    try {
      return !!win.Zotero_Tabs._hasHook(info.type, "moveToNewWindow");
    }
    catch (e) {
      return false;
    }
  },

  /** Write the reading position of a document now, so that it opens again at the same place. */
  async flushReader(reader) {
    try {
      if (reader && typeof reader._flushState === "function") {
        await reader._flushState();
      }
    }
    catch (e) {
      BetterTabs.logError(e);
    }
  },

  /** Zotero 11: tear a tab off into a new main window whose top left corner is at screenX/screenY. */
  tearOffNative(win, id, screenX, screenY) {
    win.Zotero_Tabs._onTabTearOff(id, Math.round(screenX), Math.round(screenY));
  },

  /** Zotero 11: move a tab to another main window (at the end); resolves to its ID there, or null. */
  async moveTabToWindow(sourceWin, id, targetWin) {
    try {
      return await sourceWin.Zotero_Tabs.moveToWindow(id, targetWin);
    }
    catch (e) {
      BetterTabs.logError(e);
      return null;
    }
  },

  /** All open main windows. */
  mainWindows() {
    try {
      return Zotero.getMainWindows().filter(w => w && !w.closed && w.Zotero_Tabs);
    }
    catch (e) {
      const w = this.mainWindow();
      return w ? [w] : [];
    }
  },

  /**
   * Zotero 10: move a tab into a reader window with Zotero's own hook.
   * Resolves to the new window (only for documents; notes open in Zotero's
   * note window), or null.
   */
  async moveTabToReaderWindow(win, id) {
    const info = this.tabInfo(win, id);
    if (!info || !this.canTearOff(win, id)) {
      return null;
    }
    if (info.type === "reader") {
      await this.flushReader(Zotero.Reader.getByTabID(id));
    }
    await win.Zotero_Tabs._getHook(info.type, "moveToNewWindow")(info.tab, info.index);
    return info.type === "reader" ? this.readerWindowOfItem(info.itemID) : null;
  },

  /** Zotero 10: the reader window that shows an item, or null. */
  readerWindowOfItem(itemID) {
    try {
      const reader = Zotero.Reader._readers.find(r => r.itemID === itemID && !r.tabID && r._window
        && (r.constructor && r.constructor.name === "ReaderWindow"));
      return reader && !reader._window.closed ? reader._window : null;
    }
    catch (e) {
      return null;
    }
  },

  isReaderWindow(win) {
    try {
      return !!win && !win.closed && win.document.documentElement.getAttribute("windowtype") === "zotero:reader";
    }
    catch (e) {
      return false;
    }
  },

  /** Zotero 10: all open reader windows. */
  readerWindows() {
    const out = [];
    try {
      for (const w of Services.wm.getEnumerator("zotero:reader")) {
        if (w && !w.closed) {
          out.push(w);
        }
      }
    }
    catch (e) {}
    return out;
  },

  /** Zotero 10: the ReaderWindow of a reader window, or null before its document has loaded. */
  readerOf(win) {
    try {
      return (win && win.reader) || null;
    }
    catch (e) {
      return null;
    }
  },

  readerItemID(win) {
    const r = this.readerOf(win);
    return r ? r.itemID : null;
  },

  /** Title of the document of a reader window, as Zotero shows it in a tab. */
  readerTitle(win) {
    const r = this.readerOf(win);
    if (r && r._title) {
      return r._title;
    }
    try {
      const item = r && Zotero.Items.get(r.itemID);
      return item ? item.getDisplayTitle() : (win.document.title || "");
    }
    catch (e) {
      return "";
    }
  },

  /** Zotero's icon of the attachment type ("attachmentPDF" …), as in its tab bar. */
  itemIconName(itemID) {
    try {
      const item = itemID && Zotero.Items.get(itemID);
      return item ? item.getItemTypeIconName(true) : null;
    }
    catch (e) {
      return null;
    }
  },

  /**
   * Zotero 10: open the document of a reader window as a tab of the main
   * window and close the reader window (W3). The reading position is
   * written first, so the tab opens at the same place. Resolves to the ID
   * of the new tab, or null.
   */
  async readerWindowToTab(readerWin, mainWin) {
    const reader = this.readerOf(readerWin);
    const itemID = reader && reader.itemID;
    if (!itemID) {
      return null;
    }
    await this.flushReader(reader);
    let secondViewState;
    try {
      secondViewState = reader.getSecondViewState();
    }
    catch (e) {}
    reader.close();
    const opened = await Zotero.Reader.open(itemID, null, { secondViewState });
    if (opened && opened.tabID) {
      return opened.tabID;
    }
    try {
      return mainWin.Zotero_Tabs.getTabIDByItemID(itemID) || null;
    }
    catch (e) {
      return null;
    }
  },

  /** Zotero 10: close a reader window the way its own close button does. */
  closeReaderWindow(win) {
    const r = this.readerOf(win);
    if (r && typeof r.close === "function") {
      r.close();
    }
    else {
      win.close();
    }
  },

  /**
   * Zotero 10: call fn before Zotero focuses the document of a reader
   * window (for instance when it is opened again from the library), so that
   * a hidden window of a window group is shown first. Returns the function
   * that removes the patch.
   */
  onReaderFocus(win, fn) {
    const reader = this.readerOf(win);
    if (!reader) {
      return () => {};
    }
    const own = Object.prototype.hasOwnProperty.call(reader, "focus");
    const original = reader.focus;
    const wrapper = function (...args) {
      try {
        fn();
      }
      catch (e) {
        BetterTabs.logError(e);
      }
      return original.apply(this, args);
    };
    reader.focus = wrapper;
    return () => {
      if (reader.focus === wrapper) {
        if (own) {
          reader.focus = original;
        }
        else {
          delete reader.focus;
        }
      }
    };
  },

  // --- Native windows: visibility, position and size ---

  /** The native window behind a DOM window (Gecko's nsIBaseWindow). */
  baseWindow(win) {
    return win.docShell.treeOwner.QueryInterface(Components.interfaces.nsIBaseWindow);
  },

  /**
   * Windows that Better Tabs has hidden. Gecko cannot say whether a window
   * is hidden: nsIBaseWindow.visibility of a top-level window always reads
   * true (AppWindow::GetVisibility, Mozilla bug 306245), so the state is
   * kept here.
   */
  _hidden: new WeakSet(),

  /**
   * Show or hide a window completely (hidden: no entry in the taskbar); used
   * for the windows of a window group. If the native window cannot be hidden,
   * it is minimized instead. Returns false in that case.
   */
  setWindowVisible(win, visible) {
    const wasVisible = this.isWindowVisible(win);
    if (visible) {
      this._hidden.delete(win);
    }
    else {
      this._hidden.add(win);
    }
    if (wasVisible === visible) {
      return true;
    }
    try {
      this.baseWindow(win).visibility = visible;
      return true;
    }
    catch (e) {
      BetterTabs.logError(e);
      try {
        if (!visible) {
          win.minimize();
        }
        else if (win.windowState === win.STATE_MINIMIZED) {
          win.restore();
        }
      }
      catch (_) {}
      return false;
    }
  },

  /** Whether a window is shown: not hidden by Better Tabs (see _hidden). */
  isWindowVisible(win) {
    try {
      if (!win || win.closed) {
        return false;
      }
    }
    catch (e) {
      return false;
    }
    return !this._hidden.has(win);
  },

  /** Position, size and state of a window. */
  geometry(win) {
    try {
      return { x: win.screenX, y: win.screenY, w: win.outerWidth, h: win.outerHeight, maximized: win.windowState === win.STATE_MAXIMIZED };
    }
    catch (e) {
      return null;
    }
  },

  setGeometry(win, g) {
    if (!g || !win || win.closed) {
      return;
    }
    try {
      if (g.maximized) {
        if (win.windowState !== win.STATE_MAXIMIZED) {
          win.maximize();
        }
        return;
      }
      if (win.windowState === win.STATE_MAXIMIZED || win.windowState === win.STATE_MINIMIZED) {
        win.restore();
      }
      win.moveTo(g.x, g.y);
      win.resizeTo(g.w, g.h);
    }
    catch (e) {
      BetterTabs.logError(e);
    }
  },

  /** Move a window's top left corner to screenX/screenY, keeping it on the screen it lands on. */
  placeWindow(win, screenX, screenY) {
    if (!win || win.closed) {
      return;
    }
    try {
      if (win.windowState === win.STATE_MAXIMIZED || win.windowState === win.STATE_MINIMIZED) {
        win.restore();
      }
      win.moveTo(Math.round(screenX), Math.round(screenY));
      // The screen the window is on now
      const s = win.screen;
      const w = Math.min(win.outerWidth, s.availWidth);
      const h = Math.min(win.outerHeight, s.availHeight);
      if (w !== win.outerWidth || h !== win.outerHeight) {
        win.resizeTo(w, h);
      }
      const x = Math.max(s.availLeft, Math.min(win.screenX, s.availLeft + s.availWidth - w));
      const y = Math.max(s.availTop, Math.min(win.screenY, s.availTop + s.availHeight - h));
      if (x !== win.screenX || y !== win.screenY) {
        win.moveTo(x, y);
      }
    }
    catch (e) {
      BetterTabs.logError(e);
    }
  },

  // --- Menus (Zotero.MenuManager, Zotero 8 and later) ---------------------------

  registerMenu(options) {
    if (!this.features.menuManager) {
      return null;
    }
    try {
      const id = Zotero.MenuManager.registerMenu(options);
      if (!id) {
        // Zotero refused the menu (its reason is in the debug output, “MenuAPI”)
        BetterTabs.log("menu refused by Zotero: " + options.menuID + " (" + options.target + ")");
      }
      return id || null;
    }
    catch (e) {
      BetterTabs.logError(e);
      return null;
    }
  },

  unregisterMenu(menuID) {
    try {
      Zotero.MenuManager.unregisterMenu(menuID);
    }
    catch (e) {}
  },
};
