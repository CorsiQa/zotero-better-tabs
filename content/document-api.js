/* Better Tabs – encapsulation of Zotero's document internals (roadmap H1, H2)
 *
 * Everything that touches undocumented parts of Zotero for the preview on
 * hover lives here, so that a change in Zotero needs a change in one file:
 *
 * 1. Zotero's document worker (resource://zotero/document-worker/worker.js,
 *    the PDF worker of Zotero 10). Better Tabs starts its own instance, so
 *    that it never waits in Zotero's queue, and uses three of its actions:
 *    pdf.getRecognizerData (words with positions on the first five pages),
 *    pdf.renderArea (a part of a page as PNG) and, if that action is
 *    missing, pdf.renderAnnotations with a temporary image area (the PNG
 *    comes back through the message “SaveRenderedAnnotation”, which this
 *    file answers itself; no annotation is created).
 * 2. The DOM of an open PDF tab (reader.html and the iframe of the PDF
 *    view, pages as .page[data-page-number]) and, for exact PDF points,
 *    PDF.js's page viewport. Used only while choosing a part of a page.
 */

/* global Zotero, BetterTabs, IOUtils */

BetterTabs.DocumentAPI = {
  WORKER_URL: "resource://zotero/document-worker/worker.js",
  ASSETS_URL: "resource://zotero/document-worker/",
  READER_ASSETS_URL: "resource://zotero/reader/pdf/web/",
  TIMEOUT: 20000,
  _worker: null,
  _win: null,
  _last: 0,
  _waiting: new Map(),
  _captured: new Map(), // fake annotation key → PNG buffer (fallback rendering)
  _noRenderArea: false,

  get SB() {
    return BetterTabs;
  },

  /** IOUtils: global in the plugin scope of current Zotero versions, else from the main window. */
  get IO() {
    return typeof IOUtils !== "undefined" ? IOUtils : Zotero.getMainWindow().IOUtils;
  },

  // --- Items -------------------------------------------------------------

  /** The attachment of a tab if it is a PDF file, else null. */
  pdfItem(itemID) {
    try {
      const item = itemID && Zotero.Items.get(itemID);
      return item && item.isPDFAttachment && item.isPDFAttachment() ? item : null;
    }
    catch (e) {
      return null;
    }
  },

  /** Path and modification time of the file of an attachment, or null. */
  async fileInfo(item) {
    const path = await item.getFilePathAsync();
    if (!path) {
      return null;
    }
    try {
      const stat = await this.IO.stat(path);
      return { path, mtime: Math.round(stat.lastModified || 0) };
    }
    catch (e) {
      return null;
    }
  },

  // --- Worker ------------------------------------------------------------

  worker() {
    const win = Zotero.getMainWindow();
    if (this._worker && this._win === win && !win.closed) {
      return this._worker;
    }
    this.shutdown();
    if (!win) {
      throw new Error("no main window for the document worker");
    }
    const worker = new win.Worker(this.WORKER_URL);
    worker.addEventListener("message", e => this.onMessage(e.data));
    worker.addEventListener("error", (e) => {
      this.SB.log("document worker error: " + (e && e.message));
    });
    this._worker = worker;
    this._win = win;
    return worker;
  },

  shutdown() {
    try {
      this._worker && this._worker.terminate();
    }
    catch (e) {}
    this._worker = null;
    this._win = null;
    for (const p of this._waiting.values()) {
      p.reject(new Error("worker stopped"));
    }
    this._waiting.clear();
  },

  async onMessage(message) {
    if (!message || "progressID" in message) {
      return;
    }
    if ("responseID" in message) {
      const p = this._waiting.get(message.responseID);
      if (p) {
        this._waiting.delete(message.responseID);
        "error" in message ? p.reject(new Error(JSON.stringify(message.error))) : p.resolve(message.data);
      }
      return;
    }
    if ("id" in message) {
      // Requests of the worker: data files (fonts, cmaps) and the rendered image of the fallback
      let data = null;
      try {
        if (message.action === "FetchData") {
          const path = String(message.data || "");
          const url = (path.startsWith("cmaps/") || path.startsWith("standard_fonts/") ? this.READER_ASSETS_URL : this.ASSETS_URL) + path;
          const response = await Zotero.HTTP.request("GET", url, { responseType: "arraybuffer" });
          data = new Uint8Array(response.response);
        }
        else if (message.action === "SaveRenderedAnnotation") {
          this._captured.set(message.data.annotationKey, message.data.buf);
          data = true;
        }
      }
      catch (e) {
        this.SB.log("document worker request failed: " + message.action + " " + e);
      }
      this._worker && this._worker.postMessage({ responseID: message.id, data }, data instanceof Uint8Array ? [data.buffer] : []);
    }
  },

  query(action, data, transfer = []) {
    const worker = this.worker();
    const id = ++this._last;
    return new Promise((resolve, reject) => {
      const timer = this._win.setTimeout(() => {
        if (this._waiting.has(id)) {
          this._waiting.delete(id);
          reject(new Error("timeout: " + action));
        }
      }, this.TIMEOUT);
      this._waiting.set(id, {
        resolve: (v) => {
          this._win && this._win.clearTimeout(timer);
          resolve(v);
        },
        reject: (e) => {
          this._win && this._win.clearTimeout(timer);
          reject(e);
        },
      });
      worker.postMessage({ id, action, data }, transfer);
    });
  },

  async readBuffer(path) {
    const bytes = await this.IO.read(path);
    return new Uint8Array(bytes).buffer;
  },

  /** Words with positions on the first pages: [{ width, height, lines: [{ top, bottom, left, right, size, text }] }]. */
  async pageText(path) {
    const buf = await this.readBuffer(path);
    const data = await this.query("pdf.getRecognizerData", { buf }, [buf]);
    const pages = [];
    for (const page of (data && data.pages) || []) {
      const [width, height, blocks] = page;
      const lines = [];
      const rawLines = (((blocks || [])[0] || [])[0] || [])[0];
      for (const line of (rawLines && rawLines[4]) || []) {
        const words = line[0] || [];
        if (!words.length) {
          continue;
        }
        lines.push({
          left: Math.min(...words.map(w => w[0])),
          top: Math.min(...words.map(w => w[1])),
          right: Math.max(...words.map(w => w[2])),
          bottom: Math.max(...words.map(w => w[3])),
          size: Math.max(...words.map(w => w[4] || 0)),
          text: words.map(w => w[13] + (w[5] ? " " : "")).join(""),
        });
      }
      pages.push({ width, height, lines });
    }
    return pages;
  },

  /**
   * A part of a page as PNG (ArrayBuffer). rect in PDF points [x1, y1, x2, y2]
   * (origin bottom left). Uses pdf.renderArea, else the image route of
   * pdf.renderAnnotations.
   */
  async renderArea(path, pageIndex, rect, scale) {
    if (!this._noRenderArea) {
      try {
        const buf = await this.readBuffer(path);
        const data = await this.query("pdf.renderArea", { buf, pageIndex, rect, scale }, [buf]);
        if (data && data.buf) {
          return data.buf;
        }
      }
      catch (e) {
        this.SB.log("pdf.renderArea not usable, using the fallback: " + e.message);
        this._noRenderArea = /timeout/.test(e.message);
      }
    }
    const buf = await this.readBuffer(path);
    const key = "btabs" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    await this.query("pdf.renderAnnotations", {
      libraryID: 0,
      buf,
      annotations: [{ id: key, color: "#000000", position: { pageIndex, rects: [rect] } }], // design-allow: data of a hidden annotation used to render a page region
    }, [buf]);
    const png = this._captured.get(key);
    this._captured.delete(key);
    return png || null;
  },

  // --- Choosing a part of a page in an open PDF tab (H2) -------------------

  /** The reader of a tab once its PDF view is ready, or null. */
  async readerOf(tabID) {
    const reader = Zotero.Reader && Zotero.Reader.getByTabID && Zotero.Reader.getByTabID(tabID);
    if (!reader) {
      return null;
    }
    try {
      await reader._initPromise;
      const view = reader._internalReader && reader._internalReader._primaryView;
      if (view && view.initializedPromise) {
        await view.initializedPromise;
      }
    }
    catch (e) {
      this.SB.logError(e);
    }
    return reader;
  },

  /** The element of the reader in the main window (for the selection layer). */
  readerElement(reader) {
    return reader && reader._iframe ? reader._iframe : null;
  },

  /** Window of the PDF view (with the pages) inside the reader. */
  pdfWindow(reader) {
    const view = reader && reader._internalReader && reader._internalReader._primaryView;
    if (view && view._iframeWindow) {
      return view._iframeWindow;
    }
    const doc = reader && reader._iframeWindow && reader._iframeWindow.document;
    for (const frame of doc ? doc.querySelectorAll("iframe") : []) {
      const d = frame.contentDocument;
      if (d && d.querySelector(".pdfViewer")) {
        return frame.contentWindow;
      }
    }
    return null;
  },

  /** Offset of the PDF view's window inside the main window (client coordinates). */
  pdfOffset(reader, pdfWin) {
    let x = 0;
    let y = 0;
    let w = pdfWin;
    while (w && w.frameElement) {
      const r = w.frameElement.getBoundingClientRect();
      x += r.left;
      y += r.top;
      w = w.parent;
    }
    if (w !== pdfWin && reader._iframe && w === reader._iframe.contentWindow) {
      const r = reader._iframe.getBoundingClientRect();
      x += r.left;
      y += r.top;
    }
    return { x, y };
  },

  /** Scroll the PDF view (the selection layer lies above it and takes the wheel). */
  scrollPdf(reader, dx, dy) {
    const pdfWin = this.pdfWindow(reader);
    const box = pdfWin && pdfWin.document.getElementById("viewerContainer");
    if (box) {
      box.scrollLeft += dx;
      box.scrollTop += dy;
    }
  },

  /**
   * Page and rectangle in PDF points for a rectangle in client coordinates
   * of the main window; null if it does not lie on a page.
   */
  pdfRect(reader, box) {
    const pdfWin = this.pdfWindow(reader);
    if (!pdfWin) {
      return null;
    }
    const off = this.pdfOffset(reader, pdfWin);
    const cx = (box.left + box.right) / 2 - off.x;
    const cy = (box.top + box.bottom) / 2 - off.y;
    const doc = pdfWin.document;
    const at = doc.elementFromPoint(cx, cy);
    const pageEl = at && at.closest(".page[data-page-number]");
    if (!pageEl) {
      return null;
    }
    const pageIndex = Number(pageEl.dataset.pageNumber) - 1;
    const area = pageEl.querySelector(".canvasWrapper") || pageEl;
    const pr = area.getBoundingClientRect();
    const local = (x, y) => [Math.max(0, Math.min(pr.width, x - off.x - pr.left)), Math.max(0, Math.min(pr.height, y - off.y - pr.top))];
    const [x1, y1] = local(box.left, box.top);
    const [x2, y2] = local(box.right, box.bottom);
    // Where the area lies on the page, as parts of its width and height (the scrollable preview starts there)
    const frac = { left: x1 / Math.max(1, pr.width), top: y1 / Math.max(1, pr.height), right: x2 / Math.max(1, pr.width) };
    // Exact PDF points from PDF.js's viewport (rotation, crop box); else from the scale
    try {
      const app = pdfWin.wrappedJSObject ? pdfWin.wrappedJSObject.PDFViewerApplication : pdfWin.PDFViewerApplication;
      const view = app.pdfViewer.getPageView(pageIndex);
      const a = view.viewport.convertToPdfPoint(x1, y1);
      const b = view.viewport.convertToPdfPoint(x2, y2);
      return { pageIndex, frac, rect: [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])] };
    }
    catch (e) {
      this.SB.log("PDF viewport not available, using the page size: " + e);
    }
    const app = pdfWin.wrappedJSObject && pdfWin.wrappedJSObject.PDFViewerApplication;
    const scale = (app && app.pdfViewer && app.pdfViewer.currentScale) || 1;
    const k = 1 / (scale * 96 / 72);
    const height = pr.height * k;
    return { pageIndex, frac, rect: [x1 * k, height - y2 * k, x2 * k, height - y1 * k] };
  },
};
