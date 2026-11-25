/* Better Tabs – search in the open tabs (roadmap O2, O8)
 *
 * The search field of the list of open tabs (and the text filter of the tab
 * bar) searches in one of these scopes, chosen with the magnifier as in
 * Zotero's search field:
 *   label        the label of the tab, as the tab bar shows it (default)
 *   titleCreator title, creators and year
 *   fields       all fields and tags of the item
 *   notes        annotations and notes: text, comments and their tags
 *   fulltext     the text of the documents (Zotero's full-text index)
 *   all          everything above
 * All words must occur (in any order). The full text is searched with
 * Zotero's own search (condition “fulltextContent”) and only once per
 * query; until its answer arrives, the other scopes decide.
 */

/* global Zotero, BetterTabs */

BetterTabs.TabSearch = {
  SCOPES: ["label", "titleCreator", "fields", "notes", "fulltext", "all"],
  _hay: new Map(), // "scope:itemID" → text
  _full: new Map(), // query → { done, ids: Set }
  _pending: new Map(),

  get SB() {
    return BetterTabs;
  },

  scope() {
    const s = this.SB.setting("searchScope");
    return this.SCOPES.includes(s) ? s : "label";
  },

  /** Forget the texts (items, annotations or notes may have changed). */
  reset() {
    this._hay.clear();
    this._full.clear();
  },

  words(query) {
    return String(query || "").trim().toLowerCase().split(/\s+/).filter(Boolean);
  },

  /** Plain text of a note (HTML). */
  noteText(html) {
    return String(html || "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
  },

  /** Text of a tab in a scope that is searched in memory (not the full text). */
  haystack(bar, t, group, scope) {
    if (t.library) {
      return (bar.libPath || [t.title]).join(" ").toLowerCase();
    }
    if (scope === "label") {
      // What the tab shows, and the name of its group
      return [this.labelText(bar, t), group ? group.name : ""].join(" ").toLowerCase();
    }
    const key = scope + ":" + (t.itemID || t.id);
    if (this._hay.has(key)) {
      return this._hay.get(key);
    }
    let text = "";
    try {
      const att = t.itemID && Zotero.Items.get(t.itemID);
      const top = att && (att.parentItem || att);
      const parts = [];
      if (scope === "titleCreator") {
        const d = bar.itemData(t);
        parts.push(t.title);
        d && parts.push(d.title, this.SB.Titles.authors(d, "long"), d.year);
      }
      if (scope === "fields" || scope === "all") {
        parts.push(t.title, this.labelText(bar, t), group ? group.name : "");
        for (const item of [top, att].filter(Boolean)) {
          for (const fieldID of item.getUsedFields ? item.getUsedFields() : []) {
            try {
              parts.push(item.getField(fieldID));
            }
            catch (e) {}
          }
          for (const c of item.getCreators ? item.getCreators() : []) {
            parts.push(c.firstName, c.lastName, c.name);
          }
          parts.push(...(item.getTags ? item.getTags() : []).map(x => x.tag));
        }
      }
      if (scope === "notes" || scope === "all") {
        // Annotations of the document: text, comment, tags
        for (const a of att && att.isFileAttachment && att.isFileAttachment() && att.getAnnotations ? att.getAnnotations() : []) {
          parts.push(a.annotationText, a.annotationComment, ...a.getTags().map(x => x.tag));
        }
        // Notes of the item and of the attachment, with their tags
        const noteIDs = [...(top && top.getNotes ? top.getNotes() : []), ...(att && att !== top && att.getNotes ? att.getNotes() : [])];
        for (const note of Zotero.Items.get(noteIDs)) {
          parts.push(this.noteText(note.getNote()), ...note.getTags().map(x => x.tag));
        }
        if (att && att.isNote && att.isNote()) {
          parts.push(this.noteText(att.getNote()));
        }
      }
      text = parts.filter(Boolean).join(" ").toLowerCase();
    }
    catch (e) {
      this.SB.logError(e);
    }
    this._hay.set(key, text);
    return text;
  },

  /** The label of a tab as plain text. */
  labelText(bar, t) {
    const pieces = bar.labelPieces(t, bar.labelSettings());
    return pieces ? pieces.map(p => p.text).join("") : (t.title || "");
  },

  /**
   * Whether a tab matches. Returns "label" (the words are in the label: they
   * are marked there), "item" (they are in the item, its annotations or its
   * text: the whole tab is marked) or null.
   */
  match(bar, t, group, query, scope = this.scope()) {
    const words = this.words(query);
    if (!words.length) {
      return "label";
    }
    const inLabel = words.every(w => this.haystack(bar, t, group, "label").includes(w));
    if (scope === "label") {
      return inLabel ? "label" : null;
    }
    if (scope === "titleCreator" && inLabel) {
      return "label";
    }
    if (scope !== "fulltext") {
      const hay = this.haystack(bar, t, group, scope === "all" ? "all" : scope);
      if (words.every(w => hay.includes(w))) {
        return inLabel ? "label" : "item";
      }
    }
    if (scope === "fulltext" || scope === "all") {
      const full = this.fulltext(query, () => bar.onSearchResults && bar.onSearchResults());
      if (full && t.itemID && full.has(t.itemID)) {
        return inLabel ? "label" : "item";
      }
    }
    return null;
  },

  /** Full-text search is on its way for a query (for a hint in the list). */
  searching(query) {
    const q = this.words(query).join(" ");
    return !!q && this._pending.has(q);
  },

  /**
   * Attachments whose text contains all words, after Zotero's full-text
   * index; null until the answer is there (then done() is called once).
   */
  fulltext(query, done) {
    const q = this.words(query).join(" ");
    if (!q) {
      return null;
    }
    const known = this._full.get(q);
    if (known) {
      return known;
    }
    if (!this._pending.has(q)) {
      const job = this.searchFulltext(q).then((ids) => {
        this._full.set(q, ids);
        // Keep only the last few queries
        while (this._full.size > 20) {
          this._full.delete(this._full.keys().next().value);
        }
      }).catch((e) => {
        this.SB.logError(e);
        this._full.set(q, new Set());
      }).finally(() => {
        this._pending.delete(q);
        done && done();
      });
      this._pending.set(q, job);
    }
    return null;
  },

  async searchFulltext(q) {
    const ids = new Set();
    const win = this.SB.TabsAPI.mainWindow();
    const tabs = win ? this.SB.TabsAPI.tabsForBar(win).filter(t => t.itemID && !t.library) : [];
    const libraries = new Set();
    for (const t of tabs) {
      const item = Zotero.Items.get(t.itemID);
      item && libraries.add(item.libraryID);
    }
    for (const libraryID of libraries) {
      const s = new Zotero.Search();
      s.libraryID = libraryID;
      for (const w of q.split(" ")) {
        s.addCondition("fulltextContent", "contains", w);
      }
      for (const id of await s.search()) {
        ids.add(id);
      }
    }
    return ids;
  },

  /**
   * Mark the words of a query in the text nodes of an element (in the
   * accent color). Returns whether something was marked.
   */
  highlight(el, query) {
    const words = this.words(query).filter(w => w.length > 0);
    if (!words.length || !el) {
      return false;
    }
    const doc = el.ownerDocument;
    const walker = doc.createTreeWalker(el, 4 /* NodeFilter.SHOW_TEXT */);
    const nodes = [];
    while (walker.nextNode()) {
      nodes.push(walker.currentNode);
    }
    const esc = words.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).sort((a, b) => b.length - a.length);
    const re = new RegExp("(" + esc.join("|") + ")", "gi");
    let any = false;
    for (const node of nodes) {
      const text = node.nodeValue;
      if (!re.test(text)) {
        continue;
      }
      re.lastIndex = 0;
      const frag = doc.createDocumentFragment();
      let last = 0;
      text.replace(re, (m, _g, i) => {
        frag.append(doc.createTextNode(text.slice(last, i)));
        const mark = doc.createElementNS("http://www.w3.org/1999/xhtml", "span");
        mark.className = "btabs-hl";
        mark.textContent = m;
        frag.append(mark);
        last = i + m.length;
        return m;
      });
      frag.append(doc.createTextNode(text.slice(last)));
      node.replaceWith(frag);
      any = true;
    }
    return any;
  },
};
