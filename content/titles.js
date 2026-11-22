/* Better Tabs – labels of tabs
 *
 * Builds the text of a tab from the data of its item: Zotero's own title,
 * parts in a chosen order (e.g. year and title) or an in-text citation
 * after APA 7. Used by the preview in the settings now and by the tab bar
 * from roadmap T1 on. Works on plain objects, so the preview can use
 * sample data:
 *   { title, shortTitle, year, publication, creators: [{ lastName, name }] }
 */

/* global BetterTabs */

BetterTabs.Titles = {
  get SB() {
    return BetterTabs;
  },

  SEPARATORS: { dot: " · ", dash: " – ", comma: ", ", space: " " },

  /** Data of a Zotero item in the shape above (from T1 on). */
  fromItem(item) {
    const parent = item && item.parentItem ? item.parentItem : item;
    if (!parent) {
      return null;
    }
    const get = (f) => {
      try {
        return parent.getField(f) || "";
      }
      catch (e) {
        return "";
      }
    };
    const date = get("date");
    const year = (date.match(/\b(\d{4})\b/) || [])[1] || "";
    let creators = [];
    try {
      creators = parent.getCreators().map(c => ({ lastName: c.lastName || "", name: c.name || "" }));
    }
    catch (e) {}
    return {
      title: get("title"),
      shortTitle: get("shortTitle"),
      year,
      publication: get("publicationTitle") || get("bookTitle") || get("proceedingsTitle"),
      creators,
    };
  },

  /**
   * Authors after APA 7 in the narrative form. short: one author, two
   * authors joined with “and”, “et al.” from three authors on. long: all
   * authors, the last one joined with “and”.
   */
  authors(data, length) {
    const names = (data.creators || []).map(c => c.lastName || c.name).filter(Boolean);
    const and = " " + this.SB.S("citeAnd") + " ";
    if (!names.length) {
      return "";
    }
    if (names.length === 1) {
      return names[0];
    }
    if (names.length === 2) {
      return names[0] + and + names[1];
    }
    if (length === "long") {
      return names.slice(0, -1).join(", ") + "," + and + names[names.length - 1];
    }
    return names[0] + " " + this.SB.S("citeEtAl");
  },

  /** In-text citation after APA 7, narrative form: “Kahneman and Tversky (1979)”. */
  citation(data, length) {
    const a = this.authors(data, length) || this.shortTitle(data);
    const y = data.year || this.SB.S("citeNoDate");
    return a + " (" + y + ")";
  },

  shortTitle(data) {
    if (data.shortTitle) {
      return data.shortTitle;
    }
    const t = String(data.title || "");
    const cut = t.split(/[:.?!]/)[0];
    return cut.length > 60 ? cut.slice(0, 60).replace(/\s+\S*$/, "") + "…" : cut;
  },

  part(data, key, length = "short") {
    switch (key) {
      case "author":
        return this.authors(data, length);
      case "citation":
        return this.citation(data, length);
      case "year":
        return data.year || "";
      case "title":
        return data.title || "";
      case "shortTitle":
        return this.shortTitle(data);
      case "publication":
        return data.publication || "";
    }
    return "";
  },

  /**
   * The label of a tab as pieces: [{ text, sep }], where sep marks a
   * separator between parts (shown in bold). Returns null for “As in
   * Zotero”; zoteroTitle is the fallback when the parts are empty.
   */
  pieces(data, zoteroTitle, settings) {
    const s = settings || {};
    if (!data || s.titleFormat === "zotero") {
      return null;
    }
    if (s.titleFormat === "citation") {
      return [{ text: this.citation(data, s.citationLength), sep: false }];
    }
    const sep = this.SEPARATORS[s.titleSeparator] || this.SEPARATORS.dot;
    const parts = (s.titleParts || []).map(k => this.part(data, k)).filter(Boolean);
    if (!parts.length) {
      return null;
    }
    const out = [];
    parts.forEach((p, i) => {
      if (i) {
        out.push({ text: sep, sep: true });
      }
      out.push({ text: p, sep: false });
    });
    return out;
  },

  /** One line of the tooltip: parts joined with the separator of the labels (T10). */
  tooltipLine(data, parts, settings) {
    const s = settings || {};
    const sep = this.SEPARATORS[s.titleSeparator] || this.SEPARATORS.dot;
    return (parts || []).map(k => this.part(data, k, s.tooltipAuthors || "long")).filter(Boolean).join(sep);
  },

  /** The label as plain text. */
  format(data, zoteroTitle, settings) {
    const pieces = this.pieces(data, zoteroTitle, settings);
    return pieces ? pieces.map(p => p.text).join("") : (zoteroTitle || (data && data.title) || "");
  },

  /** Write the pieces into el: separators in a bold span. */
  fill(el, pieces) {
    const doc = el.ownerDocument;
    el.textContent = "";
    for (const p of pieces) {
      if (p.sep) {
        const b = doc.createElementNS("http://www.w3.org/1999/xhtml", "span");
        b.className = "btabs-sepchar";
        b.textContent = p.text;
        el.append(b);
      }
      else {
        el.append(doc.createTextNode(p.text));
      }
    }
  },
};
