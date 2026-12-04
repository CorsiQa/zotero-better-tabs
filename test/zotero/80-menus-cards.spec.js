/* The card “Menus” (every entry of Better Tabs in Zotero's menus can be
 * removed, separators go with their entries), the dot in the head of a card
 * with hidden changed settings, the preview on the page General, the widths
 * of “Flexible” in the explanation of the row Width, the context menu of a
 * saved group at the pointer and groups without a name. */

/* global describe, it, beforeEach, after, assert, Services */

import {
  SB, G, bar, win, reset, openDocs, waitFor, headNode, settle, runnerToFront,
} from "./helpers.js";

const S = (k, a) => SB().S(k, a);
const shown = el => !el.hidden && el.getAttribute("hidden") !== "true";

/** Zotero's settings window on the pane of Better Tabs, once its page is drawn. */
async function openSettings() {
  SB().openPrefs();
  const pw = await waitFor(() => {
    const w = Services.wm.getMostRecentWindow("zotero:pref");
    return w && w.document.readyState === "complete" ? w : null;
  }, "Zotero's settings window", 20000);
  const root = await waitFor(() => {
    const r = pw.document.getElementById("btabs-root");
    return r && r.hasAttribute("data-ready") && r.querySelector(".btabs-card") ? r : null;
  }, "the page of Better Tabs in the settings", 20000);
  return { pw, root, pane: SB().Prefs.current };
}

function closeSettings() {
  const w = Services.wm.getMostRecentWindow("zotero:pref");
  w && w.close();
}

/** Zotero's context menu of a tab, open; returns the popup and its visible children. */
async function tabMenu(id) {
  const doc = win().document;
  const before = new Set(doc.querySelectorAll("popupset > menupopup"));
  win().Zotero_Tabs._openMenu(20, 20, id);
  const popup = await waitFor(() => [...doc.querySelectorAll("popupset > menupopup")]
    .find(p => !before.has(p) && (p.state === "open" || p.state === "showing")), "the context menu of the tab");
  await settle();
  const visible = [...popup.children].filter(shown);
  return { popup, visible, labels: visible.map(el => el.getAttribute("label")).filter(Boolean) };
}

async function closeMenu(popup) {
  popup.hidePopup();
  await waitFor(() => !popup.isConnected || popup.state === "closed", "the menu to close", 3000).catch(() => {});
}

/** Neither two visible separators in a row nor one at the start or the end. */
function assertCleanSeparators(visible, what) {
  const kinds = visible.map(el => el.localName === "menuseparator");
  assert.isFalse(kinds[0], what + ": no separator at the start");
  assert.isFalse(kinds[kinds.length - 1], what + ": no separator at the end");
  for (let i = 1; i < kinds.length; i++) {
    assert.isFalse(kinds[i] && kinds[i - 1], what + ": no two separators in a row");
  }
}

const cardOf = (root, titleKey) => [...root.querySelectorAll(".btabs-card")].find(c => c.dataset.title === S(titleKey));

describe("Menus card, card dots and settings page", function () {
  this.timeout(60000);

  beforeEach(async function () {
    await reset();
  });

  after(async function () {
    closeSettings();
    await reset();
  });

  it("opens the context menu of a saved group in the tab overview at the pointer", async function () {
    await SB().Store.setSettings({ savedGroupsEnabled: true });
    const docs = await openDocs(2);
    const g = G().create([docs[0].key, docs[1].key], { name: "Kept" });
    G().saveGroup(g.id);
    const ov = bar().overview;
    // The list closes when its window loses the focus (the test runner keeps it): Zotero to the front, also after a
    // settings window of an earlier test has closed
    win().focus();
    await waitFor(() => win().document.hasFocus(), "Zotero's window in front", 5000).catch(() => {});
    await settle();
    ov.open();
    try {
      await waitFor(() => ov.panel && ov.panel.querySelector(".btabs-ovp-saved"), "the saved group in the list");
      await settle();
      assert.isOk(ov.panel, "the list stays open");
      const row = ov.panel.querySelector(".btabs-ovp-saved");
      const r = row.getBoundingClientRect();
      const x = Math.round(r.left + r.width * 0.6);
      const y = Math.round(r.top + r.height / 2);
      const ev = new (win().MouseEvent)("contextmenu", { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 2 });
      row.dispatchEvent(ev);
      assert.isTrue(ev.defaultPrevented, "the row took the right-click");
      const el = await waitFor(() => ov.menu && ov.menu.el && ov.menu.el.isConnected && ov.menu.el, "the context menu of the saved group");
      await settle();
      const m = el.getBoundingClientRect();
      const below = Math.abs(m.top - (y + 2)) <= 3;
      const above = Math.abs(m.bottom - y) <= 4;
      assert.isTrue(below || above, `at the pointer (menu ${Math.round(m.top)}–${Math.round(m.bottom)}, pointer ${y})`);
      const p = ov.panel.getBoundingClientRect();
      const left = Math.max(p.left + 6, Math.min(x, p.right - m.width - 6));
      assert.closeTo(m.left, left, 3, "beside the pointer, inside the list");
    }
    finally {
      ov.close();
      runnerToFront();
    }
  });

  it("removes single entries of the context menu of a tab, and their separator with the last one", async function () {
    if (!SB().TabsAPI.features.menuManager) {
      this.skip();
    }
    const docs = await openDocs(2);
    G().create([docs[0].key], { name: "Menu" });
    await waitFor(() => bar().groupOfTab && bar().groupOfTab.get(docs[0].id), "the group in the tab bar");
    let m = await tabMenu(docs[0].id);
    assert.include(m.labels, S("menuPinTab"));
    assert.lengthOf(m.labels.filter(l => l === S("menuPinTab")), 1, "one “Pin Tab” (Zotero 11 has one of its own)");
    assert.include(m.labels, S("menuRemoveFromGroup"));
    assertCleanSeparators(m.visible, "all entries on");
    await closeMenu(m.popup);

    await SB().Store.setSettings({ menuTabPin: false, menuTabRemoveFromGroup: false });
    m = await tabMenu(docs[0].id);
    // Zotero 11 shows its own “Pin Tab” again when Better Tabs' entry is gone
    assert.notInclude(m.visible.filter(el => !el.hasAttribute("data-l10n-id")).map(el => el.getAttribute("label")), S("menuPinTab"),
      "the entry switched off is gone");
    assert.notInclude(m.labels, S("menuRemoveFromGroup"));
    assert.include(m.labels, S("menuMoveToNewGroup"), "the other entries stay");
    await closeMenu(m.popup);

    await SB().Store.setSettings({ menuTabNewGroup: false, menuTabAddToGroup: false, menuTabCloseMarked: false, menuTabUndo: false, menuTabPreview: false });
    m = await tabMenu(docs[0].id);
    m.labels = m.visible.filter(el => !el.hasAttribute("data-l10n-id")).map(el => el.getAttribute("label"));
    for (const k of ["menuPinTab", "menuMoveToNewGroup", "menuNewGroup", "menuRemoveFromGroup", "menuSetPreview", "menuResetPreview"]) {
      assert.notInclude(m.labels, S(k));
    }
    assert.notInclude(m.labels, G().undoLabel());
    assertCleanSeparators(m.visible, "all entries off");
    await closeMenu(m.popup);
  });

  it("removes the entries in Zotero's menu “View” one by one, and the separator with both", async function () {
    const doc = win().document;
    const popup = doc.getElementById("menu_viewPopup");
    const actions = doc.getElementById("btabs-view-actions");
    const prefs = doc.getElementById("btabs-view-prefs");
    // Below “Show Tabs Menu” the entries use Zotero's separators; a separator of their own only where that entry is missing
    const sep = actions.btabsSep || null;
    const sepShown = () => (sep ? shown(sep) : null);
    const showing = () => popup.dispatchEvent(new (win().Event)("popupshowing"));
    const clean = () => assertCleanSeparators([...popup.children].filter(shown), "menu View");
    showing();
    assert.isTrue(shown(actions) && shown(prefs), "all on by default");
    sep && assert.isTrue(sepShown());
    clean();

    await SB().Store.setSettings({ menuViewActions: false });
    showing();
    assert.isFalse(shown(actions));
    assert.isTrue(shown(prefs), "the other entry stays");
    sep && assert.isTrue(sepShown(), "the separator stays while an entry shows");
    clean();

    await SB().Store.setSettings({ menuViewSettings: false });
    showing();
    assert.isFalse(shown(prefs));
    sep && assert.isFalse(sepShown(), "the separator goes with the last entry");
    clean();

    await SB().Store.setSettings({ menuViewActions: true, menuViewSettings: true });
    showing();
    assert.isTrue(shown(actions) && shown(prefs));
  });

  it("removes “Open All” and “Open as Group” from the context menu of a collection one by one", async function () {
    if (!SB().TabsAPI.features.menuManager) {
      this.skip();
    }
    const Z = win().Zotero;
    const coll = new Z.Collection();
    coll.libraryID = Z.Libraries.userLibraryID;
    coll.name = "Menus " + Date.now();
    await coll.saveTx();
    try {
      const pane = win().ZoteroPane;
      await pane.collectionsView.selectByID("C" + coll.id);
      await waitFor(() => {
        // Zotero 11 has only the plural
        const rows = typeof pane.getCollectionTreeRows === "function" ? pane.getCollectionTreeRows() : [pane.getCollectionTreeRow()];
        return rows.length === 1 && rows[0] && rows[0].ref && rows[0].ref.id === coll.id;
      }, "the collection to be selected");
      const menu = win().document.getElementById("zotero-collectionmenu");
      const open = async () => {
        // As a right-click in the collection tree: Zotero builds the menu (with the entries of plugins), then opens it
        await pane.onCollectionsContextMenuOpen({ screenX: 40, screenY: 40 }, 40, 40);
        await waitFor(() => menu.state === "open", "the context menu of the collection");
        await settle();
        const labels = [...menu.children].filter(shown).map(el => el.getAttribute("label"));
        menu.hidePopup();
        await waitFor(() => menu.state === "closed", "the menu to close", 3000).catch(() => {});
        return labels;
      };
      let labels = await open();
      assert.include(labels, S("menuOpenAll"));
      assert.include(labels, S("menuOpenAsGroup"));
      await SB().Store.setSettings({ menuCollectionOpenAll: false });
      labels = await open();
      assert.notInclude(labels, S("menuOpenAll"));
      assert.include(labels, S("menuOpenAsGroup"));
      await SB().Store.setSettings({ menuCollectionOpenGroup: false });
      labels = await open();
      assert.notInclude(labels, S("menuOpenAsGroup"));
    }
    finally {
      await coll.eraseTx();
    }
  });

  it("marks a card whose hidden advanced setting differs, not while its function is off, and drops the dot on reset", async function () {
    await SB().Store.setSettings({ uiAdvanced: false, undoSteps: 50 });
    const { root, pane } = await openSettings();
    try {
      pane.showTab("general");
      let card = cardOf(root, "secUndo");
      assert.isOk(card, "the card Undo");
      assert.isOk(card.querySelector(".btabs-card-head .btabs-card-dot"), "a dot in the head of the card");
      assert.isOk(root.querySelector(".btabs-adv-toggle .btabs-adv-dot"), "and at the switch in the header");
      // A card without hidden changes has no dot
      assert.isNull(cardOf(root, "secShortcuts").querySelector(".btabs-card-dot"));

      // Function off: its options do not count, like for the reset button
      card.querySelector(".btabs-card-head .btabs-switch").click();
      card = await waitFor(() => {
        const c = cardOf(root, "secUndo");
        return c && c.classList.contains("btabs-card-off") ? c : null;
      }, "the function to be off");
      assert.isNull(card.querySelector(".btabs-card-dot"), "no dot while the function is off");
      card.querySelector(".btabs-card-head .btabs-switch").click();
      card = await waitFor(() => {
        const c = cardOf(root, "secUndo");
        return c && !c.classList.contains("btabs-card-off") && c.querySelector(".btabs-card-dot") ? c : null;
      }, "the dot to come back with the function");

      // The reset of the card removes the value and the dot
      const resetBtn = card.querySelector(".btabs-card-reset");
      assert.isFalse(resetBtn.hidden, "the reset button shows");
      resetBtn.click();
      await waitFor(() => SB().setting("undoSteps") === SB().SCHEMA.undoSteps.def, "the default again");
      await waitFor(() => {
        const c = cardOf(root, "secUndo");
        return c && !c.querySelector(".btabs-card-dot");
      }, "the dot to go");
      assert.isNull(root.querySelector(".btabs-adv-toggle .btabs-adv-dot"), "no dot at the switch either");
    }
    finally {
      closeSettings();
      await SB().Store.setSettings({ uiAdvanced: false });
    }
  });

  it("shows the preview on the page General and names the widths of “Flexible” in the explanation of the row Width", async function () {
    await SB().Store.setSettings({ tabWidthMode: "flex", tabTextSize: "normal" });
    const { root, pane } = await openSettings();
    try {
      pane.showTab("general");
      assert.isTrue(pane.panels.get("general").contains(root.querySelector(".btabs-pv-wrap")), "the preview on General");
      pane.showTab("tabs");
      const label = [...root.querySelectorAll(".btabs-field-label > label")].find(l => l.textContent === S("optTabWidthMode"));
      assert.isOk(label, "the row Width");
      const field = label.closest(".btabs-field");
      const info = field.querySelector(".btabs-info-pop").textContent;
      const w = SB().TabBar.tabWidths(k => SB().setting(k));
      assert.include(info, String(w.min));
      assert.include(info, String(w.max));
      assert.include(info, String(w.scroll));
      // No line of its own below the row
      const next = field.nextElementSibling;
      assert.isFalse(!!next && next.classList.contains("btabs-hint") && next.textContent.includes(w.min + ""), "no line below the row");
    }
    finally {
      closeSettings();
    }
  });

  it("does not resize the settings window while Zotero only preloads the page (pointer on its entry)", async function () {
    closeSettings();
    await waitFor(() => !Services.wm.getMostRecentWindow("zotero:pref"), "no settings window");
    win().Zotero.Utilities.Internal.openPreferences("zotero-prefpane-general");
    const pw = await waitFor(() => {
      const w = Services.wm.getMostRecentWindow("zotero:pref");
      return w && w.document.readyState === "complete" && w.Zotero_Preferences && w.Zotero_Preferences.navigation ? w : null;
    }, "Zotero's settings window", 20000);
    try {
      // As narrow as the window may be (Zotero's settings window has a smallest width of its own)
      pw.resizeTo(500, pw.outerHeight);
      await new Promise(r => pw.setTimeout(r, 400));
      const width = pw.outerWidth;
      const entry = await waitFor(() => [...pw.document.querySelectorAll("richlistitem")].find(i => i.value === SB().PANE_ID),
        "the entry of Better Tabs");
      entry.dispatchEvent(new pw.MouseEvent("mouseover", { bubbles: true }));
      const root = await waitFor(() => pw.document.getElementById("btabs-root"), "the preloaded pane", 20000);
      await new Promise(r => pw.setTimeout(r, 600));
      assert.equal(root.getClientRects().length, 0, "the page is not shown yet");
      assert.isFalse(root.hasAttribute("data-ready"), "and not built while it is only preloaded (Kit.whenShown)");
      assert.closeTo(pw.outerWidth, width, 2, "the window keeps its width while the page is only preloaded");
      // Shown: now the window may make room for the page, never narrower
      pw.Zotero_Preferences.navigation.value = SB().PANE_ID;
      await waitFor(() => root.getClientRects().length > 0 && root.hasAttribute("data-ready"), "the page to be shown and built");
      await new Promise(r => pw.setTimeout(r, 400));
      assert.isAtLeast(pw.outerWidth, width - 2);
    }
    finally {
      closeSettings();
    }
  });

  it("shows the entry under the pointer of a list in the preview and keeps the old value when the list closes without a choice", async function () {
    const { root, pane } = await openSettings();
    try {
      pane.showTab("groups");
      const ml = await waitFor(() => root.querySelector("menulist[data-btabs-keys='headStyle']"), "the choice of the group tab's style");
      const heads = () => [...root.querySelectorAll(".btabs-pvframe .btabs-head:not(.btabs-pin-group)")];
      await waitFor(() => heads().length, "group tabs in the preview");
      const has = st => heads().every(h => h.classList.contains("btabs-st-" + st));
      assert.isTrue(has("lightFill"), "the stored style (default)");
      const popup = ml.menupopup || ml.querySelector("menupopup");
      const item = popup.querySelector("menuitem[value='dot']");
      item.dispatchEvent(new (pane.win.Event)("DOMMenuItemActive", { bubbles: true }));
      await waitFor(() => has("dot"), "the style under the pointer in the preview");
      assert.equal(SB().setting("headStyle"), "lightFill", "nothing is stored yet");
      popup.dispatchEvent(new (pane.win.Event)("popuphidden"));
      await waitFor(() => has("lightFill"), "the stored style again after closing without a choice");
    }
    finally {
      closeSettings();
    }
  });

  it("draws a group without a name like a pinned group: same size, close button at the same place, number without icon", async function () {
    await SB().Store.setSettings({ pinEnabled: true, dwellClose: true });
    const docs = await openDocs(4);
    const pinned = G().create([docs[0].key, docs[1].key], { name: "Pinned" });
    G().setPinnedGroup(pinned.id, true);
    const loose = G().create([docs[2].key, docs[3].key], { name: "" });
    const square = await waitFor(() => bar().inner.querySelector(`.btabs-pins > .btabs-pin-group[data-group="${pinned.id}"]`), "the pinned group");
    const head = await waitFor(() => headNode(loose.id), "the group tab without a name");
    await settle();
    const sq = square.getBoundingClientRect();
    const hr = head.getBoundingClientRect();
    console.log(`btabs-sizes: pinned group ${sq.width}×${sq.height}, unnamed group ${hr.width}×${hr.height}`);
    assert.closeTo(hr.width, sq.width, .5, "as wide as a pinned group");
    assert.closeTo(hr.height, sq.height, .5, "as high as a pinned group");
    // Close button after dwelling: centered, as in the pinned square
    const center = (el) => {
      const r = el.getBoundingClientRect();
      return r.left + r.width / 2;
    };
    const show = (host) => {
      const hb = { host, btn: null, timer: null };
      bar().hb = hb;
      bar().hoverBtnShow(hb);
    };
    show(square);
    const b1 = await waitFor(() => square.querySelector(".btabs-hclose"), "the button on the pinned group");
    const off1 = center(b1) - center(square);
    bar().hoverBtnHide();
    show(head);
    const b2 = await waitFor(() => head.querySelector(".btabs-hclose"), "the button on the group without a name");
    assert.closeTo(center(b2) - center(head), off1, .5, "at the same place");
    bar().hoverBtnHide();
    // Without the group icon the square shows the number of its tabs
    await SB().Store.setSetting("groupIcon", "off");
    const num = await waitFor(() => {
      const h = headNode(loose.id);
      return h && h.querySelector(".btabs-pin-num");
    }, "the number in the square");
    assert.equal(num.textContent, "2");
    // The pinned group with the choice “Icon” shows no icon then, neither in the square nor when it unfolds
    const sq2 = await waitFor(() => {
      const el = bar().inner.querySelector(`.btabs-pins > .btabs-pin-group[data-group="${pinned.id}"]`);
      return el && !el.querySelector(".btabs-pin-folder") && el;
    }, "the pinned group without icon");
    assert.isNull(sq2.querySelector(".btabs-pinpop svg"), "no icon in the unfolded name");
    assert.equal(SB().setting("pinGroupIcon"), "folder");
  });

  it("puts the close button of a named group tab without icon at its end, without moving the name", async function () {
    await SB().Store.setSettings({ dwellClose: true, groupIcon: "off" });
    const docs = await openDocs(2);
    const g = G().create([docs[0].key, docs[1].key], { name: "A rather long name" });
    const head = await waitFor(() => headNode(g.id), "the group tab");
    await settle();
    const name = head.querySelector(".btabs-head-name");
    const before = name.getBoundingClientRect().left;
    const hb = { host: head, btn: null, timer: null };
    bar().hb = hb;
    bar().hoverBtnShow(hb);
    const btn = await waitFor(() => head.querySelector(".btabs-hclose"), "the close button");
    const hr = head.getBoundingClientRect();
    const br = btn.getBoundingClientRect();
    assert.isAtMost(hr.right - br.right, 8, "at the end of the group tab");
    assert.closeTo(name.getBoundingClientRect().left, before, .5, "the name stays where it is");
    bar().hoverBtnHide();
  });

  it("opens the name field of a group made by dropping a tab on another one; without a name it stays unnamed", async function () {
    const docs = await openDocs(2);
    bar().dropTabs({ ids: [docs[1].id], keys: [docs[1].key] }, { into: docs[0].id });
    const g = await waitFor(() => G().data.groups.find(x => x.members.includes(docs[0].key)), "the new group");
    assert.equal(g.name, "", "no “Group 1”");
    const cur = await waitFor(() => SB().GroupPanel.current && SB().GroupPanel.current.groupID === g.id && SB().GroupPanel.current, "the name field");
    assert.equal(cur.input.value, "");
    assert.equal(cur.input.placeholder, S("groupNamePlaceholder"));
    cur.input.dispatchEvent(new (win().KeyboardEvent)("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await waitFor(() => !SB().GroupPanel.current, "the panel to close");
    assert.isTrue(G().unnamed(G().get(g.id)), "still without a name");
  });

  it("keeps an empty name of a group and names it “Unnamed group” in lists", async function () {
    const docs = await openDocs(2);
    const g = G().create([docs[0].key, docs[1].key], { name: "" });
    const head = await waitFor(() => headNode(g.id), "the group tab");
    assert.equal(G().get(g.id).name, "", "the empty name is kept");
    assert.equal(G().displayName(G().get(g.id)), S("groupUnnamed"));
    assert.notInclude(head.textContent, S("groupUnnamed"), "the group tab shows no name");
  });
});
