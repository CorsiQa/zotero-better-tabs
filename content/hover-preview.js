/* Better Tabs – preview of a document on hover (roadmap H1, H2)
 *
 * BetterTabs.Previews makes and keeps the pictures: the first real page of a
 * PDF, with the position of the title and the text width on it. Publisher
 * cover pages are skipped: the page whose text contains the title of the item
 * wins; without a match, the first page that does not look like a cover page
 * (download notices, terms of use). “Whole page” shows the page; “own size”
 * shows a part from the title down, as wide as the text. A part chosen with
 * “Set Preview…” (H2) is a picture of its own and replaces both. Pictures
 * are rendered by Zotero's document worker (content/document-api.js), kept in
 * memory and on disk (better-tabs/previews/), and made again when the file
 * changes. Only PDF files have a preview.
 *
 * BetterTabs.HoverPreview shows the picture: inside Better Tabs' tooltip
 * (below a tab, beside a row of the vertical list) or on its own.
 */

/* global Zotero, BetterTabs */

BetterTabs.Previews = {
  VERSION: 2,
  WIDTH: 1000, // pixels of a stored page; shown smaller
  _mem: new Map(), // "lib/key" → { url, ratio, title, custom: { url, ratio } | null, mtime }
  _index: null,
  _pending: new Map(),
  _queue: [],

  get SB() {
    return BetterTabs;
  },

  get API() {
    return BetterTabs.DocumentAPI;
  },

  get dir() {
    return this.SB.Store.join(this.SB.Store.dir, "previews");
  },

  shutdown() {
    for (const v of this._mem.values()) {
      this.revoke(v);
    }
    this._mem.clear();
    this._queue = [];
    this.API.shutdown();
  },

  revoke(v) {
    try {
      const URL = Zotero.getMainWindow().URL;
      v && v.url && URL.revokeObjectURL(v.url);
      v && v.custom && v.custom.url && URL.revokeObjectURL(v.custom.url);
    }
    catch (e) {}
  },

  // --- Index on disk -------------------------------------------------------

  async index() {
    if (this._index) {
      return this._index;
    }
    const { data } = await this.SB.Store.readJSON(this.SB.Store.join(this.dir, "index.json"));
    this._index = data && data.version === this.VERSION && data.items && typeof data.items === "object" ? data : { version: this.VERSION, items: {} };
    return this._index;
  },

  async saveIndex() {
    await Zotero.File.createDirectoryIfMissingAsync(this.dir);
    await Zotero.File.putContentsAsync(this.SB.Store.join(this.dir, "index.json"), JSON.stringify(this._index));
  },

  fileOf(libKey, custom) {
    return this.SB.Store.join(this.dir, libKey.replace("/", "_") + (custom ? ".custom" : "") + ".png");
  },

  // --- Getting a picture ---------------------------------------------------

  /** Picture of an item, made if needed; null without a preview. */
  /** The picture in memory, if there is one (without checking whether the file changed). */
  peek(itemID) {
    try {
      const item = this.API.pdfItem(itemID);
      return (item && this._mem.get(item.libraryID + "/" + item.key)) || null;
    }
    catch (e) {
      return null;
    }
  },

  get(itemID) {
    const item = this.API.pdfItem(itemID);
    const libKey = item && item.libraryID + "/" + item.key;
    if (!libKey) {
      return Promise.resolve(null);
    }
    if (this._pending.has(libKey)) {
      return this._pending.get(libKey);
    }
    const job = this._get(item, libKey).catch((e) => {
      this.SB.log("preview failed for " + libKey + ": " + e.message);
      return null;
    }).finally(() => this._pending.delete(libKey));
    this._pending.set(libKey, job);
    return job;
  },

  async _get(item, libKey) {
    const file = await this.API.fileInfo(item);
    if (!file) {
      return null;
    }
    const mem = this._mem.get(libKey);
    if (mem && mem.mtime === file.mtime) {
      return mem;
    }
    const idx = await this.index();
    let entry = idx.items[libKey];
    if (entry && entry.mtime === file.mtime) {
      try {
        const page = await this.API.IO.read(this.fileOf(libKey));
        const custom = entry.custom ? await this.API.IO.read(this.fileOf(libKey, true)) : null;
        return this.remember(libKey, entry, page, custom);
      }
      catch (e) {
        // picture missing: make it again
      }
    }
    entry = await this.renderPage(item, file, libKey);
    if (!entry) {
      return null;
    }
    const page = await this.API.IO.read(this.fileOf(libKey));
    return this.remember(libKey, entry, page, null);
  },

  /** Find the page with the title, render it whole and store it with the position of the title. */
  async renderPage(item, file, libKey) {
    const area = await this.findArea(item, file.path);
    if (!area) {
      return null;
    }
    const { width, height } = area.page;
    const png = await this.API.renderArea(file.path, area.pageIndex, [0, 0, width, height], Math.max(.5, Math.min(4, this.WIDTH / Math.max(1, width))));
    if (!png) {
      return null;
    }
    const bytes = await this.shrink(new Uint8Array(png));
    const entry = {
      mtime: file.mtime,
      pageIndex: area.pageIndex,
      ratio: height / Math.max(1, width),
      // Fractions of the page: text from left to right, title from top
      title: { left: area.left / width, right: area.right / width, top: area.top / height },
      custom: null,
    };
    const idx = await this.index();
    idx.items[libKey] = entry;
    await Zotero.File.createDirectoryIfMissingAsync(this.dir);
    await this.API.IO.write(this.fileOf(libKey), bytes);
    await this.saveIndex();
    return entry;
  },

  /** Pictures wider than WIDTH are scaled down (the fallback renders at scale 4). */
  async shrink(bytes) {
    const win = Zotero.getMainWindow();
    try {
      const blob = new win.Blob([bytes], { type: "image/png" });
      const bitmap = await win.createImageBitmap(blob);
      if (bitmap.width <= this.WIDTH * 1.1) {
        return bytes;
      }
      const w = this.WIDTH;
      const h = Math.round(bitmap.height * w / bitmap.width);
      const canvas = win.document.createElementNS("http://www.w3.org/1999/xhtml", "canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(bitmap, 0, 0, w, h);
      const out = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
      return new Uint8Array(await out.arrayBuffer());
    }
    catch (e) {
      return bytes;
    }
  },

  remember(libKey, entry, pageBytes, customBytes) {
    const win = Zotero.getMainWindow();
    this.revoke(this._mem.get(libKey));
    const url = b => win.URL.createObjectURL(new win.Blob([b], { type: "image/png" }));
    const value = {
      url: url(pageBytes),
      ratio: entry.ratio,
      title: entry.title,
      mtime: entry.mtime,
      pageIndex: entry.pageIndex || 0,
      libKey,
      custom: customBytes && entry.custom
        ? { url: url(customBytes), ratio: entry.custom.ratio, pageIndex: entry.custom.pageIndex || 0, frac: entry.custom.frac || null }
        : null,
    };
    this._mem.set(libKey, value);
    return value;
  },

  // --- Further pages for the scrollable preview (H3) -----------------------

  _pages: new Map(), // "lib/key|index|width" → object URL, or null for a page that does not exist
  _pageOrder: [],
  PAGE_CACHE: 60,

  /**
   * One page of the PDF of an item as a picture about px pixels wide, or
   * null if there is no such page. The worker clips the rectangle to the
   * page, so a large one renders the whole page in its own size.
   */
  async pageImage(itemID, pageIndex, px) {
    const item = this.API.pdfItem(itemID);
    if (!item) {
      return null;
    }
    const key = item.libraryID + "/" + item.key + "|" + pageIndex + "|" + px;
    if (this._pages.has(key)) {
      return this._pages.get(key);
    }
    let url = null;
    try {
      const file = await this.API.fileInfo(item);
      if (file) {
        // About 600 points is the width of an A4 or Letter page; a page of another width is rendered again in the right scale
        let scale = Math.max(.3, Math.min(4, px / 600));
        let png = await this.API.renderArea(file.path, pageIndex, [0, 0, 100000, 100000], scale);
        const got = png && this.pngWidth(png);
        if (got && Math.abs(got - px) / px > 0.15) {
          scale = Math.max(.3, Math.min(6, scale * px / got));
          png = (await this.API.renderArea(file.path, pageIndex, [0, 0, 100000, 100000], scale)) || png;
        }
        if (png) {
          const win = Zotero.getMainWindow();
          url = win.URL.createObjectURL(new win.Blob([png], { type: "image/png" }));
        }
      }
    }
    catch (e) {
      // A page after the last one, or a document the worker cannot read
      url = null;
    }
    this._pages.set(key, url);
    this._pageOrder.push(key);
    while (this._pageOrder.length > this.PAGE_CACHE) {
      const old = this._pageOrder.shift();
      const u = this._pages.get(old);
      this._pages.delete(old);
      if (u) {
        try {
          Zotero.getMainWindow().URL.revokeObjectURL(u);
        }
        catch (e) {}
      }
    }
    return url;
  },

  /** Width of a PNG from its header (IHDR), or 0. */
  pngWidth(buf) {
    try {
      const b = ArrayBuffer.isView(buf) ? new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength) : new Uint8Array(buf);
      return b.length > 20 ? ((b[16] << 24) | (b[17] << 16) | (b[18] << 8) | b[19]) >>> 0 : 0;
    }
    catch (e) {
      return 0;
    }
  },

  /** Number of pages from Zotero's full-text index, or 0 if it does not know it. */
  async pageCount(itemID) {
    const item = this.API.pdfItem(itemID);
    const FT = Zotero.FullText || Zotero.Fulltext;
    if (!item || !FT || typeof FT.getPages !== "function") {
      return 0;
    }
    try {
      const r = await FT.getPages(item.id);
      return (r && (r.total || r.indexedPages)) || 0;
    }
    catch (e) {
      return 0;
    }
  },

  /** Make the previews of open tabs ahead of time, one after another. */
  prefetch(itemIDs) {
    const known = new Set(this._queue);
    for (const id of itemIDs) {
      if (!known.has(id)) {
        this._queue.push(id);
      }
    }
    if (this._running) {
      return;
    }
    this._running = true;
    const next = async () => {
      const id = this._queue.shift();
      if (!id || !this.SB.setting("hoverPreview")) {
        this._running = false;
        return;
      }
      await this.get(id);
      this.SB.setTimeout(next, 150);
    };
    this.SB.setTimeout(next, 0);
  },

  // --- Finding the title (H1) -----------------------------------------------

  /** Text for comparing: lower case letters and digits only. */
  norm(text) {
    return String(text || "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9\u00c0-\u024f\u0370-\u03ff\u0400-\u04ff]+/g, "");
  },

  /** Notices that publishers and archives put on cover pages. */
  COVER: /downloaded from|this content downloaded|terms (and conditions )?of use|all use subject to|for personal use only|to cite this article|citation for (this|the) article|published by|copyright|reprints and permissions|jstor|link to this article|full terms & conditions|accepted manuscript|cover page/i,

  /**
   * Page with the title: { pageIndex, page: { width, height }, top, left, right }
   * in PDF points (top from the top of the page).
   */
  async findArea(item, path) {
    const pages = await this.API.pageText(path);
    if (!pages.length) {
      return null;
    }
    const data = this.SB.Titles.fromItem(item) || {};
    const title = this.norm(data.title);
    const probes = title.length >= 8 ? [title.slice(0, 40), title.slice(0, 20)] : [];
    let found = null;
    for (const probe of probes) {
      for (let i = 0; i < pages.length && !found; i++) {
        const line = this.lineWithText(pages[i], probe);
        if (line) {
          found = { pageIndex: i, top: line.top };
        }
      }
      if (found) {
        break;
      }
    }
    if (!found) {
      const i = Math.max(0, pages.findIndex(p => p.lines.length > 3 && !this.COVER.test(p.lines.map(l => l.text).join(" "))));
      const first = pages[i].lines[0];
      found = { pageIndex: i, top: first ? first.top : 0 };
    }
    const page = pages[found.pageIndex];
    const lines = page.lines.filter(l => l.right > l.left);
    const left = Math.max(0, (lines.length ? Math.min(...lines.map(l => l.left)) : page.width * .08) - 10);
    const right = Math.min(page.width, (lines.length ? Math.max(...lines.map(l => l.right)) : page.width * .92) + 10);
    return { pageIndex: found.pageIndex, page: { width: page.width, height: page.height }, top: Math.max(0, found.top - 16), left, right };
  },

  /** The first line where a normalized text starts (it may run over several lines). */
  lineWithText(page, probe) {
    let all = "";
    const starts = [];
    for (const line of page.lines) {
      starts.push(all.length);
      all += this.norm(line.text);
    }
    const at = all.indexOf(probe);
    if (at < 0) {
      return null;
    }
    let k = 0;
    while (k + 1 < starts.length && starts[k + 1] <= at) {
      k++;
    }
    return page.lines[k];
  },

  // --- A part chosen by hand (H2) ------------------------------------------

  async setCustom(itemID, area) {
    const item = this.API.pdfItem(itemID);
    const file = item && await this.API.fileInfo(item);
    if (!file) {
      return null;
    }
    const libKey = item.libraryID + "/" + item.key;
    const pic = await this.get(itemID);
    if (!pic) {
      return null;
    }
    const w = area.rect[2] - area.rect[0];
    const png = await this.API.renderArea(file.path, area.pageIndex, area.rect, Math.max(.5, Math.min(4, this.WIDTH / Math.max(1, w))));
    if (!png) {
      return null;
    }
    const bytes = await this.shrink(new Uint8Array(png));
    const idx = await this.index();
    const entry = idx.items[libKey];
    entry.custom = { pageIndex: area.pageIndex, rect: area.rect, frac: area.frac || null, ratio: (area.rect[3] - area.rect[1]) / Math.max(1, w) };
    await this.API.IO.write(this.fileOf(libKey, true), bytes);
    await this.saveIndex();
    return this.remember(libKey, entry, await this.API.IO.read(this.fileOf(libKey)), bytes);
  },

  async resetCustom(itemID) {
    const item = this.API.pdfItem(itemID);
    if (!item) {
      return;
    }
    const libKey = item.libraryID + "/" + item.key;
    const idx = await this.index();
    if (idx.items[libKey]) {
      idx.items[libKey].custom = null;
    }
    this.revoke(this._mem.get(libKey));
    this._mem.delete(libKey);
    await this.saveIndex();
  },
};

/** The preview beside a tab or a row of the vertical list; one per tab bar. */
BetterTabs.HoverPreview = class {
  constructor(bar) {
    this.bar = bar;
    this.SB = BetterTabs;
    this.timer = null;
    this.el = null;
    this.anchor = null;
  }

  static get CSS() {
    return `
/* H3: the preview can be scrolled: pages one below the other with a gap, as in the reader; the number of the page below left */
.btabs-tip.btabs-tip-live, .btabs-hp.btabs-hp-live { pointer-events: auto; }
/* Bridge over the gap between the element and its tooltip or preview: the pointer stays over them on its way, never
   over the tab bar, where the system may take it to drag the window */
.btabs-tip.btabs-tip-live::before, .btabs-hp.btabs-hp-live::before { content: ""; position: absolute; -moz-window-dragging: no-drag; }
.btabs-tip-live[data-btabs-place="below"]::before, .btabs-hp-live[data-btabs-place="below"]::before { left: 0; right: 0; bottom: 100%; height: 8px; }
.btabs-tip-live[data-btabs-place="right"]::before, .btabs-hp-live[data-btabs-place="right"]::before { top: 0; bottom: 0; right: 100%; width: 12px; }
.btabs-tip-live[data-btabs-place="left"]::before, .btabs-hp-live[data-btabs-place="left"]::before { top: 0; bottom: 0; left: 100%; width: 12px; }
.btabs-hp-fig.btabs-hps { background: var(--fill-quinary, #e8e8e8); }
.btabs-hps-scroll { position: absolute; inset: 0; overflow-x: hidden; overflow-y: scroll; scrollbar-width: none; overscroll-behavior: contain; }
.btabs-hps-track { position: relative; }
.btabs-hps-page { position: absolute; background: #fff; box-shadow: 0 0 0 1px rgba(0,0,0,.08); overflow: hidden; } /* design-allow: white paper of a PDF page */
.btabs-hps-page > img { display: block; width: 100%; height: auto; }
.btabs-hps-page.btabs-hps-wait { background: #fff linear-gradient(var(--fill-quinary, rgba(127,127,127,.12)), var(--fill-quinary, rgba(127,127,127,.12))); } /* design-allow: white paper of a PDF page */
/* Number of the page: in a square of 18 px; numbers with more digits widen it to a rounded box. The digits are centered
   by their drawn shape (measured, see inkCenter), not by the box of the font, which differs between systems. */
.btabs-hps-no { position: absolute; left: 6px; bottom: 6px; z-index: 1; display: block;
  box-sizing: border-box; min-width: 18px; height: 18px; padding: 0 5px; border-radius: 5px; font: message-box; font-size: 11px;
  line-height: 18px; text-align: center; color: var(--fill-secondary, #666); background: color-mix(in srgb, var(--fill-primary, #000) 9%, var(--material-button, #fff));
  pointer-events: none; white-space: nowrap; }
.btabs-hps-no > span { display: inline-block; }
.btabs-hp { position: fixed; z-index: 2147483646; pointer-events: none; box-sizing: border-box; padding: 5px; border-radius: 8px; -moz-window-dragging: no-drag;
  background-color: Canvas; background-image: linear-gradient(var(--material-menu, Canvas), var(--material-menu, Canvas));
  border: var(--material-border-quarternary, 1px solid rgba(127,127,127,.35)); box-shadow: var(--btabs-shadow-float);
  opacity: 0; transition: opacity .12s ease-out; }
.btabs-hp.btabs-hp-on { opacity: 1; }
.btabs-hp-fig { position: relative; display: block; overflow: hidden; border-radius: 4px; background: #fff; box-shadow: 0 0 0 1px rgba(0,0,0,.08); } /* design-allow: white paper of a PDF page */
.btabs-hp-fig > img { display: block; position: absolute; left: 0; top: 0; max-width: none; }
.btabs-hp-fig.btabs-hp-contain > img { position: static; width: 100%; height: 100%; object-fit: contain; }
.btabs-tip.btabs-tip-hp { width: var(--btabs-hp-w); box-sizing: content-box; max-width: none; }
.btabs-tip .btabs-hp-fig { margin-top: 5px; }
/* Frame in the size of the picture while it is made; the picture fades in */
.btabs-hp-fig.btabs-hp-ph { background: var(--fill-quinary, rgba(127,127,127,.12)); animation: btabs-hp-wait 1.2s ease-in-out infinite; }
@keyframes btabs-hp-wait { 0%, 100% { opacity: .55; } 50% { opacity: 1; } }
.btabs-hp-fig.btabs-hp-in { animation: btabs-hp-fade .18s ease-out; }
@keyframes btabs-hp-fade { from { opacity: 0; } to { opacity: 1; } }
:root.btabs-still .btabs-hp-fig.btabs-hp-ph, :root.btabs-still .btabs-hp-fig.btabs-hp-in { animation: none; }
`;
  }

  /** Size of the preview: a part in width and height of the settings, or a whole page in the width of the settings. */
  size(pic) {
    const SB = this.SB;
    if (SB.setting("hoverPreviewSize") === "custom") {
      return { w: SB.setting("hoverPreviewWidth"), h: SB.setting("hoverPreviewHeight") };
    }
    const w = SB.setting("hoverPreviewPageWidth");
    const ratio = pic.custom ? pic.custom.ratio : pic.ratio;
    return { w, h: Math.round(w * ratio) };
  }

  /** The picture: the whole page, the part chosen by hand, or the part from the title down. */
  figure(pic) {
    const bar = this.bar;
    const { w, h } = this.size(pic);
    const fig = bar.h("div", "btabs-hp-fig");
    fig.style.width = w + "px";
    fig.style.height = h + "px";
    const img = bar.h("img");
    img.alt = "";
    if (pic.custom) {
      img.src = pic.custom.url;
      fig.classList.add("btabs-hp-contain");
    }
    else if (this.SB.setting("hoverPreviewSize") !== "custom") {
      img.src = pic.url;
      img.style.width = w + "px";
    }
    else {
      // The text width fills the box, the title stands at its top
      const t = pic.title || { left: 0, right: 1, top: 0 };
      const pageW = w / Math.max(.2, t.right - t.left);
      const pageH = pageW * pic.ratio;
      img.src = pic.url;
      img.style.width = pageW + "px";
      img.style.left = (-t.left * pageW) + "px";
      img.style.top = Math.max(-(pageH - h), -t.top * pageH) + "px";
    }
    fig.append(img);
    // H3: scrollable through the whole document
    if (this.SB.setting("hoverPreviewScroll") && pic.libKey) {
      this.live(fig, img, pic, w, h);
    }
    return { fig, w, h };
  }

  /**
   * H3: the picture becomes a view of the whole document. Pages fill the
   * width of the frame (whole and centered) and lie below each other with a
   * small gap, as in the reader; they are made as they come into view. The
   * view starts where the picture was: the page with the title, the title
   * itself, or the part chosen by hand (on any page; the pages before it can
   * be scrolled to). Optionally the number of the page in the middle of the
   * view below left.
   */
  live(fig, img, pic, w, h) {
    const bar = this.bar;
    const SB = this.SB;
    const win = bar.win;
    const GAP = 8;
    const itemID = SB.DocumentAPI.pdfItem && this.itemOf(pic);
    // Every page as wide as the frame, so that it is seen whole (wider while the preview is enlarged)
    let pageW = w;
    let frameH = h;
    // Pictures in a higher resolution once the preview has grown
    let sharp = false;
    const left = 0;
    let start = 0;
    const fromTitle = SB.setting("hoverPreviewSize") === "custom" && !pic.custom;
    const P = pic.custom ? pic.custom.pageIndex || 0 : pic.pageIndex || 0;
    const pages = []; // { el, h, img, state }
    let est = pageW * (pic.ratio || 1.414);
    const scroller = bar.h("div", "btabs-hps-scroll");
    const track = bar.h("div", "btabs-hps-track");
    scroller.append(track);
    const no = SB.setting("hoverPreviewPageNumber") ? bar.h("div", "btabs-hps-no") : null;
    let end = Infinity; // index after the last page, once known
    const add = () => {
      const i = pages.length;
      const el = bar.h("div", "btabs-hps-page btabs-hps-wait");
      el.style.left = left + "px";
      el.style.width = pageW + "px";
      track.append(el);
      pages.push({ el, h: est, state: "new" });
      return i;
    };
    const layout = () => {
      let y = 0;
      for (const p of pages) {
        p.top = y;
        p.el.style.top = y + "px";
        p.el.style.height = p.h + "px";
        y += p.h + GAP;
      }
      track.style.height = Math.max(0, y - GAP) + "px";
    };
    let px = Math.round(pageW * (win.devicePixelRatio || 1));
    const load = (i) => {
      const p = pages[i];
      if (!p || p.state !== "new") {
        return;
      }
      p.state = "loading";
      // After growing: the sharper picture replaces the old one once it is loaded
      const old = p.el.querySelector(":scope > img");
      const done = (url) => {
        if (!url) {
          // No such page: the document ends before it
          p.state = "none";
          end = Math.min(end, i);
          while (pages.length > end) {
            pages.pop().el.remove();
          }
          layout();
          return;
        }
        const im = bar.h("img");
        im.alt = "";
        im.addEventListener("load", () => {
          const ratio = im.naturalHeight / Math.max(1, im.naturalWidth);
          const hNew = pageW * ratio;
          if (Math.abs(hNew - p.h) > 0.5) {
            // A page above the view: keep what is seen in place
            const above = p.top + p.h <= scroller.scrollTop;
            const delta = hNew - p.h;
            p.h = hNew;
            layout();
            above && (scroller.scrollTop += delta);
          }
          p.el.classList.remove("btabs-hps-wait");
          old && old.remove();
          p.state = "done";
        }, { once: true });
        im.src = url;
        p.el.append(im);
      };
      if (i === (pic.pageIndex || 0) && !pic.custom && !sharp) {
        done(pic.url);
      }
      else {
        SB.Previews.pageImage(itemID, i, px).then(done);
      }
    };
    // Pages up to the title page and a few after it; more while scrolling
    for (let i = 0; i <= P + 2; i++) {
      add();
    }
    layout();
    // Start at the title, or at the top of the part chosen by hand (a little above it)
    const topPart = pic.custom ? (pic.custom.frac ? pic.custom.frac.top : 0) : fromTitle && pic.title ? pic.title.top : 0;
    start = pages[P].top + Math.max(0, topPart * est - (pic.custom ? 4 : 0));
    const update = () => {
      const top = scroller.scrollTop;
      const h = frameH;
      const bottom = top + h;
      // More pages below, until the end of the document
      while (pages.length < end && pages[pages.length - 1].top < bottom + 2 * h) {
        add();
        layout();
      }
      let mid = 0;
      pages.forEach((p, i) => {
        if (p.top < bottom + h && p.top + p.h > top - h) {
          load(i);
        }
        if (p.top <= top + h / 2) {
          mid = i;
        }
      });
      no && this.pageNumber(no, mid + 1);
    };
    SB.Previews.pageCount(itemID).then((n) => {
      if (n > 0) {
        end = Math.min(end, n);
        while (pages.length > end) {
          pages.pop().el.remove();
        }
        layout();
        update();
      }
    });
    img.remove();
    fig.classList.add("btabs-hps");
    fig.append(scroller);
    no && fig.append(no);
    scroller.addEventListener("scroll", update, { passive: true });
    // Setting “Enlarge when scrolling”: after a few lines of the wheel (and below the top quarter of the first page) the
    // whole tooltip grows by the chosen factor, animated; back in the top quarter of the first page it shrinks again.
    // A preview that would not fit into the window at the larger size stays as it is.
    const factor = Number(SB.setting("hoverPreviewGrow")) || 0;
    if (factor > 1) {
      const LINE = 18;
      let grown = false;
      let wheel = 0;
      let k = 1; // current factor of the size
      let anim = null;
      let base = null; // place and size of the box at factor 1
      const quarter = () => (pages[0] ? pages[0].h : est) * 0.25;
      // The pages, the frame and the box at factor k; the box keeps its left edge unless the window ends first
      const apply = (next, box, ratio) => {
        const q = next / k;
        k = next;
        pageW = Math.round(w * k);
        frameH = Math.round(h * k);
        est *= q;
        for (const p of pages) {
          p.h *= q;
          p.el.style.width = pageW + "px";
        }
        layout();
        scroller.scrollTop = ratio * track.offsetHeight;
        fig.style.width = pageW + "px";
        fig.style.height = frameH + "px";
        if (box.classList.contains("btabs-tip")) {
          box.style.setProperty("--btabs-hp-w", pageW + "px");
        }
        const dw = pageW - w;
        const dh = frameH - h;
        const M = 4;
        box.style.left = Math.max(M, Math.min(base.left, win.innerWidth - M - (base.width + dw))) + "px";
        box.style.top = Math.max(M, Math.min(base.top, win.innerHeight - M - (base.height + dh))) + "px";
      };
      // Animated change of the factor, with the duration of the animations
      const animate = (box, to) => {
        anim && win.cancelAnimationFrame(anim.id);
        const from = k;
        const ratio = scroller.scrollTop / Math.max(1, track.offsetHeight);
        const ms = bar.animationsOn() ? Number(SB.setting("animationDuration")) || 0 : 0;
        if (!ms) {
          apply(to, box, ratio);
          return;
        }
        const t0 = win.performance.now();
        const step = (now) => {
          const t = Math.min(1, (now - t0) / ms);
          const e = 1 - Math.pow(1 - t, 3);
          apply(from + (to - from) * e, box, ratio);
          if (t < 1 && scroller.isConnected) {
            anim = { id: win.requestAnimationFrame(step) };
          }
          else {
            anim = null;
            update();
          }
        };
        anim = { id: win.requestAnimationFrame(step) };
      };
      const check = () => {
        const box = fig.closest(".btabs-tip, .btabs-hp");
        if (!box || !scroller.isConnected || anim) {
          return;
        }
        const top = scroller.scrollTop;
        if (grown) {
          if (top <= quarter()) {
            grown = false;
            wheel = 0;
            // A pointer that ends up outside does not close it; its next movement decides
            box.btabsShrinkUntil = Date.now() + (Number(SB.setting("animationDuration")) || 0) + 150;
            animate(box, 1);
          }
          return;
        }
        if (wheel >= 3 * LINE && top > quarter()) {
          wheel = 0;
          // Size at factor 1, and whether the larger box fits into the window at all
          base = { left: parseFloat(box.style.left) || 0, top: parseFloat(box.style.top) || 0, width: box.offsetWidth, height: box.offsetHeight };
          const M = 4;
          if (base.width + w * (factor - 1) > win.innerWidth - 2 * M || base.height + h * (factor - 1) > win.innerHeight - 2 * M) {
            return;
          }
          grown = true;
          if (!sharp) {
            sharp = true;
            px = Math.round(w * factor * (win.devicePixelRatio || 1));
            for (const p of pages) {
              if (p.state === "done" || p.state === "loading") {
                p.state = "new";
              }
            }
          }
          animate(box, factor);
        }
      };
      scroller.addEventListener("wheel", (e) => {
        wheel += Math.abs(e.deltaY) * (e.deltaMode === 1 ? LINE : e.deltaMode === 2 ? frameH : 1);
        check();
      }, { passive: true });
      scroller.addEventListener("scroll", check, { passive: true });
    }
    // Once the frame is in the document: start at the place of the picture
    const place = () => {
      if (!scroller.isConnected) {
        win.requestAnimationFrame(place);
        return;
      }
      scroller.scrollTop = start;
      update();
    };
    win.requestAnimationFrame(place);
    fig.btabsLive = true;
  }

  /** Shows n in the box of the page number, centered by the drawn shape of its digits. */
  pageNumber(no, n) {
    const text = String(n);
    if (no.btabsText === text) {
      return;
    }
    no.btabsText = text;
    const span = no.firstChild || no.appendChild(this.bar.h("span"));
    span.textContent = text;
    const [dx, dy] = this.inkCenter(span, text, 18);
    span.style.transform = dx || dy ? `translate(${dx}px, ${dy}px)` : "";
  }

  /**
   * Shift that puts the drawn shape of text in the middle of its line box (line height lh): fonts place digits
   * differently in their box (Segoe UI lower than DejaVu Sans), and a narrow “1” sits left in its advance.
   */
  inkCenter(el, text, lh) {
    try {
      const win = this.bar.win;
      const cs = win.getComputedStyle(el);
      const font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      this._ink = this._ink || new Map();
      const key = font + "|" + text;
      if (!this._ink.has(key)) {
        this._canvas = this._canvas || this.bar.doc.createElementNS("http://www.w3.org/1999/xhtml", "canvas");
        const ctx = this._canvas.getContext("2d");
        ctx.font = font;
        const m = ctx.measureText(text);
        const fA = m.fontBoundingBoxAscent;
        const fD = m.fontBoundingBoxDescent;
        if (!(fA > 0) || !(m.actualBoundingBoxAscent > 0)) {
          this._ink.set(key, [0, 0]);
        }
        else {
          const baseline = (lh - (fA + fD)) / 2 + fA;
          const inkMid = baseline + (m.actualBoundingBoxDescent - m.actualBoundingBoxAscent) / 2;
          const dy = Math.round((lh / 2 - inkMid) * 2) / 2;
          const inkX = (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2;
          const dx = Math.round((m.width / 2 - inkX) * 2) / 2;
          this._ink.set(key, [dx, dy]);
        }
      }
      return this._ink.get(key);
    }
    catch (e) {
      return [0, 0];
    }
  }

  /** The item of a picture (its attachment). */
  itemOf(pic) {
    try {
      const [lib, key] = pic.libKey.split("/");
      const item = Zotero.Items.getByLibraryAndKey(Number(lib), key);
      return item ? item.id : null;
    }
    catch (e) {
      return null;
    }
  }

  /**
   * An empty frame in the size the picture will have: exact for a part in
   * its own size; for a whole page with the shape of the picture made last
   * time (or of an A4 page).
   */
  placeholder(itemID) {
    const SB = this.SB;
    let w;
    let h;
    if (SB.setting("hoverPreviewSize") === "custom") {
      w = SB.setting("hoverPreviewWidth");
      h = SB.setting("hoverPreviewHeight");
    }
    else {
      w = SB.setting("hoverPreviewPageWidth");
      const known = SB.Previews.peek(itemID);
      const ratio = known ? (known.custom ? known.custom.ratio : known.ratio) : 1.414;
      h = Math.round(w * ratio);
    }
    const fig = this.bar.h("div", "btabs-hp-fig btabs-hp-ph");
    fig.style.width = w + "px";
    fig.style.height = h + "px";
    return { fig, w, h };
  }

  /** Whether the tooltip of an item draws the preview itself (“Show the preview together with the tooltip”). */
  combinedFor(itemID) {
    const SB = this.SB;
    return !!(SB.setting("hoverPreview") && SB.setting("previewWithTooltip") && SB.setting("tooltipEnabled") && SB.setting("instantTooltip")
      && itemID && SB.DocumentAPI.pdfItem(itemID));
  }

  /** A picture that took longer than the tooltip: added to it (or shown on its own) when it is ready. */
  follow(anchor, itemID, placement) {
    const token = this.token = {};
    this.anchor = anchor;
    this.SB.Previews.get(itemID).then((pic) => {
      if (this.token === token && pic && anchor.isConnected && !this.bar.drag) {
        this.show(anchor, pic, placement);
      }
    });
  }

  /** Pointer over an element: show the preview of the item after the delay. */
  schedule(anchor, itemID, placement) {
    if (anchor.btabsTipPreview) {
      return;
    }
    this.cancel();
    const SB = this.SB;
    if (!SB.setting("hoverPreview") || !itemID || !SB.DocumentAPI.pdfItem(itemID)) {
      return;
    }
    this.anchor = anchor;
    const token = this.token = {};
    const delay = SB.delay(SB.setting("previewWithTooltip") ? "tooltip" : "preview");
    this.timer = this.bar.win.setTimeout(async () => {
      this.timer = null;
      const pic = await SB.Previews.get(itemID);
      if (this.token !== token || !pic || !anchor.isConnected || this.bar.drag) {
        return;
      }
      this.show(anchor, pic, placement);
    }, delay);
  }

  /** The pointer left the element: a preview that can be scrolled waits a moment for the pointer. */
  leave() {
    const el = this.el;
    if (!el || !el.classList.contains("btabs-hp-live")) {
      this.cancel();
      return;
    }
    this.token = null;
    if (this.timer) {
      this.bar.win.clearTimeout(this.timer);
      this.timer = null;
    }
    this.stopLeave();
    this.leaveTimer = this.bar.win.setTimeout(() => {
      this.leaveTimer = null;
      if (this.el === el && !el.matches(":hover")) {
        this.cancel();
      }
    }, this.SB.setting("hideDelay"));
  }

  stopLeave() {
    if (this.leaveTimer) {
      this.bar.win.clearTimeout(this.leaveTimer);
      this.leaveTimer = null;
    }
  }

  cancel() {
    this.stopLeave();
    this.token = null;
    if (this.timer) {
      this.bar.win.clearTimeout(this.timer);
      this.timer = null;
    }
    this.el?.remove();
    this.el = null;
    this.anchor = null;
  }

  show(anchor, pic, placement) {
    const bar = this.bar;
    const win = bar.win;
    const { fig, w, h } = this.figure(pic);
    // With Better Tabs' tooltip on the same element, the picture becomes part of the tooltip
    const tip = bar.tip;
    if (tip && tip.isConnected && tip.btabsAnchor === anchor) {
      tip.classList.add("btabs-tip-hp");
      tip.style.setProperty("--btabs-hp-w", w + "px");
      tip.append(fig);
      tip.btabsSync && tip.btabsSync();
      bar.placeTip(tip, anchor, placement);
      this.el = null;
      return;
    }
    const el = bar.h("div", "btabs-hp");
    el.append(fig);
    // H3: a preview that can be scrolled takes the pointer and stays while it is over it
    if (fig.btabsLive) {
      el.classList.add("btabs-hp-live");
      el.addEventListener("mouseenter", () => {
        this.stopLeave();
        bar.popout.cancelClose();
      });
      const gone = () => {
        if (this.el !== el) {
          return;
        }
        this.cancel();
        if (bar.popout.el && !bar.popout.el.matches(":hover")) {
          bar.popout.leave();
        }
      };
      el.addEventListener("mouseleave", () => {
        // Shrinking (“Enlarge when scrolling”) may leave the pointer outside: the next movement decides
        if (Date.now() < (el.btabsShrinkUntil || 0)) {
          bar.onNextMove(() => !el.matches(":hover") && gone());
          return;
        }
        gone();
      });
    }
    bar.bar.append(el);
    const place = (fw, fh) => {
      const r = anchor.getBoundingClientRect();
      const full = { w: fw + 12, h: fh + 12 };
      let left;
      let top;
      if (placement === "side") {
        left = r.right + 8;
        el.dataset.btabsPlace = "right";
        if (left + full.w > win.innerWidth - 4) {
          left = Math.max(4, r.left - full.w - 8);
          el.dataset.btabsPlace = "left";
        }
        top = Math.max(4, Math.min(r.top - 5, win.innerHeight - full.h - 4));
      }
      else {
        el.dataset.btabsPlace = "below";
        left = Math.max(4, Math.min(r.left, win.innerWidth - full.w - 4));
        top = r.bottom + 4;
      }
      el.style.left = left + "px";
      el.style.top = top + "px";
    };
    place(w, h);
    this.el = el;
    win.requestAnimationFrame(() => el.classList.add("btabs-hp-on"));
  }
};

/**
 * “Set Preview…” (H2): a layer over the open PDF tab; the user draws a
 * rectangle around the part that the preview shows. Esc or a click without
 * dragging cancels; the wheel still scrolls the document.
 */
BetterTabs.PreviewPicker = {
  current: null,

  get SB() {
    return BetterTabs;
  },

  CSS: `
.btabs-pick { position: fixed; z-index: 2147483646; cursor: crosshair; background: rgba(0,0,0,.18); -moz-window-dragging: no-drag; } /* design-allow: page dimmed while a region is chosen (design audit, exception A3) */
.btabs-pick-box { position: absolute; border: 1.5px solid var(--btabs-accent, #027b6f); border-radius: 2px; pointer-events: none;
  box-shadow: 0 0 0 9999px rgba(0,0,0,.25); background: transparent; } /* design-allow: page dimmed around the chosen region (exception A3) */
.btabs-pick.btabs-pick-drawing { background: transparent; }
.btabs-pick-hint { position: absolute; top: 12px; left: 50%; transform: translateX(-50%); display: flex; align-items: center; gap: 10px;
  padding: 6px 8px 6px 12px; border-radius: 8px; font: message-box; color: var(--fill-primary, MenuText); pointer-events: auto; cursor: default;
  background-color: Canvas; background-image: linear-gradient(var(--material-menu, Canvas), var(--material-menu, Canvas));
  border: var(--material-border-quarternary, 1px solid rgba(127,127,127,.35)); box-shadow: var(--btabs-shadow-float); white-space: nowrap; }
.btabs-pick-hint button { appearance: none; margin: 0; padding: 2px 10px; font: inherit; color: inherit; border-radius: 5px;
  border: 1px solid var(--fill-quarternary, rgba(0,0,0,.25)); background: var(--material-button, ButtonFace); }
.btabs-pick-done { position: fixed; z-index: 2147483646; left: 50%; top: 50%; transform: translate(-50%, -50%); padding: 8px 14px; border-radius: 8px;
  font: message-box; pointer-events: none; background-color: Canvas; color: var(--fill-primary, MenuText);
  border: var(--material-border-quarternary, 1px solid rgba(127,127,127,.35)); box-shadow: var(--btabs-shadow-float); }
`,

  /** Start choosing for a tab (its reader is opened and selected first). */
  async start(bar, tab) {
    this.stop();
    const SB = this.SB;
    const API = SB.DocumentAPI;
    SB.TabsAPI.select(bar.win, tab.id);
    let reader = null;
    for (let i = 0; i < 40 && !reader; i++) {
      reader = await API.readerOf(tab.id);
      if (!reader) {
        await Zotero.Promise.delay(100);
      }
    }
    const frame = API.readerElement(reader);
    if (!frame || !API.pdfWindow(reader)) {
      SB.notify(SB.S("pickNoReader"));
      return;
    }
    const doc = bar.doc;
    const r = frame.getBoundingClientRect();
    const layer = bar.h("div", "btabs-pick");
    Object.assign(layer.style, { left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px" });
    const hint = bar.h("div", "btabs-pick-hint");
    const text = bar.h("span");
    text.textContent = SB.S("pickHint");
    const cancel = bar.h("button");
    cancel.textContent = SB.S("dlgCancel");
    hint.append(text, cancel);
    const box = bar.h("div", "btabs-pick-box");
    box.hidden = true;
    layer.append(box, hint);
    bar.bar.append(layer);
    const cur = { bar, tab, reader, layer, start: null };
    this.current = cur;

    const pos = e => ({ x: Math.max(r.left, Math.min(r.right, e.clientX)), y: Math.max(r.top, Math.min(r.bottom, e.clientY)) });
    const draw = (a, b) => {
      const left = Math.min(a.x, b.x);
      const top = Math.min(a.y, b.y);
      Object.assign(box.style, { left: (left - r.left) + "px", top: (top - r.top) + "px", width: Math.abs(a.x - b.x) + "px", height: Math.abs(a.y - b.y) + "px" });
      box.hidden = false;
      layer.classList.add("btabs-pick-drawing");
      return { left, top, right: left + Math.abs(a.x - b.x), bottom: top + Math.abs(a.y - b.y) };
    };
    let rect = null;
    const onDown = (e) => {
      if (e.button !== 0 || hint.contains(e.target)) {
        return;
      }
      e.preventDefault();
      cur.start = pos(e);
      rect = null;
    };
    const onMove = (e) => {
      if (cur.start) {
        rect = draw(cur.start, pos(e));
      }
    };
    const onUp = async (e) => {
      if (!cur.start) {
        return;
      }
      cur.start = null;
      if (!rect || rect.right - rect.left < 12 || rect.bottom - rect.top < 12) {
        this.stop();
        return;
      }
      const area = API.pdfRect(reader, rect);
      this.stop();
      if (!area) {
        SB.notify(SB.S("pickNoPage"));
        return;
      }
      const pic = await SB.Previews.setCustom(tab.itemID, area);
      this.confirm(bar, pic ? SB.S("pickDone") : SB.S("pickFailed"));
    };
    const onWheel = (e) => {
      e.preventDefault();
      API.scrollPdf(reader, e.deltaX * (e.deltaMode ? 16 : 1), e.deltaY * (e.deltaMode ? 16 : 1));
    };
    const onKey = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        this.stop();
      }
    };
    layer.addEventListener("mousedown", onDown);
    doc.addEventListener("mousemove", onMove, true);
    doc.addEventListener("mouseup", onUp, true);
    layer.addEventListener("wheel", onWheel, { passive: false });
    doc.addEventListener("keydown", onKey, true);
    cancel.addEventListener("click", () => this.stop());
    const onResize = () => this.stop();
    bar.win.addEventListener("resize", onResize);
    cur.cleanup = () => {
      doc.removeEventListener("mousemove", onMove, true);
      doc.removeEventListener("mouseup", onUp, true);
      doc.removeEventListener("keydown", onKey, true);
      bar.win.removeEventListener("resize", onResize);
      layer.remove();
    };
  },

  stop() {
    const cur = this.current;
    this.current = null;
    cur && cur.cleanup && cur.cleanup();
  },

  /** A short message in the middle of the window. */
  confirm(bar, text) {
    const el = bar.h("div", "btabs-pick-done");
    el.textContent = text;
    bar.bar.append(el);
    bar.win.setTimeout(() => el.remove(), 1400);
  },
};
