/* Better Tabs – preview of a document on hover (roadmap H1, H2)
 *
 * BetterTabs.Previews makes and keeps the pictures: a part of the first real
 * page with title and authors. Publisher cover pages are skipped: the page
 * whose text contains the title of the item wins; without a match, the first
 * page that does not look like a cover page (download notices, terms of use).
 * A part chosen with “Set Preview…” (H2) replaces the automatic one. Pictures
 * are rendered by Zotero's document worker (content/document-api.js), kept in
 * memory and on disk (better-tabs/previews/), and made again when the file
 * changes. Only PDF files have a preview.
 *
 * BetterTabs.HoverPreview shows the picture: below a tab (inside Better
 * Tabs' tooltip, if it is shown) or beside a row of the vertical list,
 * after the delay set under Advanced.
 */

/* global Zotero, BetterTabs */

BetterTabs.Previews = {
  VERSION: 1,
  WIDTH: 1120, // pixels of a stored picture; shown smaller
  _mem: new Map(), // "lib/key" → { url, w, h, mtime, custom }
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
      try {
        v.url && Zotero.getMainWindow().URL.revokeObjectURL(v.url);
      }
      catch (e) {}
    }
    this._mem.clear();
    this._queue = [];
    this.API.shutdown();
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

  fileOf(libKey) {
    return this.SB.Store.join(this.dir, libKey.replace("/", "_") + ".png");
  },

  /** Whether an item has a part chosen by hand (H2). */
  async hasCustom(itemID) {
    const key = this.SB.Groups.keyOf(itemID);
    const idx = await this.index();
    return !!(key && idx.items[key] && idx.items[key].custom);
  },

  // --- Getting a picture ---------------------------------------------------

  /** { url, w, h } of the preview of an item, made if needed; null without a preview. */
  get(itemID, { priority = true } = {}) {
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
    const entry = idx.items[libKey];
    if (entry && entry.mtime === file.mtime) {
      try {
        return this.remember(libKey, await this.API.IO.read(this.fileOf(libKey)), entry);
      }
      catch (e) {
        // picture missing: make it again
      }
    }
    const custom = entry && entry.custom && entry.mtime === file.mtime ? entry.custom : null;
    const area = custom || await this.findArea(item, file.path);
    if (!area) {
      return null;
    }
    return this.render(libKey, file, area, !!custom);
  },

  /** Render an area, store it on disk and in memory. */
  async render(libKey, file, area, custom) {
    const width = area.rect[2] - area.rect[0];
    const scale = Math.max(.5, Math.min(4, this.WIDTH / Math.max(1, width)));
    const png = await this.API.renderArea(file.path, area.pageIndex, area.rect, scale);
    if (!png) {
      return null;
    }
    const bytes = await this.shrink(new Uint8Array(png));
    const idx = await this.index();
    const entry = { mtime: file.mtime, pageIndex: area.pageIndex, rect: area.rect, custom: custom ? { pageIndex: area.pageIndex, rect: area.rect } : null };
    idx.items[libKey] = entry;
    try {
      await Zotero.File.createDirectoryIfMissingAsync(this.dir);
      await this.API.IO.write(this.fileOf(libKey), bytes);
      await this.saveIndex();
    }
    catch (e) {
      this.SB.logError(e);
    }
    return this.remember(libKey, bytes, entry);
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

  remember(libKey, bytes, entry) {
    const win = Zotero.getMainWindow();
    const old = this._mem.get(libKey);
    if (old && old.url) {
      win.URL.revokeObjectURL(old.url);
    }
    const url = win.URL.createObjectURL(new win.Blob([bytes], { type: "image/png" }));
    const r = entry.rect;
    const value = { url, ratio: (r[3] - r[1]) / Math.max(1, r[2] - r[0]), mtime: entry.mtime, custom: !!entry.custom };
    this._mem.set(libKey, value);
    return value;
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
    return String(text || "").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9À-ɏͰ-ϿЀ-ӿ]+/g, "");
  },

  /** Notices that publishers and archives put on cover pages. */
  COVER: /downloaded from|this content downloaded|terms (and conditions )?of use|all use subject to|for personal use only|to cite this article|citation for (this|the) article|published by|copyright|reprints and permissions|jstor|link to this article|full terms & conditions|accepted manuscript|cover page/i,

  /**
   * Page and area with the title and the authors: { pageIndex, rect } in
   * PDF points. The width is the text width of the page, the height half of it.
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
    return this.areaAround(pages[found.pageIndex], found);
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

  areaAround(page, { pageIndex, top }) {
    const { width, height } = page;
    const lines = page.lines.filter(l => l.right > l.left);
    let left = lines.length ? Math.min(...lines.map(l => l.left)) : width * .08;
    let right = lines.length ? Math.max(...lines.map(l => l.right)) : width * .92;
    left = Math.max(0, left - 10);
    right = Math.min(width, right + 10);
    const w = Math.max(50, right - left);
    const h = Math.min(height, w / 2);
    let y = Math.max(0, top - 16);
    if (y + h > height) {
      y = Math.max(0, height - h);
    }
    // PDF points, origin bottom left
    return { pageIndex, rect: [left, height - (y + h), right, height - y] };
  },

  // --- A part chosen by hand (H2) ------------------------------------------

  async setCustom(itemID, area) {
    const item = this.API.pdfItem(itemID);
    const file = item && await this.API.fileInfo(item);
    if (!file) {
      return null;
    }
    return this.render(item.libraryID + "/" + item.key, file, area, true);
  },

  async resetCustom(itemID) {
    const item = this.API.pdfItem(itemID);
    if (!item) {
      return;
    }
    const libKey = item.libraryID + "/" + item.key;
    const idx = await this.index();
    delete idx.items[libKey];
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
.btabs-hp { position: fixed; z-index: 2147483646; pointer-events: none; box-sizing: border-box; padding: 5px; border-radius: 8px;
  background-color: Canvas; background-image: linear-gradient(var(--material-menu, Canvas), var(--material-menu, Canvas));
  border: var(--material-border-quarternary, 1px solid rgba(127,127,127,.35)); box-shadow: 0 8px 24px rgba(0,0,0,.22);
  opacity: 0; transition: opacity .12s ease-out; }
.btabs-hp.btabs-hp-on { opacity: 1; }
.btabs-hp img, .btabs-tip .btabs-hp-img { display: block; width: 100%; height: auto; border-radius: 4px; background: #fff;
  box-shadow: 0 0 0 1px rgba(0,0,0,.08); }
.btabs-tip.btabs-tip-hp { width: var(--btabs-hp-w); max-width: none; }
.btabs-tip .btabs-hp-img { margin-top: 5px; }
`;
  }

  /** Pointer over an element: show the preview of the item after the delay. */
  schedule(anchor, itemID, placement) {
    this.cancel();
    if (!this.SB.setting("hoverPreview") || !itemID || !this.SB.DocumentAPI.pdfItem(itemID)) {
      return;
    }
    this.anchor = anchor;
    const token = this.token = {};
    this.timer = this.bar.win.setTimeout(async () => {
      this.timer = null;
      const pic = await this.SB.Previews.get(itemID);
      if (this.token !== token || !pic || !anchor.isConnected || this.bar.drag) {
        return;
      }
      this.show(anchor, pic, placement);
    }, this.SB.setting("hoverPreviewDelay"));
  }

  cancel() {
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
    const width = this.SB.setting("hoverPreviewWidth");
    const img = bar.h("img", "btabs-hp-img");
    img.src = pic.url;
    img.alt = "";
    // Below a tab with Better Tabs' tooltip: the picture becomes part of the tooltip
    const tip = bar.tip;
    if (placement === "below" && tip && tip.isConnected && tip.btabsAnchor === anchor) {
      tip.classList.add("btabs-tip-hp");
      tip.style.setProperty("--btabs-hp-w", width + "px");
      tip.append(img);
      const r = anchor.getBoundingClientRect();
      const left = Math.max(4, Math.min(r.left, win.innerWidth - width - 4));
      tip.style.left = left + "px";
      this.el = null;
      this.inTip = img;
      return;
    }
    const el = bar.h("div", "btabs-hp");
    el.style.width = width + "px";
    el.append(img);
    bar.bar.append(el);
    const r = anchor.getBoundingClientRect();
    const h = width * pic.ratio + 10;
    let left;
    let top;
    if (placement === "side") {
      left = r.right + 8;
      if (left + width > win.innerWidth - 4) {
        left = Math.max(4, r.left - width - 8);
      }
      top = Math.max(4, Math.min(r.top - 5, win.innerHeight - h - 4));
    }
    else {
      left = Math.max(4, Math.min(r.left, win.innerWidth - width - 4));
      top = r.bottom + 4;
    }
    el.style.left = left + "px";
    el.style.top = top + "px";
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
.btabs-pick { position: fixed; z-index: 2147483646; cursor: crosshair; background: rgba(0,0,0,.18); -moz-window-dragging: no-drag; }
.btabs-pick-box { position: absolute; border: 1.5px solid var(--btabs-accent, #027b6f); border-radius: 2px; pointer-events: none;
  box-shadow: 0 0 0 9999px rgba(0,0,0,.25); background: transparent; }
.btabs-pick.btabs-pick-drawing { background: transparent; }
.btabs-pick-hint { position: absolute; top: 12px; left: 50%; transform: translateX(-50%); display: flex; align-items: center; gap: 10px;
  padding: 6px 8px 6px 12px; border-radius: 8px; font: message-box; color: var(--fill-primary, MenuText); pointer-events: auto; cursor: default;
  background-color: Canvas; background-image: linear-gradient(var(--material-menu, Canvas), var(--material-menu, Canvas));
  border: var(--material-border-quarternary, 1px solid rgba(127,127,127,.35)); box-shadow: 0 8px 24px rgba(0,0,0,.22); white-space: nowrap; }
.btabs-pick-hint button { appearance: none; margin: 0; padding: 2px 10px; font: inherit; color: inherit; border-radius: 5px;
  border: 1px solid var(--fill-quarternary, rgba(0,0,0,.25)); background: var(--material-button, ButtonFace); }
.btabs-pick-done { position: fixed; z-index: 2147483646; left: 50%; top: 50%; transform: translate(-50%, -50%); padding: 8px 14px; border-radius: 8px;
  font: message-box; pointer-events: none; background-color: Canvas; color: var(--fill-primary, MenuText);
  border: var(--material-border-quarternary, 1px solid rgba(127,127,127,.35)); box-shadow: 0 8px 24px rgba(0,0,0,.22); }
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
