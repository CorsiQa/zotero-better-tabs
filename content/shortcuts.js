/* Better Tabs – keyboard shortcuts (roadmap K1)
 *
 * Every action has an optional shortcut, stored in the setting
 * “shortcuts” as a normalized string such as "accel+shift+E" (accel is
 * Ctrl on Windows and Linux, Cmd on macOS). A capturing keydown listener
 * on each main window runs the action, as Zotero does for its own tab
 * shortcuts. The settings page lists all actions and warns when a
 * shortcut is already used by Zotero or by another action.
 */

/* global Zotero, BetterTabs */

BetterTabs.Shortcuts = {
  /** Actions with their label key and default shortcut ("" = none). */
  ACTIONS: {
    searchTabs: { label: "scSearchTabs", def: "accel+shift+E" },
    toggleGroup: { label: "scToggleGroup", def: "accel+shift+U" },
    newGroup: { label: "scNewGroup", def: "" },
    removeFromGroup: { label: "scRemoveFromGroup", def: "" },
    nextGroup: { label: "scNextGroup", def: "" },
    previousGroup: { label: "scPreviousGroup", def: "" },
    toggleAllGroups: { label: "scToggleAllGroups", def: "accel+shift+J" },
    pinTab: { label: "scPinTab", def: "" },
    undo: { label: "scUndo", def: "" },
  },

  listeners: new Map(), // window → listener

  get SB() {
    return BetterTabs;
  },

  /** Shortcut of an action after the setting (default if not set). */
  get(action) {
    const own = this.SB.setting("shortcuts") || {};
    return action in own ? own[action] : this.ACTIONS[action].def;
  },

  all() {
    const out = {};
    for (const action of Object.keys(this.ACTIONS)) {
      out[action] = this.get(action);
    }
    return out;
  },

  /** "Shift+accel+e" → "accel+shift+E"; "" stays "". */
  normalize(combo) {
    const parts = String(combo || "").split("+").map(p => p.trim()).filter(Boolean);
    if (!parts.length) {
      return "";
    }
    const key = parts.pop();
    const mods = ["accel", "ctrl", "alt", "shift", "meta"].filter(m => parts.map(p => p.toLowerCase()).includes(m));
    const k = key.length === 1 ? key.toUpperCase() : key;
    return [...mods, k].join("+");
  },

  /** Shortcut of a key event, or null for a bare modifier key. */
  fromEvent(e) {
    if (["Control", "Shift", "Alt", "Meta", "OS", "AltGraph", "Dead", "Unidentified"].includes(e.key)) {
      return null;
    }
    const mac = Zotero.isMac;
    const mods = [];
    if (mac ? e.metaKey : e.ctrlKey) {
      mods.push("accel");
    }
    if (mac && e.ctrlKey) {
      mods.push("ctrl");
    }
    if (e.altKey) {
      mods.push("alt");
    }
    if (e.shiftKey) {
      mods.push("shift");
    }
    if (!mac && e.metaKey) {
      mods.push("meta");
    }
    let key = e.key;
    // With Shift, letters and digits are taken from the key position (layout-independent)
    if (/^Key[A-Z]$/.test(e.code)) {
      key = e.code.slice(3);
    }
    else if (/^Digit[0-9]$/.test(e.code)) {
      key = e.code.slice(5);
    }
    else if (key === " ") {
      key = "Space";
    }
    return this.normalize([...mods, key].join("+"));
  },

  /** Readable form for the platform: “Ctrl+Shift+E” or “⌘⇧E”. */
  format(combo) {
    if (!combo) {
      return "";
    }
    const parts = combo.split("+");
    const key = parts.pop();
    const keyName = { Space: this.SB.S("keySpace"), ArrowLeft: "←", ArrowRight: "→", ArrowUp: "↑", ArrowDown: "↓" }[key] || key;
    if (Zotero.isMac) {
      const sym = { ctrl: "⌃", alt: "⌥", shift: "⇧", accel: "⌘", meta: "⌘" };
      return parts.map(p => sym[p]).join("") + keyName;
    }
    const names = { accel: this.SB.S("keyCtrl"), ctrl: this.SB.S("keyCtrl"), alt: "Alt", shift: this.SB.S("keyShift"), meta: "Win" };
    return [...parts.map(p => names[p]), keyName].join("+");
  },

  /** Whether a shortcut is usable: needs Ctrl/Cmd or Alt, or is a function key. */
  valid(combo) {
    if (!combo) {
      return true;
    }
    const parts = combo.split("+");
    const key = parts[parts.length - 1];
    return parts.some(p => p === "accel" || p === "alt" || p === "ctrl") || /^F\d{1,2}$/.test(key);
  },

  /**
   * Shortcuts used in Zotero's main window: <key> elements, the shortcuts
   * of Zotero's preferences (Ctrl/Cmd+Shift+letter) and the tab shortcuts
   * that Zotero handles in code. Returns Map combo → name.
   */
  zoteroShortcuts(win) {
    const out = new Map();
    const mac = Zotero.isMac;
    const add = (combo, name) => {
      const c = this.normalize(combo);
      if (c && !out.has(c)) {
        out.set(c, name);
      }
    };
    // Handled in code by ZoteroPane.captureKeyDown and the reader
    add("accel+W", "Zotero: " + this.SB.S("keyCloseTab"));
    add("accel+shift+T", "Zotero: " + this.SB.S("keyReopenTab"));
    add("ctrl+Tab", "Zotero: " + this.SB.S("keyNextTab"));
    add("ctrl+shift+Tab", "Zotero: " + this.SB.S("keyPrevTab"));
    if (!mac) {
      add("accel+Tab", "Zotero: " + this.SB.S("keyNextTab"));
      add("accel+shift+Tab", "Zotero: " + this.SB.S("keyPrevTab"));
    }
    add((mac ? "ctrl" : "accel") + "+PageUp", "Zotero: " + this.SB.S("keyPrevTab"));
    add((mac ? "ctrl" : "accel") + "+PageDown", "Zotero: " + this.SB.S("keyNextTab"));
    for (let i = 1; i <= 9; i++) {
      add("accel+" + i, "Zotero: " + this.SB.S("keyTabN", { n: i }));
    }
    if (mac) {
      add("accel+shift+[", "Zotero: " + this.SB.S("keyPrevTab"));
      add("accel+shift+]", "Zotero: " + this.SB.S("keyNextTab"));
      add("accel+alt+ArrowLeft", "Zotero: " + this.SB.S("keyPrevTab"));
      add("accel+alt+ArrowRight", "Zotero: " + this.SB.S("keyNextTab"));
    }
    // Shortcuts from Zotero's preferences (Ctrl/Cmd+Shift+letter)
    try {
      for (const letter of "ABCDEFGHIJKLMNOPQRSTUVWXYZ") {
        const cmd = Zotero.Keys && Zotero.Keys.getCommand(letter);
        if (cmd) {
          add("accel+shift+" + letter, "Zotero: " + cmd);
        }
      }
    }
    catch (e) {
      this.SB.logError(e);
    }
    // <key> elements of the main window
    const doc = win && win.document;
    if (doc) {
      for (const k of doc.querySelectorAll("key")) {
        if (k.closest("#btabs-keyset") || k.getAttribute("disabled") === "true") {
          continue;
        }
        const key = k.getAttribute("key");
        const keycode = k.getAttribute("keycode");
        if (!key && !keycode) {
          continue;
        }
        const mods = (k.getAttribute("modifiers") || "").split(/[\s,]+/).filter(Boolean).map(m => (m === "control" ? (mac ? "ctrl" : "accel") : m));
        const name = keycode ? keycode.replace(/^VK_/, "").replace(/^PAGE_UP$/, "PageUp").replace(/^PAGE_DOWN$/, "PageDown") : key;
        const label = k.getAttribute("label") || (k.id || "").replace(/^key_/, "");
        add([...mods, name.length === 1 ? name.toUpperCase() : name].join("+"), "Zotero: " + label);
      }
    }
    return out;
  },

  /** Name of what else uses this shortcut, or null. */
  conflict(win, action, combo) {
    if (!combo) {
      return null;
    }
    for (const [other, c] of Object.entries(this.all())) {
      if (other !== action && c === combo) {
        return "Better Tabs: " + this.SB.S(this.ACTIONS[other].label);
      }
    }
    return this.zoteroShortcuts(win).get(combo) || null;
  },

  async set(action, combo) {
    const own = Object.assign({}, this.SB.setting("shortcuts") || {});
    combo = this.normalize(combo);
    if (combo === this.ACTIONS[action].def) {
      delete own[action];
    }
    else {
      own[action] = combo;
    }
    await this.SB.Store.setSetting("shortcuts", own);
  },

  // --- Windows ------------------------------------------------------------------

  attach(win) {
    if (this.listeners.has(win)) {
      return;
    }
    const fn = e => this.onKeyDown(win, e);
    win.document.addEventListener("keydown", fn, true);
    this.listeners.set(win, fn);
  },

  detach(win) {
    const fn = this.listeners.get(win);
    if (fn) {
      try {
        win.document.removeEventListener("keydown", fn, true);
      }
      catch (e) {}
      this.listeners.delete(win);
    }
  },

  shutdown() {
    for (const win of [...this.listeners.keys()]) {
      this.detach(win);
    }
  },

  onKeyDown(win, e) {
    if (e.defaultPrevented || e.repeat) {
      return;
    }
    const combo = this.fromEvent(e);
    if (!combo) {
      return;
    }
    const all = this.all();
    const action = Object.keys(all).find(a => all[a] && all[a] === combo);
    if (!action) {
      return;
    }
    const bar = this.SB.TabBars.bars.get(win);
    if (!bar) {
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    try {
      bar.runAction(action);
    }
    catch (err) {
      this.SB.logError(err);
    }
  },
};
