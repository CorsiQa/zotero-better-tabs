/* Better Tabs – reading progress in the tab (roadmap T14)
 *
 * Shows in a tab (and in the rows of the vertical list) how far a document
 * is read: a bar from the start, a dot at the position, the visible part of
 * the document as a segment of the bar, or a tint of the whole tab (from
 * the start or the visible part). Sources: an open PDF the scroll position
 * of its view (every few seconds and when a tab is drawn); a tab that is not
 * loaded the last page Zotero stored for the attachment and the number of
 * pages (known from an earlier view, or from Zotero's full-text index); a
 * snapshot its scroll position. EPUB files store a position Zotero gives no
 * page number for: nothing is shown.
 *
 * A value is { p, a, b }: p the progress 0–1 (0 at the top, 1 at the end),
 * a and b the start and end of the visible part (0–1).
 */

/* global Zotero, BetterTabs */

BetterTabs.Progress = {
  INTERVAL: 3000,
  _value: new Map(), // itemID → { p, a, b } (open view)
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
      if (f) {
        this._value.set(t.itemID, f);
      }
    }
  },

  /** Position of a scrolling element: progress and visible part. */
  fromScroll(el, horizontal = false) {
    const H = horizontal ? el.scrollWidth : el.scrollHeight;
    const h = horizontal ? el.clientWidth : el.clientHeight;
    const top = Math.max(0, horizontal ? Math.abs(el.scrollLeft) : el.scrollTop);
    const clamp = x => Math.max(0, Math.min(1, x));
    return { p: clamp(top / (H - h)), a: clamp(top / H), b: clamp((top + h) / H) };
  },

  /** Position of the view of an open document as { p, a, b }, or null. */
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
        const n = viewer.pagesCount;
        const cur = viewer.currentPageNumber || 1;
        // pdf.js scroll modes: 0 vertical, 1 horizontal, 2 wrapped (rows of pages, scrolls vertically), 3 one page at a time
        const mode = viewer.scrollMode;
        if (c && mode === 1 && c.scrollWidth > c.clientWidth) {
          return this.fromScroll(c, true);
        }
        if (c && mode !== 3 && c.scrollHeight > c.clientHeight) {
          return this.fromScroll(c);
        }
        // One page at a time (or everything visible): the page, and the part of it in view
        const within = c && c.scrollHeight > c.clientHeight ? this.fromScroll(c) : { p: 0, a: 0, b: 1 };
        const clamp = x => Math.max(0, Math.min(1, x));
        return {
          p: clamp((cur - 1 + within.p) / n),
          a: clamp((cur - 1 + within.a) / n),
          b: clamp((cur - 1 + within.b) / n),
        };
      }
      // Snapshot: the scrolling document of the view
      const view = reader._internalReader && reader._internalReader._primaryView;
      const doc = view && view._iframeWindow && view._iframeWindow.document;
      const el = doc && doc.scrollingElement;
      if (el && el.scrollHeight > el.clientHeight * 1.2 && !(reader._type === "epub")) {
        return this.fromScroll(el);
      }
    }
    catch (e) {}
    return null;
  },

  /** Progress of a tab as { p, a, b }, or null. */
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
        const p = Math.max(0, Math.min(1, last / 100));
        return { p, a: p, b: p };
      }
      const pages = this._pages.get(t.itemID);
      if (pages) {
        // The stored page is the visible part
        return { p: pages > 1 ? Math.min(1, last / (pages - 1)) : 1, a: Math.min(1, last / pages), b: Math.min(1, (last + 1) / pages) };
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

  /** Look of the display from the settings (the same for all tabs of a bar). */
  look(get = k => this.SB.setting(k)) {
    const look = {
      style: get("progressStyle"),
      fill: get("progressFill"),
      pos: get("progressPosition"),
      track: !!get("progressTrack"),
      color: { custom: get("progressColor"), gray: "var(--fill-quinary, rgba(0, 0, 0, .05))" }[get("progressColorMode")] || "var(--btabs-accent, #027b6f)",
      gray: get("progressColorMode") === "gray",
      thick: get("progressThickness"),
      opacity: get("progressOpacity") / 100,
      min: get("progressMinSize"),
    };
    look.sig = [look.style, look.fill, look.pos, look.track, look.color, look.opacity, look.min, look.thick].join("|");
    return look;
  },

  /** The element of the display for a look (h: the element maker of a tab bar or of the preview). */
  build(h, look) {
    const kind = look.style;
    const line = h("div", "btabs-progress btabs-ps-" + kind + " btabs-pp-" + look.pos
      + (look.track && kind !== "fill" ? " btabs-ptrack" : "")
      + (kind === "fill" ? " btabs-pf-" + look.fill : "")
      + (look.gray ? " btabs-pgray" : ""));
    line.dataset.sig = look.sig;
    line.append(h("i", "btabs-pmark"));
    line.style.setProperty("--btabs-pc", look.color);
    line.style.setProperty("--btabs-po", String(look.opacity));
    line.style.setProperty("--btabs-pm", look.min + "px");
    line.style.setProperty("--btabs-pt", (look.thick || 2) + "px");
    return line;
  },

  /** Put a display into a tab (or a row of the vertical list) and give it a value { p, a, b }. */
  place(h, el, look, v) {
    let line = el.querySelector(":scope > .btabs-progress");
    if (!line || line.dataset.sig !== look.sig) {
      line && line.remove();
      line = this.build(h, look);
      el.append(line);
      el.classList.add("btabs-hasprog");
      el.classList.toggle("btabs-prog-tint", look.style === "fill");
    }
    const r = x => String(Math.round(x * 1000) / 1000);
    line.style.setProperty("--btabs-p", r(v.p));
    line.style.setProperty("--btabs-a", r(v.a));
    line.style.setProperty("--btabs-b", r(Math.max(v.a, v.b)));
    return line;
  },

  /**
   * Draw the display into the tabs of a tab bar and the rows of its vertical
   * list (outside the drawing of the tabs, which keeps unchanged tabs).
   * root: only the elements below it (a vertical list that just opened).
   */
  apply(bar, root = null) {
    if (!bar.bar) {
      return;
    }
    const on = this.on();
    const look = on ? this.look() : null;
    const tabs = new Map(bar.API.tabsForBar(bar.win).map(t => [t.id, t]));
    const h = (tag, cls) => bar.h(tag, cls);
    for (const el of (root || bar.bar).querySelectorAll(".tab[data-id], .btabs-pop-row[data-id]")) {
      const t = tabs.get(el.dataset.id);
      const v = on && t ? this.value(t) : null;
      if (!v) {
        el.querySelector(":scope > .btabs-progress")?.remove();
        el.classList.remove("btabs-hasprog", "btabs-prog-tint");
        continue;
      }
      this.place(h, el, look, v);
    }
  },
};
