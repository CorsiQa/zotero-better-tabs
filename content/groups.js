/* Better Tabs – groups: data, storage and undo (roadmap F4, G1)
 *
 * Groups are stored in better-tabs/groups.json in the Zotero data
 * directory. A group knows its members by the key of their item
 * ("libraryID/key"), not by tab IDs, which Zotero creates anew at every
 * start. Zotero restores the tabs and their order after a restart; the
 * groups follow because their members are the same items.
 *
 *   { version: 2, groups: [{ id, name, color, collapsed, members: [key] }],
 *     pins: [{ kind: "tab", key } | { kind: "group", id }],
 *     saved: [{ id, name, color, keys, savedAt }],
 *     windows: [{ keys: [key], selected: key }],
 *     workspaces: [{ id, name, savedAt, tabs: [key], pinnedKeys: [key],
 *                    groups: [{ name, color, collapsed, pinned, members: [key] }] }] }
 *
 * color: index of a slot of the chosen palette (0–7), or "#rrggbb".
 * Version 1 had nine slots with gray first; its slots move down by one.
 * pins: pinned tabs and groups in the order of pinning (roadmap P1).
 * windows: window groups of Zotero 10 (roadmap W2), documents in the order
 * of their tabs and the one that is shown; not part of undo.
 * workspaces: the whole tab bar under a name (roadmap S2): tabs in their
 * order, groups and pins; not part of undo.
 *
 * Every change of the groups first stores a snapshot, so that it can be
 * undone (as many steps as set under Advanced).
 */

/* global Zotero, Services, BetterTabs */

BetterTabs.Groups = {
  data: { version: 2, groups: [], pins: [], saved: [], windows: [], workspaces: [] },
  path: null,
  undoStack: [],
  _listeners: new Set(),
  _saveTimer: null,
  _keys: new Map(), // itemID → "libraryID/key"

  get SB() {
    return BetterTabs;
  },

  /** Order of the colors for new groups: blue, red, yellow, green, pink, purple, teal, orange, gray. */
  NEW_COLOR_ORDER: [0, 1, 2, 3, 4, 5, 6, 7],

  async init() {
    const Store = this.SB.Store;
    this.path = Store.join(Store.dir, "groups.json");
    const { data } = await Store.readJSON(this.path);
    this.data = this.sanitize(data);
  },

  sanitize(input) {
    const out = { version: 2, groups: [], pins: [], saved: [], windows: [], workspaces: [] };
    const oldSlots = !input || input.version !== 2;
    const list = input && Array.isArray(input.groups) ? input.groups : [];
    const ids = new Set();
    for (const g of list) {
      if (!g || typeof g !== "object" || typeof g.id !== "string" || ids.has(g.id)) {
        continue;
      }
      ids.add(g.id);
      let color = Number.isInteger(g.color) && g.color >= 0 && g.color < 9 ? g.color : (this.SB.normalize(g.color) || 0);
      if (oldSlots && Number.isInteger(color)) {
        color = Math.max(0, color - 1); // gray (slot 0 of version 1) becomes blue
      }
      color = Number.isInteger(color) ? Math.min(color, 7) : color;
      out.groups.push({
        id: g.id.slice(0, 60),
        name: typeof g.name === "string" ? g.name.slice(0, 200) : "",
        color,
        collapsed: g.collapsed === true,
        members: Array.isArray(g.members) ? g.members.filter(k => typeof k === "string" && /^\d+\/\w+$/.test(k)) : [],
        savedID: typeof g.savedID === "string" ? g.savedID.slice(0, 60) : null,
        // Automatic group (A2–A4): "<mode>:<collection, tag, profile or label>"
        auto: typeof g.auto === "string" ? g.auto.slice(0, 300) : null,
      });
    }
    const seen = new Set();
    for (const p of (input && Array.isArray(input.pins) ? input.pins : [])) {
      if (p && p.kind === "tab" && typeof p.key === "string" && /^\d+\/\w+$/.test(p.key) && !seen.has("t" + p.key)) {
        seen.add("t" + p.key);
        out.pins.push({ kind: "tab", key: p.key });
      }
      else if (p && p.kind === "group" && ids.has(p.id) && !seen.has("g" + p.id)) {
        seen.add("g" + p.id);
        out.pins.push({ kind: "group", id: p.id });
      }
    }
    // S1: saved groups (like bookmark folders); the items stay saved when their tabs are closed
    const savedIDs = new Set();
    for (const x of (input && Array.isArray(input.saved) ? input.saved : [])) {
      if (!x || typeof x.id !== "string" || savedIDs.has(x.id)) {
        continue;
      }
      const keys = Array.isArray(x.keys) ? x.keys.filter(k => typeof k === "string" && /^\d+\/\w+$/.test(k)) : [];
      if (!keys.length) {
        continue;
      }
      savedIDs.add(x.id);
      const color = Number.isInteger(x.color) && x.color >= 0 && x.color < 8 ? x.color : (this.SB.normalize(x.color) || 0);
      out.saved.push({ id: x.id.slice(0, 60), name: typeof x.name === "string" ? x.name.slice(0, 200) : "", color, keys, savedAt: Number(x.savedAt) || 0 });
    }
    for (const g of out.groups) {
      if (g.savedID && !savedIDs.has(g.savedID)) {
        g.savedID = null;
      }
    }
    out.windows = this.sanitizeWindows(input && input.windows);
    out.workspaces = this.sanitizeWorkspaces(input && input.workspaces);
    return out;
  },

  /** S2: workspaces with valid keys; groups keep only keys that are tabs of the workspace. */
  sanitizeWorkspaces(list) {
    const isKey = k => typeof k === "string" && /^\d+\/\w+$/.test(k);
    const out = [];
    const ids = new Set();
    for (const w of (Array.isArray(list) ? list : []).slice(0, 100)) {
      if (!w || typeof w.id !== "string" || ids.has(w.id)) {
        continue;
      }
      const tabs = [...new Set((Array.isArray(w.tabs) ? w.tabs : []).filter(isKey))];
      if (!tabs.length) {
        continue;
      }
      ids.add(w.id);
      out.push({
        id: w.id.slice(0, 60),
        name: String(w.name || "").slice(0, 120) || "?",
        savedAt: Number(w.savedAt) || Date.now(),
        tabs,
        pinnedKeys: (Array.isArray(w.pinnedKeys) ? w.pinnedKeys : []).filter(k => tabs.includes(k)),
        groups: (Array.isArray(w.groups) ? w.groups : []).map(g => ({
          name: String((g && g.name) || "").slice(0, 120),
          color: g && (typeof g.color === "number" || typeof g.color === "string") ? g.color : 0,
          collapsed: !!(g && g.collapsed),
          pinned: !!(g && g.pinned),
          members: [...new Set((g && Array.isArray(g.members) ? g.members : []).filter(k => tabs.includes(k)))],
        })).filter(g => g.members.length),
      });
    }
    return out;
  },

  // --- Workspaces (S2) ----------------------------------------------------------

  getWorkspace(id) {
    return (this.data.workspaces || []).find(w => w.id === id) || null;
  },

  /** Store a workspace (new, or in place of one with this id); returns it. */
  putWorkspace(ws) {
    const list = (this.data.workspaces || []).filter(w => w.id !== ws.id);
    const i = (this.data.workspaces || []).findIndex(w => w.id === ws.id);
    list.splice(i < 0 ? list.length : i, 0, ws);
    this.data.workspaces = this.sanitizeWorkspaces(list);
    this.save();
    this.emit();
    return this.getWorkspace(ws.id);
  },

  renameWorkspace(id, name) {
    const w = this.getWorkspace(id);
    name = String(name || "").trim();
    if (w && name && name !== w.name) {
      w.name = name.slice(0, 120);
      this.save();
      this.emit();
    }
  },

  deleteWorkspace(id) {
    const before = (this.data.workspaces || []).length;
    this.data.workspaces = (this.data.workspaces || []).filter(w => w.id !== id);
    if (this.data.workspaces.length !== before) {
      this.save();
      this.emit();
    }
  },

  /**
   * Groups and pins of a workspace (or of a closed group) for open tabs (one
   * undo step): a group of the same name takes the keys, otherwise a new one
   * with the stored color.
   */
  applyLayout(groups, pinnedKeys = []) {
    groups = (groups || []).filter(g => g.members && g.members.length);
    if (!groups.length && !pinnedKeys.length) {
      return;
    }
    this.snapshot("undoWorkspace");
    for (const lg of groups) {
      this._detach(lg.members);
      this._unpinKeys(lg.members);
      // A group of the same name takes the tabs; groups without a name stay apart
      let g = lg.name ? this.data.groups.find(x => x.name === lg.name) : null;
      if (g) {
        g.members.push(...lg.members.filter(k => !g.members.includes(k)));
      }
      else {
        g = { id: this.SB.uid("g"), name: typeof lg.name === "string" ? lg.name : this._newName(), color: lg.color ?? this._newColor(), collapsed: !!lg.collapsed, members: lg.members.slice() };
        this.data.groups.push(g);
      }
      if (lg.pinned && !this.isPinnedGroup(g.id)) {
        this.data.pins.push({ kind: "group", id: g.id });
      }
    }
    for (const key of pinnedKeys) {
      if (!this.groupOfKey(key) && !this.isPinnedKey(key)) {
        this.data.pins.push({ kind: "tab", key });
      }
    }
    this.save();
    this.emit();
  },

  /** W2: window groups with at least two documents, each document in one group only. */
  sanitizeWindows(list) {
    const out = [];
    const seen = new Set();
    for (const w of (Array.isArray(list) ? list : [])) {
      const keys = [];
      for (const k of (w && Array.isArray(w.keys) ? w.keys : [])) {
        if (typeof k === "string" && /^\d+\/\w+$/.test(k) && !seen.has(k) && !keys.includes(k)) {
          keys.push(k);
        }
      }
      if (keys.length < 2) {
        continue;
      }
      keys.forEach(k => seen.add(k));
      out.push({ keys, selected: keys.includes(w.selected) ? w.selected : keys[0] });
    }
    return out;
  },

  /** W2: store the window groups (no undo step, no new drawing of the tab bar). */
  setWindowGroups(list) {
    const next = this.sanitizeWindows(list);
    if (JSON.stringify(next) === JSON.stringify(this.data.windows || [])) {
      return;
    }
    this.data.windows = next;
    this.save();
  },

  // --- Pinned tabs and groups (P1) ---------------------------------------------

  isPinnedKey(key) {
    return !!key && this.data.pins.some(p => p.kind === "tab" && p.key === key);
  },

  isPinnedGroup(id) {
    return !!id && this.data.pins.some(p => p.kind === "group" && p.id === id);
  },

  /** Pin or unpin tabs (keys); a pinned tab leaves its group. New pins go to the end. */
  setPinnedTabs(keys, pinned) {
    keys = keys.filter(Boolean);
    if (!keys.length || keys.every(k => this.isPinnedKey(k) === pinned)) {
      return;
    }
    this.snapshot(pinned ? "undoPin" : "undoUnpin");
    if (pinned) {
      this._detach(keys);
      for (const key of keys) {
        if (!this.isPinnedKey(key)) {
          this.data.pins.push({ kind: "tab", key });
        }
      }
    }
    else {
      this.data.pins = this.data.pins.filter(p => !(p.kind === "tab" && keys.includes(p.key)));
    }
    this.save();
    this.emit();
  },

  setPinnedGroup(id, pinned) {
    if (!this.get(id) || this.isPinnedGroup(id) === pinned) {
      return;
    }
    this.snapshot(pinned ? "undoPin" : "undoUnpin");
    if (pinned) {
      this.data.pins.push({ kind: "group", id });
    }
    else {
      this.data.pins = this.data.pins.filter(p => !(p.kind === "group" && p.id === id));
    }
    this.save();
    this.emit();
  },

  /** Move a pin to a new position in the order of the pins. */
  movePin(pin, index) {
    const same = p => p.kind === pin.kind && (p.kind === "tab" ? p.key === pin.key : p.id === pin.id);
    const from = this.data.pins.findIndex(same);
    if (from < 0) {
      return;
    }
    const target = Math.max(0, Math.min(index, this.data.pins.length));
    const to = target > from ? target - 1 : target;
    if (to === from) {
      return;
    }
    this.snapshot("undoMovePin");
    const [p] = this.data.pins.splice(from, 1);
    this.data.pins.splice(to, 0, p);
    this.save();
    this.emit();
  },

  /** Remove pins of tabs that are not open and of groups that are gone (no undo step). */
  _prunePins(open) {
    this.data.pins = this.data.pins.filter(p => (p.kind === "tab" ? open.has(p.key) : !!this.get(p.id)));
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
    // A free place of the custom palette takes the color of Better Tabs' palette
    return colors[group.color] || this.SB.PALETTES[0].colors[group.color] || this.SB.PALETTES[0].colors[1];
  },

  // --- Undo -----------------------------------------------------------------

  /**
   * Store the state before a change. label: string key of the action (“undoCreate” …). extra: data for special undo steps.
   * Every step has an increasing id (for Zotero's undo history) and its time (to compare with the reader's own undo).
   */
  snapshot(label, extra) {
    this.pushStep(label, JSON.stringify(this.data), extra);
  },

  /**
   * A step that can be undone, with the state of the groups to go back to
   * (taken before the change). Nothing while “Undo” is switched off.
   */
  pushStep(label, state, extra) {
    if (!this.SB.setting("undoEnabled")) {
      return;
    }
    this._stepID = (this._stepID || 0) + 1;
    this.undoStack.push({ id: this._stepID, time: Date.now(), label, state, extra: extra || null });
    const max = this.SB.setting("undoSteps");
    while (this.undoStack.length > max) {
      this.undoStack.shift();
    }
    this.SB.UndoBridge && this.SB.UndoBridge.sync();
  },

  /** Time of the newest step that can be undone, or 0. */
  lastStepTime() {
    const top = this.undoStack[this.undoStack.length - 1];
    return top ? top.time : 0;
  },

  canUndo() {
    return this.undoStack.length > 0 && !!this.SB.setting("undoEnabled");
  },

  /** Forget all steps (also in Zotero's undo history). */
  clearUndo() {
    this.undoStack.length = 0;
    this.SB.UndoBridge && this.SB.UndoBridge.sync();
  },

  undoLabel() {
    const top = this.undoStack[this.undoStack.length - 1];
    return top ? this.SB.S("undoAction", { action: this.SB.S(top.label) }) : null;
  },

  /** Undo the last change; for a closed group, Zotero reopens its tabs first. */
  undo(win) {
    const top = this.undoStack.pop();
    if (!top) {
      return false;
    }
    if (top.extra && top.extra.reopen && win) {
      this.SB.TabsAPI.undoClose(win);
      // A tab closed on its own: it leaves the list “Recently closed”
      top.extra.closedEntry && this.SB.Closed && this.SB.Closed.forget(top.extra.closedEntry);
    }
    // Window groups follow the open windows, workspaces are kept by hand: neither is undone
    const windows = this.data.windows;
    const workspaces = this.data.workspaces;
    this.data = this.sanitize(JSON.parse(top.state));
    this.data.windows = windows || [];
    this.data.workspaces = workspaces || [];
    this.save();
    this.emit();
    // Zotero's undo history learns of the step that is gone once it has moved it to its redo list
    this.SB.UndoBridge && this.SB.UndoBridge.sync({ later: true });
    return true;
  },

  // --- Changes ----------------------------------------------------------------

  /** Remove keys from every group; empty groups are deleted. */
  _detach(keys) {
    for (const g of this.data.groups) {
      g.members = g.members.filter(k => !keys.includes(k));
    }
    this.data.groups = this.data.groups.filter(g => g.members.length);
    this.data.pins = this.data.pins.filter(p => p.kind !== "group" || !!this.get(p.id));
  },

  /** Tabs that join a group are no longer pinned on their own. */
  _unpinKeys(keys) {
    this.data.pins = this.data.pins.filter(p => !(p.kind === "tab" && keys.includes(p.key)));
  },

  /** Whether a group has no name (empty or only spaces). */
  unnamed(g) {
    return !(g && typeof g.name === "string" && g.name.trim());
  },

  /** Name of a group for lists and menus: its name, or “Unnamed group”. */
  displayName(g) {
    return this.unnamed(g) ? this.SB.S("groupUnnamed") : g.name.trim();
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
    // An incomplete custom palette: only its own colors
    const pal = this.SB.palette(this.SB.setting("groupPalette"));
    const order = pal.custom && pal.colors.length ? this.NEW_COLOR_ORDER.filter(i => i < pal.colors.length) : this.NEW_COLOR_ORDER;
    return order.find(c => !used.includes(c)) ?? order[this.data.groups.length % order.length];
  },

  /** New group with these item keys; returns the group. */
  create(keys, { name, color } = {}) {
    keys = keys.filter(Boolean);
    if (!keys.length) {
      return null;
    }
    this.snapshot("undoCreate");
    this._detach(keys);
    this._unpinKeys(keys);
    const group = {
      id: this.SB.uid("g"),
      // A name of its own, also an empty one (a group without a name); none given: “Group n”
      name: typeof name === "string" ? name.trim() : this._newName(),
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
    const wasPinned = this.isPinnedGroup(groupID);
    this._detach(keys);
    this._unpinKeys(keys);
    if (wasPinned && !this.isPinnedGroup(groupID)) {
      this.data.pins.push({ kind: "group", id: groupID });
    }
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

  // --- Saved groups (S1) -------------------------------------------------------

  getSaved(id) {
    return this.data.saved.find(x => x.id === id) || null;
  },

  /** The open group of a saved group, if its tabs are open. */
  openOf(savedID) {
    return this.data.groups.find(g => g.savedID === savedID) || null;
  },

  /** Save a group (or update its saved copy) with its members, name and color. */
  saveGroup(groupID, { undo = true } = {}) {
    const g = this.get(groupID);
    if (!g || !g.members.length) {
      return null;
    }
    undo && this.snapshot("undoSaveGroup");
    let saved = g.savedID && this.getSaved(g.savedID);
    if (!saved) {
      saved = { id: this.SB.uid("s"), name: g.name, color: g.color, keys: [], savedAt: 0 };
      this.data.saved.push(saved);
      g.savedID = saved.id;
    }
    Object.assign(saved, { name: g.name, color: g.color, keys: g.members.slice(), savedAt: Date.now() });
    this.save();
    this.emit();
    return saved;
  },

  renameSaved(id, name) {
    const saved = this.getSaved(id);
    name = String(name || "").trim().slice(0, 200);
    if (!saved || saved.name === name) {
      return;
    }
    this.snapshot("undoRename");
    saved.name = name;
    const open = this.openOf(id);
    if (open) {
      open.name = name;
    }
    this.save();
    this.emit();
  },

  deleteSaved(id) {
    if (!this.getSaved(id)) {
      return;
    }
    this.snapshot("undoDeleteSaved");
    this.data.saved = this.data.saved.filter(x => x.id !== id);
    for (const g of this.data.groups) {
      if (g.savedID === id) {
        g.savedID = null;
      }
    }
    this.save();
    this.emit();
  },

  /** After opening the tabs of a saved group: the group again, linked to the saved copy. */
  restoreSaved(id) {
    const saved = this.getSaved(id);
    if (!saved) {
      return null;
    }
    const g = this.create(saved.keys, { name: saved.name, color: saved.color });
    if (g) {
      g.savedID = id;
      this.save();
    }
    return g;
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

  /** A name may be empty (only spaces count as empty): the group then shows its icon or only its marking. */
  rename(groupID, name, { undo = true } = {}) {
    const g = this.get(groupID);
    name = String(name || "").trim().slice(0, 200);
    if (!g || g.name === name) {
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

  /**
   * Group many tabs at once (action “Group by”): [{ name, keys }]. A group
   * with the same name that exists already takes the keys; one undo step.
   * Returns the number of groups made or filled.
   */
  groupBy(assignments) {
    const list = assignments.map(a => ({ name: a.name, keys: a.keys.filter(Boolean) })).filter(a => a.keys.length);
    if (!list.length) {
      return 0;
    }
    this.snapshot("undoGroupBy");
    for (const { name, keys } of list) {
      this._detach(keys);
      this._unpinKeys(keys);
      const same = this.data.groups.find(g => g.name === name);
      if (same) {
        same.members.push(...keys.filter(k => !same.members.includes(k)));
      }
      else {
        this.data.groups.push({ id: this.SB.uid("g"), name, color: this._newColor(), collapsed: false, members: keys.slice() });
      }
    }
    this.save();
    this.emit();
    return list.length;
  },

  /** Dissolve all groups; the tabs stay open (one undo step). Saved groups stay. */
  ungroupAll() {
    if (!this.data.groups.length) {
      return;
    }
    this.snapshot("undoUngroupAll");
    this.data.groups = [];
    this.data.pins = this.data.pins.filter(p => p.kind !== "group");
    this.save();
    this.emit();
  },

  ungroup(groupID) {
    if (!this.get(groupID)) {
      return;
    }
    this.snapshot("undoUngroup");
    this.data.groups = this.data.groups.filter(g => g.id !== groupID);
    this.data.pins = this.data.pins.filter(p => !(p.kind === "group" && p.id === groupID));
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
    const before = JSON.stringify([this.data.groups, this.data.pins]);
    for (const g of this.data.groups) {
      g.members = g.members.filter(k => open.has(k));
    }
    this.data.groups = this.data.groups.filter(g => g.members.length);
    this._prunePins(open);
    if (JSON.stringify([this.data.groups, this.data.pins]) !== before) {
      this.save();
      this.emit();
    }
  },
};

/**
 * Ctrl/Cmd+Z for the changes of Better Tabs, together with Zotero's own undo.
 *
 * Zotero 11 has an undo history for the whole program (Zotero.UndoHistory,
 * Edit → Undo, Ctrl/Cmd+Z) that other parts join as providers, as the
 * reader does with its annotations. Better Tabs joins it as well: its steps
 * stand between Zotero's in the order they happened, the Edit menu names
 * them (“Undo Close Group”), and Zotero decides when a text field keeps its
 * own undo. Better Tabs then does not handle Ctrl/Cmd+Z itself.
 *
 * Zotero 10 has no such history: there the keydown listener of Better Tabs
 * handles the shortcut (see Shortcuts.undoApplies).
 */
BetterTabs.UndoBridge = {
  ID: "better-tabs",
  active: false,
  revision: 1,

  get SB() {
    return BetterTabs;
  },

  init() {
    const H = typeof Zotero !== "undefined" && Zotero.UndoHistory;
    if (!H || typeof H.registerProvider !== "function" || typeof H.setProviderSteps !== "function"
      || !(typeof H.isEnabled !== "function" || H.isEnabled())) {
      return;
    }
    // The Edit menu names a step with a Fluent message: Better Tabs' file joins Zotero's messages
    try {
      Zotero.ftl.addResourceIds(["better-tabs.ftl"]);
      this.ftlAdded = true;
      if (Zotero.ftl.formatValueSync("better-tabs-undo-action", { action: "x" }) !== "x") {
        throw new Error("better-tabs-undo-action not found");
      }
    }
    catch (e) {
      this.SB.log("undo: Zotero's undo history is not used (" + e.message + ")");
      this.shutdown();
      return;
    }
    H.registerProvider(this.ID, {
      libraryID: Zotero.Libraries.userLibraryID,
      undo: () => this.SB.Groups.undo(Zotero.getMainWindow()),
      // Better Tabs has no redo: Zotero drops the declined step; the other steps are reported again
      redo: () => {
        Zotero.Promise.delay(0).then(() => this.sync({ renew: true }));
        return false;
      },
    });
    this.active = true;
    this.sync();
    this.SB.log("undo: steps join Zotero's undo history");
  },

  /**
   * Report the steps to Zotero's undo history (oldest first). renew: report
   * them as changed, so that Zotero takes back steps it has dropped. later:
   * after the current undo of Zotero has finished.
   */
  sync({ renew = false, later = false } = {}) {
    if (!this.active) {
      return;
    }
    if (later) {
      Zotero.Promise.delay(0).then(() => this.sync());
      return;
    }
    renew && this.revision++;
    try {
      const S = this.SB.S.bind(this.SB);
      Zotero.UndoHistory.setProviderSteps(this.ID, {
        undoSteps: this.SB.Groups.undoStack.map(st => ({
          id: st.id,
          revision: this.revision,
          action: "better-tabs-undo-action",
          actionArgs: { action: S(st.label) },
        })),
        redoSteps: [],
      });
    }
    catch (e) {
      this.SB.logError(e);
    }
  },

  /** Zotero handles this shortcut itself (its undo history with Better Tabs' steps). */
  handlesCombo(combo) {
    return this.active && combo === "accel+Z";
  },

  shutdown() {
    if (this.active) {
      try {
        Zotero.UndoHistory.unregisterProvider(this.ID);
      }
      catch (e) {}
    }
    if (this.ftlAdded) {
      try {
        Zotero.ftl.removeResourceIds(["better-tabs.ftl"]);
      }
      catch (e) {}
    }
    this.active = false;
    this.ftlAdded = false;
  },
};
