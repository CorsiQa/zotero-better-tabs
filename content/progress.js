/* Better Tabs – reading progress in the tab (roadmap T11)
 *
 * A thin line at the top of a document tab shows how far down the
 * document is read. An open PDF: the scroll position of its view (every
 * few seconds and when a tab is drawn). A tab that is not loaded: the
 * last page Zotero stored for the attachment and the number of pages
 * (known from an earlier view, or from Zotero's full-text index); a
 * snapshot: its stored scroll position. EPUB files store a position Zotero
 * gives no page number for: no line.
 */

/* global Zotero, BetterTabs */

BetterTabs.Progress = {
  INTERVAL: 3000,
  _value: new Map(), // itemID → fraction 0–1 (open view)
  _pages: new Map(), // itemID → number of pages
  _asked: new Set(),

  get SB() {
    return BetterTabs;
  },

  on() {
    return !!this.SB.setting("readingProgress");
  },

  init() {
    const tick = () => {
      this._timer = null;
      try {
        if (this.on()) {
          for (const bar of this.SB.TabBars.bars.values()) {
            this.measureBar(bar);
            this.apply(bar);
          }
        }
      }
      catch (e) {
        this.SB.logError(e);
      }
      this._timer = this.SB.setTimeout(tick, this.INTERVAL);
    };
    this._timer = this.SB.setTimeout(tick, this.INTERVAL);
  },

  shutdown() {
    try {
      this._timer && Zotero.getMainWindow().clearTimeout(this._timer);
    }
    catch (e) {}
    this._timer = null;
    this._value.clear();
  },

  /** Positions of the loaded documents of a tab bar. */
  measureBar(bar) {
    for (const t of bar.API.tabsForBar(bar.win)) {
      if (t.library || t.contentType !== "reader" || String(t.type).includes("unloaded") || !t.itemID) {
        continue;
      }
      const f = this.measure(t);
      if (f !== null) {
        this._value.set(t.itemID, f);
      }
    }
  },

  /** Scroll position of the view of an open document (0 at the top, 1 at the end), or null. */
  measure(t) {
    try {
      const reader = Zotero.Reader.getByTabID(t.id);
      if (!reader) {
        return null;
      }
      const pdfWin = this.SB.DocumentAPI.pdfWindow(reader);
      const app = pdfWin && (pdfWin.wrappedJSObject || pdfWin).PDFViewerApplication;
      const viewer = app && app.pdfViewer;
      if (viewer && viewer.pagesCount) {
        this._pages.set(t.itemID, viewer.pagesCount);
        const c = viewer.container;
        if (c && c.scrollHeight > c.clientHeight) {
          return Math.max(0, Math.min(1, c.scrollTop / (c.scrollHeight - c.clientHeight)));
        }
        return viewer.pagesCount > 1 ? (viewer.currentPageNumber - 1) / (viewer.pagesCount - 1) : 1;
      }
      // Snapshot: the scrolling document of the view
      const view = reader._internalReader && reader._internalReader._primaryView;
      const doc = view && view._iframeWindow && view._iframeWindow.document;
      const el = doc && doc.scrollingElement;
      if (el && el.scrollHeight > el.clientHeight * 1.2 && !(reader._type === "epub")) {
        return Math.max(0, Math.min(1, el.scrollTop / (el.scrollHeight - el.clientHeight)));
      }
    }
    catch (e) {}
    return null;
  },

  /** Progress of a tab, or null. */
  value(t) {
    if (!t.itemID || t.library || t.contentType !== "reader") {
      return null;
    }
    if (this._value.has(t.itemID)) {
      return this._value.get(t.itemID);
    }
    try {
      const item = Zotero.Items.get(t.itemID);
      if (!item || !item.getAttachmentLastPageIndex) {
        return null;
      }
      const last = item.getAttachmentLastPageIndex();
      if (typeof last !== "number") {
        return null;
      }
      if (item.isSnapshotAttachment && item.isSnapshotAttachment()) {
        return Math.max(0, Math.min(1, last / 100));
      }
      const pages = this._pages.get(t.itemID);
      if (pages) {
        return pages > 1 ? Math.min(1, last / (pages - 1)) : 1;
      }
      this.askPages(t.itemID);
    }
    catch (e) {}
    return null;
  },

  /** Number of pages from Zotero's full-text index (once per item). */
  askPages(itemID) {
    if (this._asked.has(itemID)) {
      return;
    }
    this._asked.add(itemID);
    const FT = Zotero.FullText || Zotero.Fulltext;
    if (!FT || typeof FT.getPages !== "function") {
      return;
    }
    Promise.resolve(FT.getPages(itemID)).then((r) => {
      const total = r && (r.total || r.indexedPages);
      if (total) {
        this._pages.set(itemID, total);
      }
    }).catch(() => {});
  },

  /** Draw the lines into the tabs of a tab bar (outside the drawing of the tabs, which keeps unchanged tabs). */
  apply(bar) {
    if (!bar.strip) {
      return;
    }
    const on = this.on();
    const tabs = new Map(bar.API.tabsForBar(bar.win).map(t => [t.id, t]));
    for (const el of bar.strip.querySelectorAll(".tab[data-id]")) {
      const t = tabs.get(el.dataset.id);
      const v = on && t ? this.value(t) : null;
      let line = el.querySelector(":scope > .btabs-progress");
      if (v === null) {
        line && line.remove();
        el.classList.remove("btabs-hasprog");
        continue;
      }
      if (!line) {
        line = bar.h("div", "btabs-progress");
        el.append(line);
        el.classList.add("btabs-hasprog");
      }
      line.style.setProperty("--btabs-p", String(Math.round(v * 1000) / 1000));
    }
  },
};
