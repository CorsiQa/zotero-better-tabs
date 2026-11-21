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

  /** Authors after APA 7: “A”, “A & B” (“A and B” in the narrative form), “A et al.”. */
  authors(data, narrative) {
    const names = (data.creators || []).map(c => c.lastName || c.name).filter(Boolean);
    if (!names.length) {
      return "";
    }
    if (names.length === 1) {
      return names[0];
    }
    if (names.length === 2) {
      return names[0] + (narrative ? " " + this.SB.S("citeAnd") + " " : " & ") + names[1];
    }
    return names[0] + " " + this.SB.S("citeEtAl");
  },

  citation(data, form) {
    const a = this.authors(data, form === "narrative") || this.shortTitle(data);
    const y = data.year || this.SB.S("citeNoDate");
    return form === "narrative" ? a + " (" + y + ")" : "(" + a + ", " + y + ")";
  },

  shortTitle(data) {
    if (data.shortTitle) {
      return data.shortTitle;
    }
    const t = String(data.title || "");
    const cut = t.split(/[:.?!]/)[0];
    return cut.length > 60 ? cut.slice(0, 60).replace(/\s+\S*$/, "") + "…" : cut;
  },

  part(data, key) {
    switch (key) {
      case "author":
        return this.authors(data, false);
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
   * The label of a tab. zoteroTitle is the title Zotero shows (used for
   * “As in Zotero” and as a fallback when the parts are empty).
   */
  format(data, zoteroTitle, settings) {
    const s = settings || {};
    const fallback = zoteroTitle || (data && data.title) || "";
    if (!data || s.titleFormat === "zotero") {
      return fallback;
    }
    if (s.titleFormat === "citation") {
      return this.citation(data, s.citationForm);
    }
    const sep = this.SEPARATORS[s.titleSeparator] || this.SEPARATORS.dot;
    const text = (s.titleParts || []).map(k => this.part(data, k)).filter(Boolean).join(sep);
    return text || fallback;
  },
};
