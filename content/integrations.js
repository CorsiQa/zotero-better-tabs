/* Better Tabs – data from other plugins for sorting and filtering (roadmap O5)
 *
 * All access to other plugins goes through this file:
 *
 * - Ethereal Style (zoterostyle@polygon.org) records how long a document is
 *   read, per page and per parent item, as { page, data: { pageIndex:
 *   seconds } } under the key “readingTime”. It keeps the records in notes
 *   of a hidden item (default) or in a JSON file. The plugin sets
 *   Zotero.ZoteroStyle at startup; the store of the notes is
 *   Zotero._AddonItemGlobal with get(item, "readingTime").
 * - Publication Rankings (publication-rankings@zotero.org) shows the
 *   rankings of the enabled databases in a column of the item tree. The
 *   column's data is read through Zotero.ItemTreeManager (public API):
 *   "<sort>|SJR: Q1 0.85 VHB: A&&<itemID>".
 *
 * The number of annotations comes from Zotero itself.
 */

/* global Zotero, BetterTabs */

BetterTabs.Integrations = {
  get SB() {
    return BetterTabs;
  },

  /** The regular item of a tab's attachment (rankings and reading time belong to it). */
  parentOf(itemID) {
    try {
      const item = Zotero.Items.get(itemID);
      return item ? (item.parentItem || item) : null;
    }
    catch (e) {
      return null;
    }
  },

  /** Number of annotations of the document of a tab. */
  annotations(itemID) {
    try {
      const item = Zotero.Items.get(itemID);
      return item && item.isFileAttachment() && typeof item.getAnnotations === "function" ? item.getAnnotations().length : 0;
    }
    catch (e) {
      return 0;
    }
  },

  annotationBucket(n) {
    return n === 0 ? "none" : n < 10 ? "some" : "many";
  },
};

BetterTabs.Integrations.Ethereal = {
  ID: "zoterostyle@polygon.org",
  _map: null,
  _mapTime: 0,

  get SB() {
    return BetterTabs;
  },

  /** "ok", "off" (installed, but reading time is not recorded) or "missing". */
  state() {
    if (!Zotero.ZoteroStyle) {
      return "missing";
    }
    let where;
    try {
      where = Zotero.Prefs.get("zoterostyle.storage.in");
    }
    catch (e) {
      where = undefined;
    }
    return where === undefined || where === "note" || where === "file" ? "ok" : "off";
  },

  available() {
    return this.state() === "ok";
  },

  /** Seconds of reading of an item (the parent of the attachment), 0 without a record. */
  seconds(itemID) {
    const item = BetterTabs.Integrations.parentOf(itemID);
    if (!item || !this.available()) {
      return 0;
    }
    const rec = this.record(item);
    if (!rec || !rec.data || typeof rec.data !== "object") {
      return 0;
    }
    let sum = 0;
    for (const v of Object.values(rec.data)) {
      const n = Number(v);
      if (Number.isFinite(n) && n > 0) {
        sum += n;
      }
    }
    return sum;
  },

  record(item) {
    const store = Zotero._AddonItemGlobal;
    if (store && typeof store.get === "function" && store.item) {
      try {
        return store.get(item, "readingTime") || null;
      }
      catch (e) {
        // fall back to reading the notes ourselves
      }
    }
    const map = this.notes();
    return map ? (map.get(item.key) || {}).readingTime || null : null;
  },

  /** Records in the notes of the hidden item (“Addon Item”), read at most every 30 s. */
  notes() {
    const now = Date.now();
    if (this._map && now - this._mapTime < 30000) {
      return this._map;
    }
    this._map = new Map();
    this._mapTime = now;
    try {
      const key = Zotero.Prefs.get("Zotero.AddonItem.key");
      const holder = key && Zotero.Items.getByLibraryAndKey(Zotero.Libraries.userLibraryID, key);
      if (!holder) {
        return this._map;
      }
      for (const id of holder.getNotes()) {
        const note = Zotero.Items.get(id);
        const text = note && note.getNote ? note.getNote().replace(/<.+?>/g, "") : "";
        const m = text.match(/^\s*([A-Z0-9]{8})\s*\n?/);
        if (!m) {
          continue;
        }
        try {
          this._map.set(m[1], JSON.parse(text.replace(/[^\n{]+/, "")));
        }
        catch (e) {}
      }
    }
    catch (e) {
      this.SB.logError(e);
    }
    return this._map;
  },

  bucket(seconds) {
    return seconds <= 0 ? "none" : seconds < 600 ? "short" : seconds < 3600 ? "medium" : "long";
  },
};

BetterTabs.Integrations.Rankings = {
  PLUGIN: "publication-rankings@zotero.org",
  /** Classes from best to worst, as the plugin orders them (SJR, CORE, ABS, VHB, ABDC). */
  ORDER: ["A*", "A+", "Q1", "4*", "A", "Au A", "Q2", "4", "B", "Au B", "Q3", "3", "C", "Au C", "Q4", "2", "D", "1",
    "Nat A", "Nat B", "Nat C", "Nat"],
  NAMES: { SJR: "SJR", CORE: "CORE", ABS: "ABS", FT50: "FT50", "FT-50": "FT50", VHB: "VHB", ABDC: "ABDC", MANUAL: "Manual" },

  column() {
    try {
      const cols = Zotero.ItemTreeManager && Zotero.ItemTreeManager.getCustomColumns(undefined, { pluginID: this.PLUGIN });
      return cols && cols.length ? cols[0] : null;
    }
    catch (e) {
      return null;
    }
  },

  available() {
    return !!this.column();
  },

  /** Rankings of an item: [{ db, rank, cls, score }], in the order of the column. */
  of(itemID) {
    const col = this.column();
    const item = BetterTabs.Integrations.parentOf(itemID);
    if (!col || !item || !item.isRegularItem()) {
      return [];
    }
    let raw;
    try {
      raw = String(Zotero.ItemTreeManager.getCustomCellData(item, col.dataKey) || "");
    }
    catch (e) {
      return [];
    }
    return this.parse(raw);
  },

  /** "9949|SJR: Q1 0.85 VHB: A&&12" → entries; badges without a rank (PREPRINT, MEGA) are left out. */
  parse(raw) {
    let text = raw;
    const bar = text.indexOf("|");
    if (bar >= 0 && /^\d+$/.test(text.slice(0, bar))) {
      text = text.slice(bar + 1);
    }
    text = text.split("&&")[0].trim();
    const out = [];
    const re = /([A-Za-z0-9-]+): ?(.*?)(?=\s+[A-Za-z0-9-]+: |$)/g;
    let m;
    while ((m = re.exec(text))) {
      const db = this.NAMES[m[1].toUpperCase()];
      // FT50 has no rank of its own (the plugin writes a space): being listed is the rank
      const rank = m[2].trim().replace(/^"(.*)"$/, "$1") || (db === "FT50" ? "FT50" : "");
      if (!db || !rank) {
        continue;
      }
      out.push(Object.assign({ db, rank }, this.classOf(rank)));
    }
    return out;
  },

  /** Class of a rank (Q1, A*, 4, …) and a score: higher is better, the SJR value breaks ties. */
  classOf(rank) {
    const i = this.ORDER.findIndex(p => rank === p || rank.startsWith(p + " ") || rank.startsWith(p + "["));
    const num = parseFloat((rank.match(/\s(\d+(?:\.\d+)?)/) || [])[1]);
    const tie = Number.isFinite(num) ? Math.min(num, 99) / 100 : 0;
    if (i < 0) {
      return { cls: rank.split(/\s+/)[0], score: 1 + tie };
    }
    return { cls: this.ORDER[i], score: (this.ORDER.length - i) * 10 + tie };
  },

  /** Order of the classes for menus. */
  classIndex(cls) {
    const i = this.ORDER.indexOf(cls);
    return i < 0 ? this.ORDER.length : i;
  },
};
