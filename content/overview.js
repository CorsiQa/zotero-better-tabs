/* Better Tabs – button with the open tabs and its list (roadmap O1, O2)
 *
 * A button in the style of Zotero's tabs with the number of open documents
 * and a hint of a menu. It opens a list of all tabs in their order, with
 * the groups as headings, and a search field (as in Zotero's “List All
 * Tabs”, which it replaces by default; Zotero's shortcut for that list
 * opens this one). Tabs can be marked with Ctrl/Cmd or Shift and then put
 * into a new or an existing group, or closed together.
 */

/* global Zotero, BetterTabs */

BetterTabs.Overview = class {
  constructor(bar) {
    this.bar = bar;
    this.SB = BetterTabs;
    this.panel = null;
    this.query = "";
    this.active = -1;
  }

  static get CSS() {
    return `
.btabs-ov { appearance: none; -moz-appearance: none; flex: none; display: inline-flex; align-items: center; justify-content: center; gap: 4px;
  box-sizing: border-box; height: var(--btabs-h); min-width: var(--btabs-h); margin: 0 2px; padding: 0 7px; border: 0; border-radius: 5px;
  font: inherit; font-weight: 400; line-height: 1; font-variant-numeric: tabular-nums; color: var(--fill-secondary);
  background: var(--material-button); box-shadow: 0 0 0 .5px rgba(0,0,0,.05), 0 .5px 2.5px rgba(0,0,0,.3); -moz-window-dragging: no-drag; }
.btabs-ov:hover { background: color-mix(in srgb, var(--material-button) 92%, var(--fill-primary)); }
.btabs-ov:active, .btabs-ov.btabs-open { background: var(--fill-quinary); box-shadow: none; }
.btabs-ov:focus-visible { outline: var(--focus-border, 2px solid var(--accent-blue)); outline-offset: 1px; }
.btabs-ov .btabs-ov-count { display: block; min-width: 1ch; text-align: center; }
.btabs-ov svg { display: block; flex: none; }
.btabs-ov-start { margin-inline-end: 6px; }
/* The list, in the style of Zotero's “List All Tabs” */
.btabs-ovp { position: fixed; z-index: 2147483645; box-sizing: border-box; display: flex; flex-direction: column; gap: 6px; width: 350px; padding: 8px;
  max-height: min(70vh, 600px); border-radius: 8px; overflow: hidden; font: menu; color: var(--fill-primary, MenuText);
  background-color: Canvas; background-image: linear-gradient(var(--material-sidepane, Canvas), var(--material-sidepane, Canvas));
  border: var(--material-border-quarternary, 1px solid rgba(127,127,127,.35)); box-shadow: 0 8px 24px rgba(0,0,0,.24); -moz-window-dragging: no-drag; }
/* Search field: magnifier and text inside one rounded frame; the text field itself has no look of its
   own (no-native, no border, no background), so it blends into the frame as the name field of a group tab.
   The frame shows the focus ring in Zotero's focus color. */
.btabs-ovp-search { flex: none; display: flex; align-items: center; gap: 5px; box-sizing: border-box; height: 26px; margin: 0; padding: 0 8px 0 7px;
  border-radius: 5px; border: 0; cursor: text; color: var(--fill-primary, FieldText);
  background: var(--material-background, Field); box-shadow: 0 0 0 1px var(--fill-quarternary, rgba(0,0,0,.2)); }
.btabs-ovp-search:focus-within { box-shadow: 0 0 0 1.5px var(--color-focus-border, var(--accent-blue, #4072e5)); }
.btabs-ovp-search > svg { flex: none; display: block; color: var(--fill-secondary, GrayText); }
#btabs-ov-filter, #btabs-ov-filter:focus, #btabs-ov-filter:focus-visible, #btabs-ov-filter:hover {
  -moz-appearance: none !important; appearance: none !important; flex: 1; min-width: 0; height: 100%; box-sizing: border-box;
  margin: 0 !important; padding: 0 !important; border: 0 !important; border-radius: 0 !important; outline: none !important; box-shadow: none !important;
  background: transparent !important; color: inherit; font: inherit; }
#btabs-ov-filter::placeholder { color: var(--fill-secondary, GrayText); opacity: 1; }
.btabs-ovp-hits { flex: none; pointer-events: none; color: var(--fill-secondary, GrayText); font-size: .9em; font-variant-numeric: tabular-nums; }
.btabs-ovp-list { flex: 1; overflow-y: auto; scrollbar-width: thin; }
.btabs-ovp-row { position: relative; display: flex; align-items: center; gap: 6px; min-height: 22px; padding: 2px 24px 2px 8px; border-radius: 5px; cursor: default; }
.btabs-ovp-row:hover, .btabs-ovp-row.btabs-active { background: var(--fill-quinary, rgba(0,0,0,.07)); }
.btabs-ovp-row:active { background: var(--fill-quarternary, rgba(0,0,0,.12)); }
.btabs-ovp-row.btabs-marked { background: color-mix(in srgb, var(--btabs-accent) 16%, transparent); }
.btabs-ovp-row.btabs-cur .btabs-ovp-title { font-weight: 600; }
.btabs-ovp-row.btabs-member { margin-inline-start: 12px; }
.btabs-ovp-row.btabs-member::after { content: ""; position: absolute; inset-inline-start: -7px; top: 2px; bottom: 2px; width: 2px; border-radius: 1px; background: var(--g); }
.btabs-ovp-row .tab-icon, .btabs-ovp-row > svg { flex: none; }
.btabs-ovp-text { flex: 1; min-width: 0; display: flex; align-items: baseline; gap: 6px; }
.btabs-ovp-title { flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.btabs-ovp-meta { flex: 1 1 0; min-width: 3em; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--fill-secondary, GrayText); font-size: .92em; }
.btabs-ovp-close { position: absolute; inset-inline-end: 4px; top: 50%; margin-top: -8px; width: 16px; height: 16px; border-radius: 3px; display: none;
  align-items: center; justify-content: center; color: var(--fill-secondary); }
.btabs-ovp-row:hover .btabs-ovp-close { display: flex; }
.btabs-ovp-close:hover { background: var(--fill-quarternary, rgba(0,0,0,.15)); color: var(--fill-primary); }
.btabs-ovp-group { display: flex; align-items: center; gap: 6px; min-height: 22px; margin-top: 4px; padding: 2px 8px; border-radius: 5px; font-weight: 600; cursor: default; }
.btabs-ovp-group:hover, .btabs-ovp-group.btabs-active { background: var(--fill-quinary, rgba(0,0,0,.07)); }
.btabs-ovp-dot { flex: none; width: 9px; height: 9px; border-radius: 2.5px; background: var(--g); }
.btabs-ovp-gname { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.btabs-ovp-gcount { color: var(--fill-secondary, GrayText); font-weight: 400; font-variant-numeric: tabular-nums; }
.btabs-ovp-chev { flex: none; color: var(--fill-secondary, GrayText); transition: transform .12s ease-out; }
.btabs-ovp-group.btabs-collapsed .btabs-ovp-chev { transform: rotate(-90deg); }
.btabs-ovp-empty { padding: 12px; color: var(--fill-secondary, GrayText); text-align: center; }
.btabs-ovp-foot { flex: none; display: flex; align-items: center; gap: 5px; padding-top: 6px; border-top: 1px solid var(--fill-quinary, rgba(0,0,0,.1)); }
.btabs-ovp-foot .btabs-ovp-sel { flex: 1; color: var(--fill-secondary, GrayText); font-size: .92em; }
.btabs-ovp-btn { appearance: none; -moz-appearance: none; margin: 0; padding: 1px 8px; min-height: 20px; font: inherit; color: inherit; border-radius: 4px;
  border: 1px solid var(--fill-quarternary, rgba(0,0,0,.25)); background: var(--material-button, ButtonFace); }
.btabs-ovp-btn:hover { background: var(--fill-quinary, rgba(0,0,0,.07)); }
`;
  }

  /** The button with the number of open documents. */
  button() {
    const b = this.bar.h("button", "btabs-ov");
    const S = (k, a) => this.SB.S(k, a);
    b.title = S("ovTip");
    b.setAttribute("aria-haspopup", "true");
    this.count = this.bar.h("span", "btabs-ov-count");
    b.append(this.count, this.SB.Icons.make(this.bar.doc, "chevron", 8));
    b.addEventListener("mousedown", e => e.stopPropagation());
    b.addEventListener("click", () => this.toggle());
    b.addEventListener("dblclick", e => e.preventDefault());
    this.btn = b;
    this.updateCount();
    return b;
  }

  updateCount() {
    if (!this.count) {
      return;
    }
    const n = this.bar.API.tabsForBar(this.bar.win).filter(t => !t.library).length;
    // A small joke for very many tabs
    this.count.textContent = n > 50 ? "xD" : String(n);
    this.btn.setAttribute("aria-label", this.SB.S("ovTip") + " (" + n + ")");
  }

  get isOpen() {
    return !!this.panel;
  }

  toggle() {
    if (this.panel) {
      this.close();
    }
    else {
      this.open();
    }
  }

  open() {
    const bar = this.bar;
    const SB = this.SB;
    if (this.panel) {
      this.search.focus();
      return;
    }
    bar.hideTip();
    SB.GroupPanel.close(true);
    const h = (tag, cls) => bar.h(tag, cls);
    const panel = h("div", "btabs-ovp");
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", SB.S("ovTip"));
    const box = h("label", "btabs-ovp-search");
    this.search = h("input");
    this.search.id = "btabs-ov-filter";
    this.search.type = "text";
    this.search.spellcheck = false;
    this.search.setAttribute("no-native", "true"); // without Zotero's input style on Windows
    this.search.placeholder = SB.S("ovSearch");
    this.search.value = "";
    this.query = "";
    this.hits = h("span", "btabs-ovp-hits");
    const loupe = SB.Icons.make(bar.doc, "search", 14);
    box.append(loupe, this.search, this.hits);
    this.list = h("div", "btabs-ovp-list");
    this.list.setAttribute("role", "listbox");
    this.list.setAttribute("aria-multiselectable", "true");
    this.foot = h("div", "btabs-ovp-foot");
    panel.append(box, this.list, this.foot);
    this.panel = panel;
    bar.bar.append(panel);
    this.btn && this.btn.classList.add("btabs-open");

    this.search.addEventListener("input", () => {
      this.query = this.search.value.trim().toLowerCase();
      this.active = -1;
      this.renderList();
    });
    panel.addEventListener("keydown", e => this.onKey(e));
    this.renderList();
    this.position();
    this.search.focus();

    const onDown = (e) => {
      if (!panel.contains(e.target) && !(this.btn && this.btn.contains(e.target))) {
        this.close();
      }
    };
    const onResize = () => this.close();
    bar.doc.addEventListener("mousedown", onDown, true);
    bar.win.addEventListener("resize", onResize);
    this.cleanup = () => {
      bar.doc.removeEventListener("mousedown", onDown, true);
      bar.win.removeEventListener("resize", onResize);
    };
  }

  close() {
    if (!this.panel) {
      return;
    }
    this.cleanup && this.cleanup();
    this.cleanup = null;
    this.panel.remove();
    this.panel = null;
    this.btn && this.btn.classList.remove("btabs-open");
  }

  position() {
    const p = this.panel;
    const win = this.bar.win;
    const anchor = (this.btn && this.btn.isConnected ? this.btn : this.bar.bar).getBoundingClientRect();
    const w = p.offsetWidth || 400;
    let left = this.SB.setting("overviewPosition") === "start" ? anchor.left : anchor.right - w;
    left = Math.max(4, Math.min(left, win.innerWidth - w - 4));
    p.style.left = left + "px";
    p.style.top = (anchor.bottom + 6) + "px";
  }

  /** Text that the search compares with: title, label, authors, year, publication, group. */
  haystack(t, group) {
    const d = this.bar.itemData(t);
    const parts = [t.title, group ? group.name : ""];
    if (d) {
      parts.push(this.SB.Titles.authors(d, "long"), d.year, d.publication, d.shortTitle);
    }
    return parts.filter(Boolean).join(" ").toLowerCase();
  }

  matches(t, group) {
    if (!this.query) {
      return true;
    }
    const hay = this.haystack(t, group);
    return this.query.split(/\s+/).every(w => hay.includes(w));
  }

  /** Rows in the order of the tab bar, with group headings; the list is rebuilt after every change. */
  renderList() {
    if (!this.panel) {
      return;
    }
    const bar = this.bar;
    const SB = this.SB;
    const G = SB.Groups;
    const S = (k, a) => SB.S(k, a);
    const h = (tag, cls) => bar.h(tag, cls);
    const tabs = bar.API.tabsForBar(bar.win);
    const groupsOn = SB.setting("groupsEnabled");
    this.rows = [];
    const out = [];
    let lastGroup = null;
    let shown = 0;
    const docs = tabs.filter(t => !t.library);
    for (const t of tabs) {
      const g = !t.library && groupsOn ? G.groupOfKey(G.keyOf(t.itemID)) : null;
      if (!this.matches(t, g)) {
        continue;
      }
      if (g && (!lastGroup || lastGroup.id !== g.id)) {
        const members = docs.filter(x => G.groupOfKey(G.keyOf(x.itemID)) === g);
        const head = h("div", "btabs-ovp-group" + (g.collapsed ? " btabs-collapsed" : ""));
        head.style.setProperty("--g", G.colorOf(g));
        const dot = h("span", "btabs-ovp-dot");
        const name = h("span", "btabs-ovp-gname");
        name.textContent = g.name;
        const count = h("span", "btabs-ovp-gcount");
        count.textContent = String(members.length);
        head.append(SB.Icons.make(bar.doc, "chevron", 8), dot, name, count);
        head.firstChild.classList.add("btabs-ovp-chev");
        head.title = S(g.collapsed ? "menuExpand" : "menuCollapse");
        head.addEventListener("click", (e) => {
          if (e.ctrlKey || e.metaKey || e.shiftKey) {
            this.markMany(members.map(m => m.id), true);
            return;
          }
          bar.toggleGroup(g.id);
          this.bar.win.setTimeout(() => this.renderList(), 260);
        });
        this.rows.push({ el: head, group: g });
        out.push(head);
      }
      lastGroup = g;
      shown += t.library ? 0 : 1;
      const row = h("div", "btabs-ovp-row" + (t.selected ? " btabs-cur" : "") + (g ? " btabs-member" : "")
        + (bar.marked.has(t.id) ? " btabs-marked" : ""));
      row.setAttribute("role", "option");
      row.setAttribute("aria-selected", bar.marked.has(t.id) ? "true" : "false");
      if (g) {
        row.style.setProperty("--g", G.colorOf(g));
      }
      let icon;
      if (t.library) {
        icon = bar.cssIcon(t.icon || "library", "tab-icon");
      }
      else if (t.isItemType) {
        icon = bar.cssIcon("item-type", "tab-icon");
        icon.dataset.itemType = t.icon;
      }
      else {
        icon = bar.cssIcon(t.icon || "document", "tab-icon");
      }
      const text = h("div", "btabs-ovp-text");
      const title = h("span", "btabs-ovp-title");
      title.textContent = t.library ? (bar.libPath || [t.title]).join(" › ") : t.title;
      text.append(title);
      const d = t.library ? null : bar.itemData(t);
      if (d) {
        const meta = [SB.Titles.authors(d, "short"), d.year, d.publication].filter(Boolean).join(" · ");
        if (meta) {
          const m = h("span", "btabs-ovp-meta");
          m.textContent = meta;
          text.append(m);
        }
      }
      row.append(icon, text);
      if (!t.library) {
        const close = h("span", "btabs-ovp-close");
        close.title = S("ovCloseTab");
        close.append(SB.Icons.make(bar.doc, "close", 14));
        close.addEventListener("click", (e) => {
          e.stopPropagation();
          bar.API.close(bar.win, t.id);
          this.bar.win.setTimeout(() => this.renderList(), 50);
        });
        row.append(close);
      }
      row.addEventListener("click", e => this.onRowClick(e, t));
      this.rows.push({ el: row, tab: t });
      out.push(row);
    }
    if (!out.length) {
      const empty = h("div", "btabs-ovp-empty");
      empty.textContent = S("ovNoMatch");
      out.push(empty);
    }
    this.list.replaceChildren(...out);
    this.hits.textContent = this.query ? S("ovHits", { n: shown, total: docs.length }) : "";
    if (this.active >= this.rows.length) {
      this.active = this.rows.length - 1;
    }
    this.markActive();
    this.renderFoot();
  }

  renderFoot() {
    const bar = this.bar;
    const SB = this.SB;
    const S = (k, a) => SB.S(k, a);
    const h = (tag, cls) => bar.h(tag, cls);
    const n = bar.marked.size;
    this.foot.replaceChildren();
    if (!n) {
      const hint = h("span", "btabs-ovp-sel");
      hint.textContent = S("ovHint");
      this.foot.append(hint);
      return;
    }
    const sel = h("span", "btabs-ovp-sel");
    sel.textContent = S("ovMarked", { n });
    const btn = (label, fn) => {
      const b = h("button", "btabs-ovp-btn");
      b.textContent = label;
      b.addEventListener("click", fn);
      return b;
    };
    this.foot.append(sel);
    if (SB.setting("groupsEnabled")) {
      this.foot.append(btn(S("ovNewGroup"), () => {
        const g = bar.groupMarked();
        this.close();
        g && SB.GroupPanel.open(bar, g.id);
      }));
      if (SB.Groups.data.groups.length) {
        const add = btn(S("ovAddToGroup") + " ▾", (e) => {
          this.groupMenu(e.currentTarget);
        });
        this.foot.append(add);
      }
    }
    this.foot.append(btn(S("ovCloseMarked"), () => {
      const ids = [...bar.marked];
      bar.clearMarks();
      bar.API.close(bar.win, ids);
      this.bar.win.setTimeout(() => this.renderList(), 50);
    }));
  }

  /** Menu with the groups for “Add to Group”. */
  groupMenu(anchor) {
    const bar = this.bar;
    const SB = this.SB;
    const doc = bar.doc;
    const popup = doc.createXULElement("menupopup");
    for (const g of SB.Groups.data.groups) {
      const mi = doc.createXULElement("menuitem");
      mi.className = "menuitem-iconic";
      mi.setAttribute("label", g.name);
      mi.setAttribute("image", SB.Menus.dot(SB.Groups.colorOf(g)));
      mi.addEventListener("command", () => {
        SB.Groups.placeMany(bar.markedKeys(), g.id);
        bar.clearMarks();
        this.renderList();
      });
      popup.append(mi);
    }
    (doc.getElementById("mainPopupSet") || doc.documentElement).append(popup);
    popup.addEventListener("popuphidden", (e) => {
      if (e.target === popup) {
        popup.remove();
      }
    });
    popup.openPopup(anchor, "before_start", 0, -2, false, false);
  }

  onRowClick(e, t) {
    const bar = this.bar;
    const accel = Zotero.isMac ? e.metaKey : e.ctrlKey;
    if (!t.library && (accel || e.shiftKey)) {
      if (e.shiftKey && this.anchorID) {
        const ids = this.rows.filter(r => r.tab && !r.tab.library).map(r => r.tab.id);
        const a = ids.indexOf(this.anchorID);
        const b = ids.indexOf(t.id);
        if (a >= 0 && b >= 0) {
          this.markMany(ids.slice(Math.min(a, b), Math.max(a, b) + 1), true);
          return;
        }
      }
      bar.toggleMark(t.id);
      this.anchorID = t.id;
      this.renderList();
      return;
    }
    bar.clearMarks();
    this.close();
    bar.API.select(bar.win, t.id);
  }

  markMany(ids, on) {
    for (const id of ids) {
      if (on) {
        this.bar.marked.add(id);
      }
      else {
        this.bar.marked.delete(id);
      }
    }
    this.bar.render();
    this.renderList();
  }

  markActive() {
    (this.rows || []).forEach((r, i) => r.el.classList.toggle("btabs-active", i === this.active));
    const r = this.rows && this.rows[this.active];
    r && r.el.scrollIntoView({ block: "nearest" });
  }

  onKey(e) {
    const rows = this.rows || [];
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      if (this.search.value) {
        this.search.value = "";
        this.query = "";
        this.renderList();
      }
      else {
        this.close();
        this.SB.TabsAPI.refocus(this.bar.win);
      }
      return;
    }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!rows.length) {
        return;
      }
      const d = e.key === "ArrowDown" ? 1 : -1;
      this.active = this.active < 0 ? (d > 0 ? 0 : rows.length - 1) : (this.active + d + rows.length) % rows.length;
      this.markActive();
      return;
    }
    if (e.key === "Enter") {
      e.preventDefault();
      const r = rows[this.active >= 0 ? this.active : 0];
      if (!r) {
        return;
      }
      if (r.group) {
        this.bar.toggleGroup(r.group.id);
        this.bar.win.setTimeout(() => this.renderList(), 260);
      }
      else {
        this.onRowClick({ ctrlKey: e.ctrlKey, metaKey: e.metaKey, shiftKey: e.shiftKey }, r.tab);
      }
      return;
    }
    if (e.key === " " && e.target !== this.search && this.active >= 0) {
      e.preventDefault();
      const r = rows[this.active];
      if (r && r.tab && !r.tab.library) {
        this.bar.toggleMark(r.tab.id);
        this.renderList();
      }
      return;
    }
    // Ctrl/Cmd+F: back to the search field (as in Zotero's list)
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "f") {
      e.preventDefault();
      this.search.focus();
      this.search.select();
    }
  }
};
