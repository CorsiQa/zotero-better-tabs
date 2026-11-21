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

/* global Zotero, BetterTabs */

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

  // --- Actions (used from F3 on) ---------------------------------------

  select(win, id) {
    win.Zotero_Tabs.select(id);
  },

  close(win, ids) {
    win.Zotero_Tabs.close(ids);
  },

  move(win, id, index) {
    win.Zotero_Tabs.move(id, index);
  },
};
