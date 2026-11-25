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
      custom: customBytes && entry.custom ? { url: url(customBytes), ratio: entry.custom.ratio } : null,
    };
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
    entry.custom = { pageIndex: area.pageIndex, rect: area.rect, ratio: (area.rect[3] - area.rect[1]) / Math.max(1, w) };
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
.btabs-hp { position: fixed; z-index: 2147483646; pointer-events: none; box-sizing: border-box; padding: 5px; border-radius: 8px;
  background-color: Canvas; background-image: linear-gradient(var(--material-menu, Canvas), var(--material-menu, Canvas));
  border: var(--material-border-quarternary, 1px solid rgba(127,127,127,.35)); box-shadow: 0 8px 24px rgba(0,0,0,.22);
  opacity: 0; transition: opacity .12s ease-out; }
.btabs-hp.btabs-hp-on { opacity: 1; }
.btabs-hp-fig { position: relative; display: block; overflow: hidden; border-radius: 4px; background: #fff; box-shadow: 0 0 0 1px rgba(0,0,0,.08); }
.btabs-hp-fig > img { display: block; position: absolute; left: 0; top: 0; max-width: none; }
.btabs-hp-fig.btabs-hp-contain > img { position: static; width: 100%; height: 100%; object-fit: contain; }
.btabs-tip.btabs-tip-hp { width: var(--btabs-hp-w); box-sizing: content-box; max-width: none; }
.btabs-tip .btabs-hp-fig { margin-top: 5px; }
/* Frame in the size of the picture while it is made; the picture fades in */
.btabs-hp-fig.btabs-hp-ph { background: var(--fill-quinary, rgba(127,127,127,.12)); animation: btabs-hp-wait 1.2s ease-in-out infinite; }
@keyframes btabs-hp-wait { 0%, 100% { opacity: .55; } 50% { opacity: 1; } }
.btabs-hp-fig.btabs-hp-in { animation: btabs-hp-fade .18s ease-out; }
@keyframes btabs-hp-fade { from { opacity: 0; } to { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .btabs-hp-fig.btabs-hp-ph, .btabs-hp-fig.btabs-hp-in { animation: none; } }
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
    return { fig, w, h };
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
    return !!(SB.setting("hoverPreview") && SB.setting("previewWithTooltip") && SB.setting("instantTooltip")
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
    const delay = SB.setting("previewWithTooltip") ? SB.setting("tooltipDelay") : SB.setting("hoverPreviewDelay");
    this.timer = this.bar.win.setTimeout(async () => {
      this.timer = null;
      const pic = await SB.Previews.get(itemID);
      if (this.token !== token || !pic || !anchor.isConnected || this.bar.drag) {
        return;
      }
      this.show(anchor, pic, placement);
    }, delay);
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
    const { fig, w, h } = this.figure(pic);
    // With Better Tabs' tooltip on the same element, the picture becomes part of the tooltip
    const tip = bar.tip;
    if (tip && tip.isConnected && tip.btabsAnchor === anchor) {
      tip.classList.add("btabs-tip-hp");
      tip.style.setProperty("--btabs-hp-w", w + "px");
      tip.append(fig);
      bar.placeTip(tip, anchor, placement);
      this.el = null;
      return;
    }
    const el = bar.h("div", "btabs-hp");
    el.append(fig);
    bar.bar.append(el);
    const r = anchor.getBoundingClientRect();
    const full = { w: w + 12, h: h + 12 };
    let left;
    let top;
    if (placement === "side") {
      left = r.right + 8;
      if (left + full.w > win.innerWidth - 4) {
        left = Math.max(4, r.left - full.w - 8);
      }
      top = Math.max(4, Math.min(r.top - 5, win.innerHeight - full.h - 4));
    }
    else {
      left = Math.max(4, Math.min(r.left, win.innerWidth - full.w - 4));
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
