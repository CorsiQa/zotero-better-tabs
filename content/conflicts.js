/* Better Tabs – other plugins that change the tab bar
 *
 * Adapted from Better Annotations (content/conflicts.js, commit 775e8db).
 * Changes: other plugins, recognition by ID or name, no import of names.
 *
 * Plugins that group, color or otherwise change Zotero's tabs can collide
 * with Better Tabs. While one of them is active:
 *   - a warning below the tabs of the settings, closed with ×; it comes back
 *     when one of the plugins is turned on or installed again;
 *   - once per plugin a dialog (after installing it, or on the first start
 *     with it) with the recommendation to turn the other plugin off.
 * Disabling or removing the other plugin is left to the user.
 */

/* global Zotero, Services, BetterTabs */

BetterTabs.Conflicts = {
  /**
   * id: add-on ID; names: patterns for the add-on name, for plugins whose ID
   * may change (Ethereal Style 6.x is only available as a build).
   * key: string key of the explanation in content/locale/*.js.
   */
  PLUGINS: [
    { id: "zoterostyle@polygon.org", name: "Ethereal Style", names: [/ethereal\s*style/i, /^zotero\s*style/i], key: "conflictEthereal" },
    { id: "tabgroups@shourovj.github.io", name: "Zotero Tab Groups", names: [/^zotero\s*tab\s*groups/i], key: "conflictTabGroups" },
  ],
  DIALOG_DELAY_MS: 8000,
  active: [], // keys (PLUGINS[].id) of the active plugins
  _listener: null,
  _timer: null,
  _listeners: new Set(),

  get SB() {
    return BetterTabs;
  },

  plugin(id) {
    return this.PLUGINS.find(p => p.id === id) || null;
  },

  /** The entry of the list an add-on belongs to, by ID or name. */
  match(addon) {
    if (!addon) {
      return null;
    }
    return this.plugin(addon.id)
      || this.PLUGINS.find(p => p.names.some(re => re.test(String(addon.name || "")))) || null;
  },

  activePlugins() {
    return this.active.map(id => this.plugin(id)).filter(Boolean);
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

  async init() {
    const SB = this.SB;
    const AM = SB.Updates.addonManager();
    const addons = await AM.getAllAddons();
    this.active = [];
    for (const a of addons) {
      const p = a && a.isActive && a.type === "extension" ? this.match(a) : null;
      if (p && !this.active.includes(p.id)) {
        this.active.push(p.id);
        if (a.id !== p.id) {
          SB.log("conflict: " + p.name + " recognized by name with ID " + a.id);
        }
      }
    }
    // A warning closed for a plugin that is off now comes back when it is on again
    const dismissed = (SB.setting("conflictDismissed") || []).filter(id => this.active.includes(id));
    if (dismissed.length !== (SB.setting("conflictDismissed") || []).length) {
      await SB.Store.setSetting("conflictDismissed", dismissed);
    }
    this._listener = {
      onEnabled: a => this.changed(a, true),
      onInstalled: a => this.changed(a, a.isActive),
      onDisabled: a => this.changed(a, false),
      onUninstalled: a => this.changed(a, false),
    };
    AM.addAddonListener(this._listener);
    this.scheduleDialog();
  },

  shutdown() {
    try {
      if (this._listener) {
        this.SB.Updates.addonManager().removeAddonListener(this._listener);
      }
    }
    catch (e) {}
    this._listener = null;
    this._timer = null;
  },

  /** A plugin of the list was turned on or off, installed or removed. */
  async changed(addon, on) {
    const SB = this.SB;
    const p = this.match(addon);
    if (!p) {
      return;
    }
    this.active = this.active.filter(x => x !== p.id);
    if (on) {
      this.active.push(p.id);
    }
    const dismissed = (SB.setting("conflictDismissed") || []).filter(x => x !== p.id);
    await SB.Store.setSetting("conflictDismissed", dismissed);
    this.emit();
    if (on) {
      this.scheduleDialog();
    }
  },

  /** “X is active …” with one explanation per plugin. */
  warningText(plugins) {
    const S = (k, a) => this.SB.S(k, a);
    const names = this.SB.listText(plugins.map(p => p.name));
    return [S(plugins.length > 1 ? "conflictWarningMany" : "conflictWarningOne", { names }),
      ...plugins.map(p => S(p.key))].join("\n\n");
  },

  warningVisible() {
    const dismissed = this.SB.setting("conflictDismissed") || [];
    return this.active.some(id => !dismissed.includes(id));
  },

  async dismiss() {
    await this.SB.Store.setSetting("conflictDismissed", this.active.slice());
    this.emit();
  },

  scheduleDialog() {
    const warned = this.SB.setting("conflictWarned") || [];
    if (!this.active.some(id => !warned.includes(id)) || this._timer) {
      return;
    }
    this._timer = this.SB.setTimeout(() => {
      this._timer = null;
      this.showDialog().catch(e => this.SB.logError(e));
    }, this.DIALOG_DELAY_MS);
  },

  /** Once per plugin: what can happen and what to do. */
  async showDialog() {
    const SB = this.SB;
    const S = (k, a) => SB.S(k, a);
    const warned = SB.setting("conflictWarned") || [];
    const plugins = this.activePlugins().filter(p => !warned.includes(p.id));
    const win = Zotero.getMainWindow && Zotero.getMainWindow();
    if (!plugins.length || !win) {
      return;
    }
    await SB.Store.setSetting("conflictWarned", warned.concat(plugins.map(p => p.id)));
    const ps = Services.prompt;
    const flags = ps.BUTTON_POS_0 * ps.BUTTON_TITLE_IS_STRING
      + ps.BUTTON_POS_1 * ps.BUTTON_TITLE_IS_STRING
      + ps.BUTTON_POS_1_DEFAULT;
    const text = this.warningText(plugins) + "\n\n" + S("conflictDialogNote");
    const choice = ps.confirmEx(win, S("conflictDialogTitle"), text, flags,
      S("btnManagePlugins"), S("btnCloseDialog"), null, null, {});
    if (choice === 0) {
      this.openPluginManager();
    }
  },

  /**
   * Zotero's plugin manager (Tools → Plugins). Taken from Better Annotations
   * (content/conflicts.js, commit 283adad): ZoteroStandalone is declared with
   * const in Zotero's window, so it is no property of the window; open the
   * plugin list the way Zotero does (standalone.js, openAddonsWindow), else
   * through the menu command.
   */
  openPluginManager() {
    try {
      Services.prefs.clearUserPref("extensions.ui.lastCategory");
      Zotero.openInViewer("chrome://mozapps/content/extensions/aboutaddons.html");
      return;
    }
    catch (e) {
      this.SB.logError(e);
    }
    try {
      const doc = Zotero.getMainWindow().document;
      const item = doc.getElementById("menu_addons") || doc.querySelector("[command='cmd_zotero_addons']");
      item?.doCommand();
    }
    catch (e) {
      this.SB.logError(e);
    }
  },
};
