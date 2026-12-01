/* Undo and keyboard shortcuts in the real main window. The keys are sent as
 * keydown events to the window, where Better Tabs listens (capturing). */

/* global describe, it, beforeEach, after, assert, Zotero, IOUtils, PathUtils */

import { SB, G, bar, win, reset, openDocs, waitFor, waitForGroupsFile, headNode, tabNode, press, mouseDown, settle } from "./helpers.js";

/**
 * Ctrl/Cmd+Z as the user presses it. Zotero 11: the steps of Better Tabs are
 * part of Zotero's undo history, whose Edit → Undo answers the key (a key
 * event made by a script does not run Zotero's <key>, so its command runs
 * here); Better Tabs leaves the key alone. Zotero 10: Better Tabs handles it.
 */
async function undoKey(target, w) {
  const e = press("accel+Z", target, w);
  if (SB().UndoBridge.active) {
    assert.isFalse(e.defaultPrevented, "Zotero's undo history answers Ctrl/Cmd+Z");
    assert.isTrue(Zotero.UndoHistory.canUndo(), "the step is in Zotero's undo history");
    assert.isTrue(await Zotero.UndoHistory.undo(), "Zotero's undo history undoes the step");
  }
  else {
    assert.isTrue(e.defaultPrevented, "Better Tabs handles the shortcut");
  }
  return e;
}

describe("Undo and shortcuts", function () {
  beforeEach(async function () {
    await reset();
  });

  after(async function () {
    await reset();
  });

  it("Ctrl/Cmd+Z undoes the last change to the groups", async function () {
    const docs = await openDocs(2);
    const g = G().create([docs[0].key, docs[1].key], { name: "Undo me" });
    await waitFor(() => headNode(g.id), "the group tab");
    G().rename(g.id, "Renamed");
    // In a document, Ctrl/Cmd+Z belongs to the reader: work in the library tab with the focus in the tab bar
    win().Zotero_Tabs.select("zotero-pane");
    await waitFor(() => win().Zotero_Tabs.selectedID === "zotero-pane", "the library tab");
    await settle(300);
    headNode(g.id).focus();
    await undoKey(headNode(g.id));
    await waitFor(() => G().get(g.id) && G().get(g.id).name === "Undo me", "the old name");
    await undoKey(headNode(g.id));
    await waitFor(() => !headNode(g.id), "the group tab to go");
    assert.lengthOf(G().data.groups, 0);
    await waitForGroupsFile(d => d.groups.length === 0, "no group after undo");
  });

  it("Ctrl/Cmd+Z in a document reopens a closed group with its tabs", async function () {
    const docs = await openDocs(3);
    const g = G().create([docs[0].key, docs[1].key], { name: "Closed" });
    await waitFor(() => headNode(g.id), "the group tab");
    win().Zotero_Tabs.select(docs[2].id);
    const reader = await waitFor(() => {
      const r = Zotero.Reader.getByTabID(docs[2].id);
      return r && r._iframeWindow && r._iframeWindow.document.readyState === "complete" ? r : null;
    }, "the reader of the third document");
    bar().closeGroup(g.id);
    await waitFor(() => win().Zotero_Tabs._tabs.length === 2, "the tabs of the group to close");
    // The key comes from the reader's document, where the focus is while reading
    const doc = reader._iframeWindow.document;
    await undoKey(doc.body || doc.documentElement, reader._iframeWindow);
    await waitFor(() => G().get(g.id) && win().Zotero_Tabs._tabs.length === 4, "the group and its two tabs back");
  });

  it("Ctrl/Cmd+Z reopens a tab that was closed with its close button, in its group", async function () {
    const docs = await openDocs(3);
    const g = G().create([docs[0].key, docs[1].key], { name: "Kept" });
    await waitFor(() => headNode(g.id), "the group tab");
    win().Zotero_Tabs.select(docs[2].id);
    tabNode(docs[1].id).querySelector(".tab-close").click();
    await waitFor(() => !win().Zotero_Tabs._tabs.some(t => t.id === docs[1].id), "the tab to close");
    await waitFor(() => (G().undoStack.at(-1) || {}).label === "undoCloseTab", "the step to reopen it", 3000);
    await undoKey(tabNode(docs[2].id));
    await waitFor(() => win().Zotero_Tabs._tabs.length === 4, "the tab back");
    await waitFor(() => (G().get(g.id) || { members: [] }).members.includes(docs[1].key), "the tab back in its group");
    assert.isFalse(SB().Closed.entries.some(e => e.items.some(x => x.key === docs[1].key)), "no longer under “Recently closed”");
  });

  it("Ctrl/Cmd+Z does nothing while Undo is switched off", async function () {
    await SB().Store.setSettings({ undoEnabled: false });
    const docs = await openDocs(2);
    G().create([docs[0].key, docs[1].key], { name: "No undo" });
    assert.isFalse(G().canUndo());
    const e = press("accel+Z", tabNode(docs[0].id));
    assert.isFalse(e.defaultPrevented);
  });

  if (Zotero.UndoHistory && typeof Zotero.UndoHistory.registerProvider === "function") {
    it("Zotero's Edit menu names the step of Better Tabs (Zotero 11)", async function () {
      const docs = await openDocs(2);
      G().create([docs[0].key, docs[1].key], { name: "Named" });
      assert.isTrue(SB().UndoBridge.active, "Better Tabs joins Zotero's undo history");
      const action = Zotero.UndoHistory.getUndoAction();
      assert.equal(action && action.action, "better-tabs-undo-action");
      assert.equal(Zotero.ftl.formatValueSync(action.action, action.actionArgs), SB().S("undoCreate"));
    });
  }

  it("leaves Ctrl/Cmd+Z to Zotero in text fields and when there is nothing to undo", async function () {
    const docs = await openDocs(2);
    assert.isFalse(press("accel+Z").defaultPrevented, "nothing to undo");
    G().create([docs[0].key, docs[1].key], { name: "Stays" });
    const doc = win().document;
    const input = doc.createElementNS("http://www.w3.org/1999/xhtml", "input");
    doc.documentElement.append(input);
    try {
      const e = press("accel+Z", input);
      assert.isFalse(e.defaultPrevented);
      assert.lengthOf(G().data.groups, 1, "the group is still there");
    }
    finally {
      input.remove();
    }
  });

  it("Ctrl/Cmd+Shift+U collapses the group of the selected tab", async function () {
    const docs = await openDocs(3);
    const g = G().create([docs[0].key, docs[1].key], { name: "Toggle" });
    win().Zotero_Tabs.select(docs[0].id);
    await waitFor(() => headNode(g.id), "the group tab");
    assert.equal(SB().Shortcuts.get("toggleGroup"), "accel+shift+U");
    press("accel+shift+U");
    await waitFor(() => G().get(g.id).collapsed, "the group to collapse");
    // By default the selected tab stays beside its collapsed group (Groups → Tab shown alone)
    assert.equal(win().Zotero_Tabs.selectedID, docs[0].id, "the selected tab stays selected");
    assert.isFalse(tabNode(docs[0].id).hidden, "beside the collapsed group");
    press("accel+shift+U");
    await waitFor(() => !G().get(g.id).collapsed, "the group to expand again");
  });

  it("the shortcut for the next group selects the first tab of the next group", async function () {
    const docs = await openDocs(4);
    const a = G().create([docs[0].key, docs[1].key], { name: "A" });
    const b = G().create([docs[2].key, docs[3].key], { name: "B" });
    await waitFor(() => headNode(a.id) && headNode(b.id), "both group tabs");
    win().Zotero_Tabs.select(docs[1].id);
    const combo = SB().Shortcuts.get("nextGroup");
    assert.isOk(combo, "a default shortcut that Zotero does not use");
    press(combo);
    await waitFor(() => win().Zotero_Tabs.selectedID === docs[2].id, "the first tab of group B");
    press(combo);
    await waitFor(() => win().Zotero_Tabs.selectedID === docs[0].id, "the first tab of group A again");
  });

  it("a changed shortcut works at once and the old one no longer does", async function () {
    const docs = await openDocs(2);
    const g = G().create([docs[0].key], { name: "One" });
    win().Zotero_Tabs.select(docs[1].id);
    win().Zotero_Tabs.select(docs[0].id);
    await waitFor(() => headNode(g.id), "the group tab");
    await SB().Shortcuts.set("toggleGroup", "accel+alt+G");
    assert.isFalse(press("accel+shift+U").defaultPrevented, "the old shortcut is free again");
    assert.isFalse(G().get(g.id).collapsed);
    assert.isTrue(press("accel+alt+G").defaultPrevented);
    await waitFor(() => G().get(g.id).collapsed, "the new shortcut to collapse the group");
    const file = await waitFor(async () => {
      const data = JSON.parse(await IOUtils.readUTF8(PathUtils.join(Zotero.DataDirectory.dir, "better-tabs", "settings.json")));
      return data.settings.shortcuts ? data : null;
    }, "the shortcut in settings.json");
    assert.deepEqual(file.settings.shortcuts, { toggleGroup: "accel+alt+G" });
  });

  it("Ctrl/Cmd+click marks tabs, which then form a new group", async function () {
    const docs = await openDocs(3);
    win().Zotero_Tabs.select(docs[0].id);
    await waitFor(() => tabNode(docs[0].id).classList.contains("selected"), "the selection");
    mouseDown(tabNode(docs[2].id), { accel: true });
    await waitFor(() => tabNode(docs[2].id).classList.contains("btabs-marked"), "the marking");
    assert.isTrue(tabNode(docs[0].id).classList.contains("btabs-marked"), "the selected tab is part of the marking");
    assert.equal(win().Zotero_Tabs.selectedID, docs[0].id, "marking does not change the selection");
    const g = bar().groupMarked();
    assert.sameMembers(g.members, [docs[0].key, docs[2].key]);
    await waitFor(() => headNode(g.id) && !tabNode(docs[2].id).classList.contains("btabs-marked"), "the group and the end of the marking");
  });
});
