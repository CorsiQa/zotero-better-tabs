/* Better Tabs – workspaces and recently closed tabs (roadmap S2, S3)
 *
 * BetterTabs.Workspaces keeps the whole tab bar under a name: the tabs in
 * their order, the groups (name, color, collapsed, pinned) and the pinned
 * tabs (groups.json, field “workspaces”). Opening a workspace adds its
 * tabs that are not open, puts them in their order behind the open ones
 * and forms its groups again; “Open and close other tabs” closes the rest
 * first (with Undo). “Update” stores the present tab bar under the name.
 *
 * BetterTabs.Closed lists what was closed in this session: single tabs,
 * tabs closed together and groups (with name and color), newest first.
 * Zotero's own “Reopen closed tab” knows only tabs; reopening a group here
 * forms the group again. Tabs that went into a window or were unloaded by
 * Zotero are not closed and do not appear.
 */

/* global Zotero, Services, BetterTabs */

BetterTabs.Workspaces = {
  get SB() {
    return BetterTabs;
  },

  get API() {
    return BetterTabs.TabsAPI;
  },

  list() {
    return (this.SB.Groups.data.workspaces || []).slice().sort((a, b) => b.savedAt - a.savedAt);
  },

  /** The tab bar of a main window as a workspace (without id and name). */
  capture(win) {
    const G = this.SB.Groups;
    const keys = [];
    for (const t of this.API.tabsForBar(win)) {
      const k = !t.library && t.itemID && t.contentType === "reader" ? G.keyOf(t.itemID) : null;
      k && !keys.includes(k) && keys.push(k);
    }
    const groups = G.data.groups.filter(g => g.members.some(k => keys.includes(k))).map(g => ({
      name: g.name,
      color: g.color,
      collapsed: !!g.collapsed,
      pinned: G.isPinnedGroup(g.id),
      members: g.members.filter(k => keys.includes(k)),
    }));
    return { tabs: keys, groups, pinnedKeys: keys.filter(k => G.isPinnedKey(k)) };
  },

  defaultName() {
    const d = new Date();
    return this.SB.S("wsDefaultName", { date: d.toLocaleDateString(Zotero.locale || undefined), time: d.toLocaleTimeString(Zotero.locale || undefined, { hour: "2-digit", minute: "2-digit" }) });
  },

  /** Ask for a name and store the tab bar as a new workspace. */
  saveAs(win) {
    const now = this.capture(win);
    if (!now.tabs.length) {
      this.SB.notify(this.SB.S("wsEmpty"));
      return null;
    }
    const value = { value: this.defaultName() };
    const ok = Services.prompt.prompt(win, this.SB.S("wsSaveTitle"), this.SB.S("wsSavePrompt"), value, null, {});
    const name = ok && String(value.value || "").trim();
    if (!name) {
      return null;
    }
    const ws = this.SB.Groups.putWorkspace(Object.assign({ id: this.SB.uid("w"), name, savedAt: Date.now() }, now));
    this.SB.notify(this.SB.S("wsSaved", { name }));
    return ws;
  },

  /** Store the present tab bar under the name of a workspace. */
  update(win, id) {
    const ws = this.SB.Groups.getWorkspace(id);
    const now = this.capture(win);
    if (!ws || !now.tabs.length) {
      return;
    }
    this.SB.Groups.putWorkspace(Object.assign({}, ws, now, { savedAt: Date.now() }));
  },

  async open(win, id, { replace = false } = {}) {
    const SB = this.SB;
    const G = SB.Groups;
    const API = this.API;
    const ws = G.getWorkspace(id);
    const bar = SB.TabBars.bars.get(win);
    if (!ws) {
      return;
    }
    if (replace) {
      // The other tabs close first; Undo brings them back with their groups
      const ids = API.tabsForBar(win).filter(t => !t.library && !(t.itemID && ws.tabs.includes(G.keyOf(t.itemID)))).map(t => t.id);
      if (ids.length) {
        G.snapshot("undoCloseAll", { reopen: true });
        API.close(win, ids);
      }
    }
    const openKeys = new Set(API.tabsForBar(win).map(t => t.itemID && G.keyOf(t.itemID)).filter(Boolean));
    const missing = ws.tabs.filter(k => !openKeys.has(k));
    const itemIDs = missing.map(k => API.itemIDOfKey(k)).filter(Boolean);
    if (!itemIDs.length && !ws.tabs.some(k => openKeys.has(k))) {
      SB.notify(SB.S("savedMissing"));
      return;
    }
    SB.AutoGroup.pause(true);
    try {
      await API.openItems(win, itemIDs);
    }
    finally {
      SB.AutoGroup.pause(false);
    }
    const apply = () => {
      // Order: the other tabs keep theirs, the tabs of the workspace follow in its order
      const tabs = API.tabsForBar(win);
      const idOf = new Map(tabs.filter(t => t.itemID).map(t => [G.keyOf(t.itemID), t.id]));
      const wsIDs = ws.tabs.map(k => idOf.get(k)).filter(Boolean);
      const others = tabs.map(t => t.id).filter(x => !wsIDs.includes(x));
      API.setOrder(win, [...others, ...wsIDs]);
      G.applyLayout(ws.groups, ws.pinnedKeys);
      wsIDs.length && API.select(win, wsIDs[0]);
    };
    bar ? bar.batch(apply) : apply();
  },
};

BetterTabs.Closed = {
  MAX: 20,
  _pending: new Set(), // closings waiting to be recorded
  entries: [], // newest first: { kind: "tab" | "tabs" | "group", items: [{ itemID, key, title }], name, color, closedAt }
  known: new Map(), // tab id → { itemID, key, title } of the open tabs, kept by the tab bar
  _group: null,

  get SB() {
    return BetterTabs;
  },

  get API() {
    return BetterTabs.TabsAPI;
  },

  init() {
    this._unlisten = this.API.onTabEvent((event, ids) => {
      if (event === "close") {
        this.onClose(ids);
      }
      else {
        this.rememberAll();
      }
    });
    this.rememberAll();
  },

  rememberAll() {
    for (const win of this.API.mainWindows()) {
      this.remember(this.API.tabsForBar(win));
    }
  },

  shutdown() {
    this._unlisten && this._unlisten();
    this._unlisten = null;
    this.entries = [];
    this.known.clear();
    this._pending.clear();
  },

  /** The open tabs, after every tab event (when a tab closes, Zotero has already removed it). */
  remember(tabs) {
    const G = this.SB.Groups;
    for (const t of tabs) {
      if (!t.library && t.itemID && t.contentType === "reader") {
        this.known.set(t.id, { itemID: t.itemID, key: G.keyOf(t.itemID), title: t.title });
      }
    }
  },

  /** The tab bar closes a group: its tabs become one entry with the name and color of the group. */
  expectGroup(g) {
    this._group = { name: g.name, color: g.color, keys: g.members.slice(), at: Date.now() };
  },

  onClose(ids) {
    const flat = [].concat(...[].concat(ids).map(x => [].concat(x)));
    const items = flat.map(id => this.known.get(id)).filter(Boolean);
    flat.forEach(id => this.known.delete(id));
    if (!items.length) {
      return;
    }
    const exp = this._group;
    const group = exp && Date.now() - exp.at < 3000 && items.every(x => exp.keys.includes(x.key)) ? exp : null;
    if (group) {
      this._group = null;
    }
    // The groups before the change (a closed tab leaves its group a moment later): the state to go back to with Ctrl+Z
    const state = JSON.stringify(this.SB.Groups.data);
    // Zotero unloads a tab by closing and adding it again; W1 moves it into a window: not closed
    const run = () => {
      this._pending.delete(run);
      this.record(items, group, state);
    };
    this._pending.add(run);
    this.SB.setTimeout(() => this._pending.has(run) && run(), 600);
  },

  /** Record the closings that are still waiting for their 600 ms now (the tests, before they clean up). */
  flush() {
    [...this._pending].forEach(run => run());
  },

  record(items, group, state = null) {
    const API = this.API;
    const win = API.mainWindow();
    const open = new Set(win ? API.tabsForBar(win).map(t => t.itemID).filter(Boolean) : []);
    items = items.filter(x => !open.has(x.itemID) && !(API.features.readerWindows && API.readerWindowOfItem(x.itemID)));
    if (!items.length) {
      return;
    }
    // Zotero gives a reader tab its title only after loading: the title comes from the item
    for (const x of items) {
      x.title = this.titleOf(x.itemID) || x.title || "…";
    }
    const entry = {
      kind: group ? "group" : items.length > 1 ? "tabs" : "tab",
      items,
      name: group ? group.name : null,
      color: group ? group.color : null,
      closedAt: Date.now(),
    };
    this.entries.unshift(entry);
    this.entries.length = Math.min(this.entries.length, this.MAX);
    // Ctrl/Cmd+Z opens closed tabs again: a step of its own, unless the closing was one already
    // (closing a group, closing all tabs)
    const G = this.SB.Groups;
    const top = G.undoStack[G.undoStack.length - 1];
    const covered = group || (top && top.extra && top.extra.reopen && Date.now() - top.time < 2500);
    if (!covered && state) {
      G.pushStep(entry.kind === "tab" ? "undoCloseTab" : "undoCloseTabs", state, { reopen: true, closedEntry: entry });
    }
  },

  /** Take an entry off the list (it was opened again in another way). */
  forget(entry) {
    const i = this.entries.indexOf(entry);
    i >= 0 && this.entries.splice(i, 1);
  },

  /** Title of the parent item (or of the attachment), as Zotero names the tab. */
  titleOf(itemID) {
    try {
      const item = Zotero.Items.get(itemID);
      const top = item && (item.parentItem || item);
      return top ? String(top.getDisplayTitle() || "").trim() : "";
    }
    catch (e) {
      return "";
    }
  },

  label(entry) {
    const S = (k, a) => this.SB.S(k, a);
    if (entry.kind === "group") {
      return this.SB.Groups.unnamed(entry) ? S("closedGroupUnnamed", { n: entry.items.length }) : S("closedGroup", { name: entry.name.trim(), n: entry.items.length });
    }
    if (entry.kind === "tabs") {
      return S("closedTabs", { n: entry.items.length, title: entry.items[0].title });
    }
    return entry.items[0].title;
  },

  /** Open an entry again (default: the newest); a group is formed again with its name and color. */
  async reopen(win, entry = this.entries[0]) {
    if (!entry || !win) {
      return;
    }
    this.entries = this.entries.filter(x => x !== entry);
    const SB = this.SB;
    const API = this.API;
    const ids = entry.items.map(x => x.itemID).filter(id => Zotero.Items.get(id));
    if (!ids.length) {
      SB.notify(SB.S("savedMissing"));
      return;
    }
    if (entry.kind === "tab") {
      await Zotero.Reader.open(ids[0]);
      return;
    }
    SB.AutoGroup.pause(true);
    try {
      await API.openItems(win, ids);
    }
    finally {
      SB.AutoGroup.pause(false);
    }
    if (entry.kind === "group") {
      SB.Groups.applyLayout([{ name: entry.name, color: entry.color, collapsed: false, members: entry.items.map(x => x.key).filter(Boolean) }]);
    }
    const first = API.tabsForBar(win).find(t => t.itemID === ids[0]);
    first && API.select(win, first.id);
  },
};
