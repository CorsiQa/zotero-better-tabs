/* Better Tabs – menus (roadmap F2, G1)
 *
 * 1. Entries in Zotero's context menu of a tab (Zotero.MenuManager, target
 *    "main/tab"): new group with this tab, add to group ▸, remove from
 *    group, undo. Labels come from the plugin's own translations and are set
 *    when the menu opens, so the language setting of the plugin applies.
 * The entries act on all marked tabs (Ctrl/Cmd+click) if the tab is one
 * of them. The menu of a group tab is the panel in group-panel.js.
 * 2. In Zotero's menu “View”, below “Show Tabs Menu”: the action menu of
 *    the button with the open tabs and the settings of Better Tabs.
 */

/* global BetterTabs */

BetterTabs.Menus = {
  menuID: null,

  get SB() {
    return BetterTabs;
  },

  init() {
    const SB = this.SB;
    const S = k => this.SB.S(k);
    const item = (labelKey, visible, command) => ({
      menuType: "menuitem",
      onShowing: (ev, ctx) => {
        const tab = this.tabOf(ctx);
        const show = !!tab && visible(tab, ctx);
        ctx.setVisible(show);
        if (show) {
          ctx.menuElem.setAttribute("label", typeof labelKey === "function" ? labelKey(tab) : S(labelKey));
        }
      },
      onCommand: (ev, ctx) => {
        const tab = this.tabOf(ctx);
        if (tab) {
          command(tab, ctx);
        }
      },
    });
    const G = this.SB.Groups;
    this.menuID = this.SB.TabsAPI.registerMenu({
      menuID: "better-tabs-tab",
      pluginID: this.SB.id,
      target: "main/tab",
      menus: [
        { menuType: "separator", onShowing: (ev, ctx) => ctx.setVisible(!!this.tabOf(ctx)) },
        item(tab => S(tab.keys.every(k => G.isPinnedKey(k)) ? "menuUnpinTab" : "menuPinTab"),
          () => SB.setting("pinEnabled"), tab => G.setPinnedTabs(tab.keys, !tab.keys.every(k => G.isPinnedKey(k)))),
        item(tab => (tab.keys.length > 1 ? SB.S("menuNewGroupN", { n: tab.keys.length })
          : S(G.groupOfKey(tab.key) ? "menuMoveToNewGroup" : "menuNewGroup")), () => SB.setting("groupsEnabled"), tab => this.newGroup(tab)),
        {
          menuType: "submenu",
          onShowing: (ev, ctx) => {
            const tab = this.tabOf(ctx);
            const others = tab && SB.setting("groupsEnabled") ? G.data.groups.filter(g => !tab.keys.every(k => g.members.includes(k))) : [];
            ctx.setVisible(others.length > 0);
            if (others.length) {
              ctx.menuElem.setAttribute("label", S("menuAddToGroup"));
              this.fillGroupList(ctx.menuElem, others, tab);
            }
          },
          menus: [item("menuNewGroupDots", () => SB.setting("groupsEnabled"), tab => this.newGroup(tab))],
        },
        item("menuRemoveFromGroup", tab => tab.keys.some(k => G.groupOfKey(k)), tab => G.remove(tab.keys)),
        item(tab => SB.S("menuCloseMarked", { n: tab.keys.length }), tab => tab.keys.length > 1, tab => this.closeMarked(tab)),
        item(() => G.undoLabel(), () => G.canUndo(), tab => G.undo(tab.win)),
        // H2: choose the part of the document that the preview on hover shows
        { menuType: "separator", onShowing: (ev, ctx) => ctx.setVisible(this.previewable(this.tabOf(ctx))) },
        item("menuSetPreview", tab => this.previewable(tab), tab => SB.PreviewPicker.start(tab.bar, tab)),
        item("menuResetPreview", tab => this.previewable(tab) && this.hasCustomPreview(tab), tab => SB.Previews.resetCustom(tab.itemID)),
      ],
    });
    if (this.menuID) {
      this.SB.log("tab menu registered");
    }
  },

  shutdown() {
    if (this.menuID) {
      this.SB.TabsAPI.unregisterMenu(this.menuID);
      this.menuID = null;
    }
    for (const win of this.SB.TabsAPI.mainWindows()) {
      this.detachView(win);
    }
  },

  /**
   * Zotero's menu “View”: below “Show Tabs Menu” the action menu of the
   * button with the open tabs (one line, opening a submenu) and the
   * settings of Better Tabs. Labels follow the language of the plugin.
   */
  attachView(win) {
    const doc = win.document;
    const popup = doc.getElementById("menu_viewPopup");
    if (!popup || doc.getElementById("btabs-view-actions")) {
      return;
    }
    const SB = this.SB;
    const menu = doc.createXULElement("menu");
    menu.id = "btabs-view-actions";
    const sub = doc.createXULElement("menupopup");
    sub.id = "btabs-view-actions-popup";
    menu.append(sub);
    sub.addEventListener("popupshowing", (e) => {
      if (e.target !== sub) {
        return;
      }
      sub.replaceChildren();
      const bar = SB.TabBars.bars.get(win);
      if (!bar || !bar.overview) {
        const mi = doc.createXULElement("menuitem");
        mi.setAttribute("label", SB.S("viewActionsOff"));
        mi.setAttribute("disabled", "true");
        sub.append(mi);
        return;
      }
      try {
        bar.overview.fillActionMenu(sub);
      }
      catch (err) {
        SB.logError(err);
      }
    });
    const prefs = doc.createXULElement("menuitem");
    prefs.id = "btabs-view-prefs";
    prefs.addEventListener("command", () => SB.openPrefs());
    const label = () => {
      menu.setAttribute("label", SB.S("viewActions"));
      prefs.setAttribute("label", SB.S("viewSettings"));
    };
    label();
    const onShowing = (e) => {
      if (e.target === popup) {
        label();
      }
    };
    popup.addEventListener("popupshowing", onShowing);
    const after = doc.getElementById("show-tabs-menu");
    if (after && after.parentNode === popup) {
      after.after(menu, prefs);
    }
    else {
      popup.append(doc.createXULElement("menuseparator"), menu, prefs);
      menu.btabsSep = menu.previousSibling;
    }
    menu.btabsCleanup = () => popup.removeEventListener("popupshowing", onShowing);
  },

  detachView(win) {
    const doc = win && win.document;
    const menu = doc && doc.getElementById("btabs-view-actions");
    if (!menu) {
      return;
    }
    menu.btabsCleanup && menu.btabsCleanup();
    menu.btabsSep && menu.btabsSep.remove();
    menu.remove();
    doc.getElementById("btabs-view-prefs")?.remove();
  },

  /** A PDF tab while the preview on hover is on. */
  previewable(tab) {
    return !!tab && this.SB.setting("hoverPreview") && !!this.SB.DocumentAPI.pdfItem(tab.itemID) && tab.keys.length <= 1;
  },

  /** Whether the tab's document has a part chosen by hand (from the index in memory). */
  hasCustomPreview(tab) {
    const idx = this.SB.Previews._index;
    return !!(idx && idx.items[tab.key] && idx.items[tab.key].custom);
  },

  /** The tab of a menu context, if the menu entries of Better Tabs apply to it. */
  tabOf(ctx) {
    const SB = this.SB;
    const win = ctx.menuElem && ctx.menuElem.ownerGlobal;
    if (!win || !SB.TabBars.bars.has(win)) {
      return null;
    }
    const tab = SB.TabsAPI.tabsForBar(win).find(t => t.id === ctx.tabID);
    if (!tab || tab.library) {
      return null;
    }
    const key = SB.Groups.keyOf(tab.itemID);
    if (!key) {
      return null;
    }
    const bar = SB.TabBars.bars.get(win);
    return Object.assign({ key, win, bar, keys: bar.keysFor(tab.id) }, tab);
  },

  /** New group with the tab (or the marked tabs); the name field opens at once. */
  newGroup(tab) {
    const g = this.SB.Groups.create(tab.keys);
    tab.bar.marked.clear();
    if (g) {
      tab.win.setTimeout(() => this.SB.GroupPanel.open(tab.bar, g.id), 50);
    }
  },

  closeMarked(tab) {
    const ids = tab.bar.markedIDs();
    tab.bar.marked.clear();
    this.SB.TabsAPI.close(tab.win, ids);
  },

  /** Entries for the groups at the top of the submenu “Add to Group”. */
  fillGroupList(menuElem, groups, tab) {
    const popup = menuElem.querySelector(":scope > menupopup");
    if (!popup) {
      return;
    }
    for (const old of popup.querySelectorAll(":scope > .btabs-dyn")) {
      old.remove();
    }
    const doc = menuElem.ownerDocument;
    const first = popup.firstChild;
    for (const g of groups) {
      const mi = doc.createXULElement("menuitem");
      mi.className = "btabs-dyn menuitem-iconic";
      mi.setAttribute("label", this.SB.Groups.displayName(g));
      mi.setAttribute("image", this.dot(this.SB.Groups.colorOf(g)));
      mi.addEventListener("command", () => {
        this.SB.Groups.add(g.id, tab.keys);
        tab.bar.marked.clear();
      });
      popup.insertBefore(mi, first);
    }
    const sep = doc.createXULElement("menuseparator");
    sep.className = "btabs-dyn";
    popup.insertBefore(sep, first);
  },

  /** A round color dot as image of a menu entry. */
  dot(color) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"><rect x="2.5" y="2.5" width="11" height="11" rx="3" fill="${color}" stroke="rgba(0,0,0,.18)"/></svg>`;
    return "data:image/svg+xml," + encodeURIComponent(svg);
  },
};
