/* Better Tabs – groups: data, storage and undo (roadmap F4, G1)
 *
 * Groups are stored in better-tabs/groups.json in the Zotero data
 * directory. A group knows its members by the key of their item
 * ("libraryID/key"), not by tab IDs, which Zotero creates anew at every
 * start. Zotero restores the tabs and their order after a restart; the
 * groups follow because their members are the same items.
 *
 *   { version: 1, groups: [{ id, name, color, collapsed, members: [key] }] }
 *
 * color: index of a slot of the chosen palette (0–8), or "#rrggbb".
 *
 * Every change of the groups first stores a snapshot, so that it can be
 * undone (as many steps as set under Advanced).
 */

/* global Zotero, Services, BetterTabs */

BetterTabs.Groups = {
  data: { version: 1, groups: [] },
  path: null,
  undoStack: [],
  _listeners: new Set(),
  _saveTimer: null,
  _keys: new Map(), // itemID → "libraryID/key"

  get SB() {
    return BetterTabs;
  },

  /** Order of the colors for new groups: blue, red, yellow, green, pink, purple, teal, orange, gray. */
  NEW_COLOR_ORDER: [1, 2, 3, 4, 5, 6, 7, 8, 0],

  async init() {
    const Store = this.SB.Store;
    this.path = Store.join(Store.dir, "groups.json");
    const { data } = await Store.readJSON(this.path);
    this.data = this.sanitize(data);
  },

  sanitize(input) {
    const out = { version: 1, groups: [] };
    const list = input && Array.isArray(input.groups) ? input.groups : [];
    const ids = new Set();
    for (const g of list) {
      if (!g || typeof g !== "object" || typeof g.id !== "string" || ids.has(g.id)) {
        continue;
      }
      ids.add(g.id);
      const color = Number.isInteger(g.color) && g.color >= 0 && g.color < 9 ? g.color : (this.SB.normalize(g.color) || 1);
      out.groups.push({
        id: g.id.slice(0, 60),
        name: typeof g.name === "string" ? g.name.slice(0, 200) : "",
        color,
        collapsed: g.collapsed === true,
        members: Array.isArray(g.members) ? g.members.filter(k => typeof k === "string" && /^\d+\/\w+$/.test(k)) : [],
      });
    }
    return out;
  },

  onChange(fn) {
    this._listeners.add(fn);
    return () => this._listeners.delete(fn);
  },

  emit() {
    for (const fn of [...this._listeners]) {
      try {
        fn();
      }
      catch (e) {
        this.SB.logError(e);
      }
    }
  },

  /** Save after a short pause (several changes in a row are written once). */
  save() {
    this._dirty = true;
    if (this._saveTimer) {
      return;
    }
    this._saveTimer = true;
    this.SB.setTimeout(() => {
      this._saveTimer = null;
      if (this._dirty) {
        this._dirty = false;
        this.flush().catch(e => this.SB.logError(e));
      }
    }, 300);
  },

  async flush() {
    if (!this.path) {
      return;
    }
    await Zotero.File.createDirectoryIfMissingAsync(this.SB.Store.dir);
    await Zotero.File.putContentsAsync(this.path, JSON.stringify(this.data, null, 2));
  },

  shutdown() {
    if (this._dirty) {
      this._dirty = false;
      this.flush().catch(e => this.SB.logError(e));
    }
    this._listeners.clear();
  },

  // --- Keys of items ------------------------------------------------------

  /** "libraryID/key" of the item of a tab, or null (library tab, item not loaded). */
  keyOf(itemID) {
    if (!itemID) {
      return null;
    }
    if (this._keys.has(itemID)) {
      return this._keys.get(itemID);
    }
    try {
      const item = Zotero.Items.get(itemID);
      const key = item ? item.libraryID + "/" + item.key : null;
      if (key) {
        this._keys.set(itemID, key);
      }
      return key;
    }
    catch (e) {
      return null;
    }
  },

  // --- Reading ------------------------------------------------------------

  get(id) {
    return this.data.groups.find(g => g.id === id) || null;
  },

  groupOfKey(key) {
    return key ? this.data.groups.find(g => g.members.includes(key)) || null : null;
  },

  /** CSS color of a group with the palette from the settings. */
  colorOf(group) {
    if (typeof group.color === "string") {
      return group.color;
    }
    const colors = this.SB.palette(this.SB.setting("groupPalette")).colors;
    return colors[group.color] || colors[1];
  },

  // --- Undo -----------------------------------------------------------------

  /** Store the state before a change. label: string key of the action (“undoCreate” …). extra: data for special undo steps. */
  snapshot(label, extra) {
    this.undoStack.push({ label, state: JSON.stringify(this.data), extra: extra || null });
    const max = this.SB.setting("undoSteps");
    while (this.undoStack.length > max) {
      this.undoStack.shift();
    }
  },

  canUndo() {
    return this.undoStack.length > 0;
  },

  undoLabel() {
    const top = this.undoStack[this.undoStack.length - 1];
    return top ? this.SB.S("undoAction", { action: this.SB.S(top.label) }) : null;
  },

  /** Undo the last change; for a closed group, Zotero reopens its tabs first. */
  undo(win) {
    const top = this.undoStack.pop();
    if (!top) {
      return;
    }
    if (top.extra && top.extra.reopen && win) {
      this.SB.TabsAPI.undoClose(win);
    }
    this.data = this.sanitize(JSON.parse(top.state));
    this.save();
    this.emit();
  },

  // --- Changes ----------------------------------------------------------------

  /** Remove keys from every group; empty groups are deleted. */
  _detach(keys) {
    for (const g of this.data.groups) {
      g.members = g.members.filter(k => !keys.includes(k));
    }
    this.data.groups = this.data.groups.filter(g => g.members.length);
  },

  _newName() {
    const used = new Set(this.data.groups.map(g => g.name));
    let n = 1;
    while (used.has(this.SB.S("groupDefaultName", { n }))) {
      n++;
    }
    return this.SB.S("groupDefaultName", { n });
  },

  _newColor() {
    const used = this.data.groups.map(g => g.color);
    return this.NEW_COLOR_ORDER.find(c => !used.includes(c)) ?? this.NEW_COLOR_ORDER[this.data.groups.length % 9];
  },

  /** New group with these item keys; returns the group. */
  create(keys, { name, color } = {}) {
    keys = keys.filter(Boolean);
    if (!keys.length) {
      return null;
    }
    this.snapshot("undoCreate");
    this._detach(keys);
    const group = {
      id: this.SB.uid("g"),
      name: name || this._newName(),
      color: color ?? this._newColor(),
      collapsed: false,
      members: keys.slice(),
    };
    this.data.groups.push(group);
    this.save();
    this.emit();
    return group;
  },

  add(groupID, keys) {
    const group = this.get(groupID);
    keys = keys.filter(Boolean);
    if (!group || !keys.length) {
      return;
    }
    this.snapshot("undoAdd");
    this._detach(keys);
    const target = this.get(groupID) || group;
    if (!this.data.groups.includes(target)) {
      this.data.groups.push(target);
    }
    target.members.push(...keys.filter(k => !target.members.includes(k)));
    this.save();
    this.emit();
  },

  /** Take keys out of their groups (one undo step). */
  remove(keys, { undo = true } = {}) {
    keys = keys.filter(Boolean);
    if (!keys.some(k => this.groupOfKey(k))) {
      return;
    }
    if (undo) {
      this.snapshot("undoRemove");
    }
    this._detach(keys);
    this.save();
    this.emit();
  },

  /** Move a key into a group or out of all groups after dragging (one undo step). */
  place(key, groupID) {
    const current = this.groupOfKey(key);
    if ((current && current.id) === (groupID || undefined) || (!current && !groupID)) {
      return;
    }
    if (groupID) {
      this.add(groupID, [key]);
    }
    else {
      this.remove([key]);
    }
  },

  /** Move several keys into a group, or out of all groups (one undo step). */
  placeMany(keys, groupID) {
    keys = keys.filter(Boolean);
    const moving = keys.filter(k => ((this.groupOfKey(k) || {}).id || null) !== (groupID || null));
    if (!moving.length) {
      return;
    }
    if (groupID) {
      this.add(groupID, moving);
    }
    else {
      this.remove(moving);
    }
  },

  setCollapsed(groupID, collapsed, { undo = false } = {}) {
    const g = this.get(groupID);
    if (!g || g.collapsed === collapsed) {
      return;
    }
    if (undo) {
      this.snapshot(collapsed ? "undoCollapse" : "undoExpand");
    }
    g.collapsed = collapsed;
    this.save();
    this.emit();
  },

  rename(groupID, name, { undo = true } = {}) {
    const g = this.get(groupID);
    name = String(name || "").trim().slice(0, 200);
    if (!g || !name || g.name === name) {
      return;
    }
    if (undo) {
      this.snapshot("undoRename");
    }
    g.name = name;
    this.save();
    this.emit();
  },

  setColor(groupID, color, { undo = true } = {}) {
    const g = this.get(groupID);
    if (!g || g.color === color) {
      return;
    }
    if (undo) {
      this.snapshot("undoColor");
    }
    g.color = color;
    this.save();
    this.emit();
  },

  ungroup(groupID) {
    if (!this.get(groupID)) {
      return;
    }
    this.snapshot("undoUngroup");
    this.data.groups = this.data.groups.filter(g => g.id !== groupID);
    this.save();
    this.emit();
  },

  /**
   * Members that are no longer open anywhere leave their groups; empty
   * groups disappear. Not while Zotero shuts down (then the tabs are only
   * closed with the window and come back at the next start).
   */
  prune(openKeys) {
    if (Services.startup.shuttingDown) {
      return;
    }
    const open = new Set(openKeys);
    const before = JSON.stringify(this.data.groups);
    for (const g of this.data.groups) {
      g.members = g.members.filter(k => open.has(k));
    }
    this.data.groups = this.data.groups.filter(g => g.members.length);
    if (JSON.stringify(this.data.groups) !== before) {
      this.save();
      this.emit();
    }
  },
};
