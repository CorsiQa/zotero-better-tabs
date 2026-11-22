/* Better Tabs – menus (roadmap F2, G1)
 *
 * 1. Entries in Zotero's context menu of a tab (Zotero.MenuManager, target
 *    "main/tab"): new group with this tab, add to group ▸, remove from
 *    group, undo. Labels come from the plugin's own translations and are set
 *    when the menu opens, so the language setting of the plugin applies.
 * 2. The context menu of a group tab, built here as a XUL menu in Zotero's
 *    style. The panel with the name field and the color bar follows in G2.
 */

/* global Zotero, Services, BetterTabs */

BetterTabs.Menus = {
  menuID: null,

  get SB() {
    return BetterTabs;
  },

  init() {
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
        item(tab => S(G.groupOfKey(tab.key) ? "menuMoveToNewGroup" : "menuNewGroup"), () => true, tab => this.newGroup(tab)),
        {
          menuType: "submenu",
          onShowing: (ev, ctx) => {
            const tab = this.tabOf(ctx);
            const others = tab ? G.data.groups.filter(g => !g.members.includes(tab.key)) : [];
            ctx.setVisible(others.length > 0);
            if (others.length) {
              ctx.menuElem.setAttribute("label", S("menuAddToGroup"));
              this.fillGroupList(ctx.menuElem, others, tab);
            }
          },
          menus: [item("menuNewGroupDots", () => true, tab => this.newGroup(tab))],
        },
        item("menuRemoveFromGroup", tab => !!G.groupOfKey(tab.key), tab => G.remove([tab.key])),
        item(() => G.undoLabel(), () => G.canUndo(), tab => G.undo(tab.win)),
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
  },

  /** The tab of a menu context, if the menu entries of Better Tabs apply to it. */
  tabOf(ctx) {
    const SB = this.SB;
    const win = ctx.menuElem && ctx.menuElem.ownerGlobal;
    if (!win || !SB.setting("groupsEnabled") || !SB.TabBars.bars.has(win)) {
      return null;
    }
    const tab = SB.TabsAPI.tabsForBar(win).find(t => t.id === ctx.tabID);
    if (!tab || tab.library) {
      return null;
    }
    const key = SB.Groups.keyOf(tab.itemID);
    return key ? Object.assign({ key, win }, tab) : null;
  },

  newGroup(tab) {
    this.SB.Groups.create([tab.key]);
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
      mi.setAttribute("label", g.name);
      mi.setAttribute("image", this.dot(this.SB.Groups.colorOf(g)));
      mi.addEventListener("command", () => this.SB.Groups.add(g.id, [tab.key]));
      popup.insertBefore(mi, first);
    }
    const sep = doc.createXULElement("menuseparator");
    sep.className = "btabs-dyn";
    popup.insertBefore(sep, first);
  },

  /** A round color dot as image of a menu entry. */
  dot(color) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"><circle cx="8" cy="8" r="5.5" fill="${color}" stroke="rgba(0,0,0,.25)"/></svg>`;
    return "data:image/svg+xml," + encodeURIComponent(svg);
  },

  // --- Context menu of a group tab ----------------------------------------------

  openGroupMenu(bar, groupID, screenX, screenY) {
    const SB = this.SB;
    const G = SB.Groups;
    const S = (k, a) => SB.S(k, a);
    const group = G.get(groupID);
    const doc = bar.doc;
    if (!group) {
      return;
    }
    const popup = doc.createXULElement("menupopup");
    popup.id = "btabs-group-menu";
    const add = (label, command, { image, disabled } = {}) => {
      const mi = doc.createXULElement("menuitem");
      mi.setAttribute("label", label);
      if (image) {
        mi.className = "menuitem-iconic";
        mi.setAttribute("image", image);
      }
      if (disabled) {
        mi.setAttribute("disabled", "true");
      }
      mi.addEventListener("command", command);
      popup.append(mi);
      return mi;
    };
    const sep = () => popup.append(doc.createXULElement("menuseparator"));

    add(S(group.collapsed ? "menuExpand" : "menuCollapse"), () => bar.toggleGroup(groupID));
    add(S("menuRename"), () => this.rename(bar.win, group));
    // Colors of the palette; the color bar with “Customize…” follows in G2
    const colorMenu = doc.createXULElement("menu");
    colorMenu.setAttribute("label", S("menuColor"));
    const colorPopup = doc.createXULElement("menupopup");
    const pal = SB.palette(SB.setting("groupPalette"));
    pal.colors.forEach((c, i) => {
      const mi = doc.createXULElement("menuitem");
      mi.className = "menuitem-iconic";
      mi.setAttribute("label", SB.S("colorN", { n: i + 1 }));
      mi.setAttribute("image", this.dot(c));
      mi.setAttribute("type", "radio");
      if (group.color === i) {
        mi.setAttribute("checked", "true");
      }
      mi.addEventListener("command", () => G.setColor(groupID, i));
      colorPopup.append(mi);
    });
    colorMenu.append(colorPopup);
    popup.append(colorMenu);
    sep();
    add(S("menuUngroup"), () => G.ungroup(groupID));
    add(S("menuCloseGroup"), () => bar.closeGroup(groupID));
    if (G.canUndo()) {
      sep();
      add(G.undoLabel(), () => G.undo(bar.win));
    }
    const set = doc.getElementById("mainPopupSet") || doc.documentElement;
    set.append(popup);
    popup.addEventListener("popuphidden", (e) => {
      if (e.target === popup) {
        popup.remove();
      }
    });
    popup.openPopupAtScreen(screenX, screenY, true);
  },

  rename(win, group) {
    const value = { value: group.name };
    const ok = Services.prompt.prompt(win, this.SB.S("renameTitle"), this.SB.S("renameText"), value, null, {});
    if (ok) {
      this.SB.Groups.rename(group.id, value.value);
    }
  },
};
