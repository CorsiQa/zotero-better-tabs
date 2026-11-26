/* Undo and keyboard shortcuts in the real main window. The keys are sent as
 * keydown events to the window, where Better Tabs listens (capturing). */

/* global describe, it, beforeEach, after, assert, Zotero, IOUtils, PathUtils */

import { SB, G, bar, win, reset, openDocs, waitFor, waitForGroupsFile, headNode, tabNode, press, mouseDown, settle } from "./helpers.js";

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
    const first = press("accel+Z", headNode(g.id));
    assert.isTrue(first.defaultPrevented, "Better Tabs handles the shortcut");
    assert.equal(G().get(g.id).name, "Undo me");
    press("accel+Z", headNode(g.id));
    await waitFor(() => !headNode(g.id), "the group tab to go");
    assert.lengthOf(G().data.groups, 0);
    await waitForGroupsFile(d => d.groups.length === 0, "no group after undo");
  });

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
    assert.equal(win().Zotero_Tabs.selectedID, docs[2].id, "the tab outside the group is selected");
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
