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
  /**
   * Actions with their label key and default shortcut ("" = none). A list
   * of candidates: the first one that Zotero does not use (checked once per
   * session in the main window), so that e.g. macOS, where Zotero uses
   * Cmd+Alt+Arrow for its tabs, gets Cmd+Alt+PageDown. Ctrl/Cmd+Alt with
   * arrows and page keys: free in Zotero and in text fields, and no AltGr
   * characters on European keyboards.
   */
  ACTIONS: {
    searchTabs: { label: "scSearchTabs", def: "accel+shift+E" },
    toggleGroup: { label: "scToggleGroup", def: "accel+shift+U" },
    newGroup: { label: "scNewGroup", def: "" },
    removeFromGroup: { label: "scRemoveFromGroup", def: "" },
    nextGroup: { label: "scNextGroup", def: ["accel+alt+ArrowRight", "accel+alt+PageDown"] },
    previousGroup: { label: "scPreviousGroup", def: ["accel+alt+ArrowLeft", "accel+alt+PageUp"] },
    toggleAllGroups: { label: "scToggleAllGroups", def: "accel+shift+J" },
    collapseAllGroups: { label: "actCollapseAll", def: ["accel+alt+ArrowUp", "accel+alt+Home"] },
    expandAllGroups: { label: "actExpandAll", def: ["accel+alt+ArrowDown", "accel+alt+End"] },
    ungroupAll: { label: "actUngroupAll", def: "" },
    pinTab: { label: "scPinTab", def: "" },
    reopenClosed: { label: "scReopenClosed", def: "" },
    saveWorkspace: { label: "scSaveWorkspace", def: "" },
    unloadInactive: { label: "actUnload", def: "" },
    allToMain: { label: "actAllToMain", def: "" },
    closeAllTabs: { label: "actCloseAll", def: "" },
    // Ctrl/Cmd+Z: only outside text fields and only while there is something to undo (Zotero's undo of text stays)
    undo: { label: "scUndo", def: "accel+Z", shared: true },
  },

  _defaults: null,

  listeners: new Map(), // window → listener

  get SB() {
    return BetterTabs;
  },

  /** Default shortcut of an action: the first candidate that Zotero does not use. */
  defaultOf(action) {
    const def = this.ACTIONS[action].def;
    if (!Array.isArray(def)) {
      return def;
    }
    if (!this._defaults) {
      const win = this.SB.TabsAPI.mainWindow();
      if (!win) {
        return def[0];
      }
      const used = this.zoteroShortcuts(win);
      this._defaults = {};
      for (const [a, x] of Object.entries(this.ACTIONS)) {
        if (Array.isArray(x.def)) {
          this._defaults[a] = x.def.find(c => !used.has(this.normalize(c))) || "";
        }
      }
    }
    return this._defaults[action] ?? "";
  },

  /** Shortcut of an action after the setting (default if not set). */
  get(action) {
    const own = this.SB.setting("shortcuts") || {};
    return action in own ? own[action] : this.defaultOf(action);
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
    // Letters follow the keyboard layout (German QWERTZ: the key labelled Z gives Z, not Y); only when the key
    // gives no Latin letter (another script, Option on macOS) its position decides. Digits from their position,
    // so that Shift (which gives a symbol) does not change them.
    if (/^[a-z]$/i.test(key)) {
      key = key.toUpperCase();
    }
    else if (/^Key[A-Z]$/.test(e.code)) {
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
    // An action that shares its shortcut with Zotero (undo: Zotero's undo in text fields) is no conflict
    if (this.ACTIONS[action] && this.ACTIONS[action].shared && combo === this.defaultOf(action)) {
      return null;
    }
    return this.zoteroShortcuts(win).get(combo) || null;
  },

  /**
   * Ctrl/Cmd+Z belongs to Better Tabs (Zotero 10) while there is a step to
   * undo and no text field has the focus, also inside a document (reader,
   * note editor). In a reader with annotation changes of its own, the newer
   * change is undone: the reader's, if an annotation changed after the last
   * step of Better Tabs.
   */
  undoApplies(win, e) {
    if (!this.SB.Groups.canUndo()) {
      return false;
    }
    const focused = this.deepFocus(win);
    const target = e.composedTarget || e.originalTarget || e.target;
    if ([focused, target].some(el => this.isTextField(el))) {
      return false;
    }
    const reader = this.readerOf(focused || target);
    if (reader) {
      try {
        const internal = reader._internalReader;
        if (internal && !internal._externalUndoHistory && internal.canUndo
          && this.lastAnnotationChange > this.SB.Groups.lastStepTime()) {
          return false;
        }
      }
      catch (err) {}
    }
    return true;
  },

  /** The focused element, followed into frames (reader, note editor, documents of tabs). */
  deepFocus(win) {
    try {
      let el = win.document.activeElement;
      for (let i = 0; i < 8 && el && ["iframe", "browser"].includes(el.localName); i++) {
        const doc = el.contentDocument;
        if (!doc || !doc.activeElement) {
          break;
        }
        el = doc.activeElement;
      }
      return el;
    }
    catch (e) {
      return null;
    }
  },

  /** A field that takes text, where Ctrl/Cmd+Z is the undo of the typing. */
  isTextField(el) {
    if (!el || el.nodeType !== 1) {
      return false;
    }
    try {
      const name = el.localName.replace(/^html:/, "");
      if (name === "textarea" || el.isContentEditable || (el.ownerDocument && el.ownerDocument.designMode === "on")) {
        return true;
      }
      if (name === "input") {
        return !["button", "checkbox", "radio", "range", "color", "file", "image", "reset", "submit"].includes((el.type || "text").toLowerCase());
      }
      return !!(el.closest && el.closest("search-textbox, editable-text, [contenteditable='true']"));
    }
    catch (e) {
      return false;
    }
  },

  /** The reader (Zotero.Reader) whose document holds el, or null. */
  readerOf(el) {
    try {
      const readers = Zotero.Reader && Zotero.Reader._readers;
      if (!el || !readers || !readers.length) {
        return null;
      }
      const frames = [];
      for (let w = el.ownerDocument && el.ownerDocument.defaultView; w && !frames.includes(w); w = w.parent) {
        frames.push(w);
      }
      return readers.find(r => r._iframeWindow && frames.includes(r._iframeWindow)) || null;
    }
    catch (e) {
      return null;
    }
  },

  /** Time of the last change to an annotation (the reader's own undo compares with it). */
  lastAnnotationChange: 0,

  watchAnnotations() {
    if (this._annotationObserver || typeof Zotero === "undefined" || !Zotero.Notifier) {
      return;
    }
    try {
      this._annotationObserver = Zotero.Notifier.registerObserver({
        notify: (event, type, ids) => {
          if (!["add", "modify", "trash", "delete"].includes(event)) {
            return;
          }
          // Deleted items are gone already: a deletion counts as an annotation change
          const items = event === "delete" ? null : Zotero.Items.get(ids);
          if (!items || items.some(it => it && it.isAnnotation && it.isAnnotation())) {
            this.lastAnnotationChange = Date.now();
          }
        },
      }, ["item"], "betterTabsUndo");
    }
    catch (e) {
      this.SB.logError(e);
    }
  },

  async set(action, combo) {
    const own = Object.assign({}, this.SB.setting("shortcuts") || {});
    combo = this.normalize(combo);
    if (combo === this.defaultOf(action)) {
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
    // On the window root: keys pressed in the documents of the tabs (reader, note editor) arrive here
    // as well, not only those of the window's own document
    const target = win.windowRoot || win.document;
    target.addEventListener("keydown", fn, true);
    this.listeners.set(win, { fn, target });
    this.watchAnnotations();
    if (!this._unlisten) {
      this._unlisten = this.SB.Store.onChange((what, key) => {
        if (what === "settings" && (key === "shortcuts" || key === null)) {
          for (const w of this.listeners.keys()) {
            this.syncKeys(w);
          }
        }
      });
    }
    this.syncKeys(win);
  },

  // --- Shortcuts in menus, shown as Zotero shows its own ---

  KEYCODES: { ArrowUp: "VK_UP", ArrowDown: "VK_DOWN", ArrowLeft: "VK_LEFT", ArrowRight: "VK_RIGHT", PageUp: "VK_PAGE_UP",
    PageDown: "VK_PAGE_DOWN", Home: "VK_HOME", End: "VK_END", Tab: "VK_TAB", Enter: "VK_RETURN", Delete: "VK_DELETE",
    Backspace: "VK_BACK", Escape: "VK_ESCAPE", Insert: "VK_INSERT" },

  /**
   * One XUL <key> per action with a shortcut (in #btabs-keyset): menu
   * items name it in their “key” attribute, and Zotero's menus draw the
   * shortcut beside the label in their own way (e.g. “Ctrl+Alt+Up”). The
   * keys have no command: the keydown listener runs the actions.
   */
  syncKeys(win) {
    try {
      const doc = win.document;
      let set = doc.getElementById("btabs-keyset");
      if (!set) {
        set = doc.createXULElement("keyset");
        set.id = "btabs-keyset";
        (doc.getElementById("mainKeyset") ? doc.getElementById("mainKeyset").parentNode : doc.documentElement).append(set);
      }
      set.replaceChildren();
      const mac = Zotero.isMac;
      for (const [action, combo] of Object.entries(this.all())) {
        if (!combo) {
          continue;
        }
        const parts = combo.split("+");
        const key = parts.pop();
        const k = doc.createXULElement("key");
        k.id = "btabs-key-" + action;
        const mods = parts.map(p => ({ accel: "accel", ctrl: mac ? "control" : "accel", alt: "alt", shift: "shift", meta: "meta" }[p])).filter(Boolean);
        mods.length && k.setAttribute("modifiers", [...new Set(mods)].join(","));
        if (this.KEYCODES[key] || /^F\d{1,2}$/.test(key)) {
          k.setAttribute("keycode", this.KEYCODES[key] || "VK_" + key);
        }
        else {
          k.setAttribute("key", key === "Space" ? " " : key);
        }
        // Only for the display in menus: no command; the action runs from the keydown listener
        set.append(k);
      }
    }
    catch (e) {
      this.SB.logError(e);
    }
  },

  /** Give a XUL menu item the shortcut of an action (as Zotero's menus show theirs). */
  label(menuitem, action) {
    const combo = action && this.SB.setting("shortcutsEnabled") && this.get(action);
    if (!combo) {
      return;
    }
    const doc = menuitem.ownerDocument;
    if (doc.getElementById("btabs-key-" + action)) {
      menuitem.setAttribute("key", "btabs-key-" + action);
    }
    else {
      menuitem.setAttribute("acceltext", this.format(combo));
    }
  },

  detach(win) {
    const entry = this.listeners.get(win);
    if (entry) {
      try {
        entry.target.removeEventListener("keydown", entry.fn, true);
        win.document.getElementById("btabs-keyset")?.remove();
      }
      catch (e) {}
      this.listeners.delete(win);
    }
  },

  shutdown() {
    for (const win of [...this.listeners.keys()]) {
      this.detach(win);
    }
    this._unlisten && this._unlisten();
    this._unlisten = null;
    if (this._annotationObserver) {
      try {
        Zotero.Notifier.unregisterObserver(this._annotationObserver);
      }
      catch (e) {}
      this._annotationObserver = null;
    }
    this._defaults = null;
  },

  onKeyDown(win, e) {
    if (e.defaultPrevented || e.repeat || !this.SB.setting("shortcutsEnabled")) {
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
    if (action === "undo" && (this.SB.UndoBridge.handlesCombo(combo) || !this.undoApplies(win, e))) {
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
