/* Better Tabs – opening collections and automatic grouping (roadmap A1–A4)
 *
 * BetterTabs.BAIntegration: what Better Annotations (if it runs) knows about a
 * document: its profile and the label of its most used annotation color.
 * Only through Zotero.BetterAnnotations; every access is checked, so a change
 * there switches this off instead of breaking the tab bar.
 *
 * BetterTabs.CollectionOpen (A1): “Open All” and “Open as Group” in the
 * context menu of a collection. Each item opens its best attachment (PDF,
 * EPUB, snapshot); with the setting, items of subcollections too. Above the
 * limit under Advanced a question comes first. “Open as Group” names the
 * group after the collection and puts the cursor into its name.
 *
 * BetterTabs.AutoGroup (A2–A4): a tab that opens later than a few seconds
 * after the start (not the tabs Zotero restores) and is not in a group yet
 * joins the automatic group of its collection, tag, profile or label, or
 * starts one. Groups made by hand are never changed.
 */

/* global Zotero, Services, BetterTabs */

BetterTabs.BAIntegration = {
  get BA() {
    return typeof Zotero !== "undefined" && Zotero.BetterAnnotations ? Zotero.BetterAnnotations : null;
  },

  available() {
    const BA = this.BA;
    return !!(BA && BA.Profiles && BA.Store);
  },

  /** Name of the profile of a document (attachment), or null. */
  profileName(attachmentID) {
    try {
      const BA = this.BA;
      const id = BA.Profiles.forFile(attachmentID);
      return BA.Profiles.name(id) || null;
    }
    catch (e) {
      return null;
    }
  },

  /** Label of the color used most in the annotations of a document, or null. */
  labelName(attachmentID) {
    try {
      const BA = this.BA;
      const att = Zotero.Items.get(attachmentID);
      const counts = new Map();
      for (const a of att.getAnnotations()) {
        const c = BA.normalize ? BA.normalize(a.annotationColor) : a.annotationColor;
        counts.set(c, (counts.get(c) || 0) + 1);
      }
      if (!counts.size) {
        return null;
      }
      const color = [...counts.entries()].sort((x, y) => y[1] - x[1])[0][0];
      const profile = BA.Store.getProfile(BA.Profiles.forFile(attachmentID));
      return (BA.listName ? BA.listName(color, profile) : null) || null;
    }
    catch (e) {
      return null;
    }
  },
};

BetterTabs.CollectionOpen = {
  menuID: null,
  FILE_TYPES: ["isPDFAttachment", "isEPUBAttachment", "isSnapshotAttachment"],

  get SB() {
    return BetterTabs;
  },

  init() {
    const SB = this.SB;
    const S = k => SB.S(k);
    const entry = (labelKey, icon, asGroup) => ({
      menuType: "menuitem",
      icon,
      onShowing: (ev, ctx) => {
        const coll = this.collectionOf(ctx);
        // Card “Menus” (General): each entry can be removed
        const show = !!coll && SB.setting(asGroup ? "menuCollectionOpenGroup" : "menuCollectionOpenAll") !== false && (!asGroup || SB.setting("groupsEnabled"));
        ctx.setVisible(show);
        if (show) {
          ctx.menuElem.setAttribute("label", S(labelKey));
        }
      },
      onCommand: (ev, ctx) => {
        const coll = this.collectionOf(ctx);
        coll && this.open(SB.TabsAPI.mainWindow(), coll, asGroup).catch(e => SB.logError(e));
      },
    });
    this.menuID = SB.TabsAPI.registerMenu({
      menuID: "better-tabs-collection",
      pluginID: SB.id,
      target: "main/library/collection",
      // No separator of our own: Zotero refuses top-level separators here and adds one before the plugins' entries
      menus: [
        entry("menuOpenAll", "chrome://zotero/skin/16/universal/new-tab.svg", false),
        entry("menuOpenAsGroup", "chrome://zotero/skin/16/universal/folder.svg", true),
      ],
    });
  },

  shutdown() {
    if (this.menuID) {
      this.SB.TabsAPI.unregisterMenu(this.menuID);
      this.menuID = null;
    }
  },

  /** The one selected collection of a menu context, or null. */
  collectionOf(ctx) {
    try {
      const rows = ctx.collectionTreeRows || [];
      const row = rows.length === 1 ? rows[0] : null;
      return row && typeof row.isCollection === "function" && row.isCollection() ? row.ref : null;
    }
    catch (e) {
      return null;
    }
  },

  /** Attachments to open for a collection: the best file of each item, standalone files as they are. */
  async attachments(collection) {
    const SB = this.SB;
    const collections = [collection];
    if (SB.setting("collectionSubcollections")) {
      for (let i = 0; i < collections.length && collections.length < 500; i++) {
        collections.push(...collections[i].getChildCollections(false));
      }
    }
    const ids = [];
    const seen = new Set();
    for (const c of collections) {
      for (const item of c.getChildItems(false)) {
        let att = null;
        if (item.isRegularItem()) {
          att = await item.getBestAttachment();
        }
        else if (item.isAttachment()) {
          att = item;
        }
        if (att && !seen.has(att.id) && this.FILE_TYPES.some(f => typeof att[f] === "function" && att[f]())) {
          seen.add(att.id);
          ids.push(att.id);
        }
      }
    }
    return ids;
  },

  async open(win, collection, asGroup) {
    const SB = this.SB;
    const ids = await this.attachments(collection);
    if (!ids.length) {
      SB.notify(SB.S("collectionEmpty"));
      return;
    }
    const limit = SB.setting("collectionOpenLimit");
    if (ids.length > limit && !Services.prompt.confirm(win, SB.S("pluginName"), SB.S("collectionConfirm", { n: ids.length, name: collection.name }))) {
      return;
    }
    // Automatic grouping stays out of the way while the tabs open
    SB.AutoGroup.pause(true);
    try {
      await SB.TabsAPI.openItems(win, ids);
    }
    finally {
      SB.AutoGroup.pause(false);
    }
    if (!asGroup) {
      return;
    }
    const keys = ids.map(id => SB.Groups.keyOf(id)).filter(Boolean);
    const bar = SB.TabBars.bars.get(win);
    const make = () => SB.Groups.create(keys, { name: collection.name });
    const group = bar ? bar.batch(make) : make();
    if (group && bar) {
      // The name is selected in the group tab, ready to be changed
      bar.win.setTimeout(() => SB.GroupPanel.open(bar, group.id, { selectName: true }), Math.round(SB.setting("animationDuration") * .75) + 80);
    }
  },
};

BetterTabs.AutoGroup = {
  QUIET_START: 6000, // tabs that open in the first seconds are the ones Zotero restores
  _unlisten: null,
  _paused: 0,
  _since: 0,

  get SB() {
    return BetterTabs;
  },

  init() {
    this._since = Date.now();
    this._unlisten = this.SB.TabsAPI.onTabEvent((event, ids) => {
      if (event === "add" && this.SB.setting("autoGroup") !== "off" && !this._paused && Date.now() - this._since > this.QUIET_START) {
        // The tab gets its item a moment later
        this.SB.setTimeout(() => this.place(ids).catch(e => this.SB.logError(e)), 300);
      }
    });
  },

  shutdown() {
    this._unlisten && this._unlisten();
    this._unlisten = null;
  },

  pause(on) {
    this._paused += on ? 1 : -1;
  },

  /** Put newly opened tabs into the matching automatic group. */
  async place(tabIDs) {
    const SB = this.SB;
    const G = SB.Groups;
    const win = SB.TabsAPI.mainWindow();
    if (!win || !SB.setting("groupsEnabled")) {
      return;
    }
    const tabs = SB.TabsAPI.tabsForBar(win).filter(t => tabIDs.includes(t.id) && t.itemID && !t.library);
    for (const t of tabs) {
      const key = G.keyOf(t.itemID);
      if (!key || G.groupOfKey(key) || G.isPinnedKey(key)) {
        continue;
      }
      const target = this.targetOf(win, t.itemID);
      if (!target) {
        continue;
      }
      const auto = SB.setting("autoGroup") + ":" + target.id;
      const open = G.data.groups.find(g => g.auto === auto);
      if (open) {
        G.add(open.id, [key]);
      }
      else {
        const g = G.create([key], { name: target.name });
        if (g) {
          g.auto = auto;
          G.save();
        }
      }
      SB.log("auto group: " + key + " → " + auto);
    }
  },

  /** { id, name } of the group a document belongs to, by the setting “Group by” (or the mode given). */
  targetOf(win, attachmentID, mode = this.SB.setting("autoGroup")) {
    const SB = this.SB;
    const att = Zotero.Items.get(attachmentID);
    const top = att && (att.parentItem || att);
    if (!top) {
      return null;
    }
    if (mode === "collection" || mode === "subcollection") {
      const own = new Set(top.getCollections());
      // First the collection the document was opened from, then those of its item
      let coll = null;
      const selected = SB.TabsAPI.selectedCollection(win);
      if (selected && (own.has(selected.id) || this.descendants(selected).some(c => own.has(c.id)))) {
        coll = own.has(selected.id) ? selected : this.descendants(selected).find(c => own.has(c.id));
        if (mode === "collection" && !own.has(selected.id)) {
          coll = selected;
        }
      }
      if (!coll && own.size) {
        coll = Zotero.Collections.get([...own][0]);
      }
      if (!coll) {
        return null;
      }
      if (mode === "collection") {
        let guard = 0;
        while (coll.parentID && guard++ < 50) {
          coll = Zotero.Collections.get(coll.parentID);
        }
      }
      return { id: "c" + coll.id, name: coll.name };
    }
    if (mode === "tags") {
      const tags = new Set(top.getTags().map(x => x.tag.toLowerCase()));
      const tag = (SB.setting("autoGroupTags") || []).find(x => tags.has(x.toLowerCase()));
      return tag ? { id: "t" + tag.toLowerCase(), name: tag } : null;
    }
    const BA = SB.BAIntegration;
    if (!BA.available()) {
      return null;
    }
    const name = mode === "baProfile" ? BA.profileName(attachmentID) : BA.labelName(attachmentID);
    return name ? { id: (mode === "baProfile" ? "p" : "l") + name, name } : null;
  },

  descendants(collection) {
    const out = [];
    const queue = [collection];
    while (queue.length && out.length < 500) {
      const c = queue.shift();
      for (const child of c.getChildCollections(false)) {
        out.push(child);
        queue.push(child);
      }
    }
    return out;
  },
};
