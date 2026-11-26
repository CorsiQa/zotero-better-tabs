/* Dragging in the tab bar of the main window (roadmap G3, P1): reorder,
 * into and out of groups, group by resting on a tab, whole groups, marked
 * tabs, pin and unpin. The drag events are sent as the mouse sends them;
 * the result is checked in Zotero's order of the tabs, in the groups and in
 * groups.json. */

/* global describe, it, beforeEach, after, assert */

import {
  SB, G, bar, win, reset, openDocs, waitFor, waitForGroupsFile, stripOrder, tabNode, headNode, mouseDown, drag, at, settle,
} from "./helpers.js";

const zoteroOrder = () => win().Zotero_Tabs._tabs.slice(1).map(t => t.id);
const groupOf = doc => G().groupOfKey(doc.key);

describe("Dragging in the tab bar", function () {
  // Several documents and several waits for groups.json per test: the Windows test machines need more than 30 s at times
  this.timeout(60000);

  beforeEach(async function () {
    await reset();
  });

  after(async function () {
    await reset();
  });

  it("moves a tab before another one", async function () {
    const docs = await openDocs(3);
    const before = zoteroOrder();
    const [a, , c] = before;
    await drag(tabNode(c), bar().wrap, at(tabNode(a), 0.1));
    await waitFor(() => zoteroOrder()[0] === c, "the dragged tab to stand first");
    assert.deepEqual(zoteroOrder(), [c, before[0], before[1]]);
    await waitFor(() => stripOrder().join() === zoteroOrder().map(id => "tab:" + id).join(), "the tab bar to follow Zotero's order");
    assert.isNull(groupOf(docs[2]), "no group is made by moving");
  });

  it("puts a tab dropped at the end of a group into that group", async function () {
    const docs = await openDocs(3);
    const g = G().create([docs[0].key, docs[1].key], { name: "Target" });
    await waitFor(() => headNode(g.id), "the group tab");
    await settle();
    await drag(tabNode(docs[2].id), bar().wrap, at(tabNode(docs[1].id), 0.9));
    await waitFor(() => (groupOf(docs[2]) || {}).id === g.id, "the tab to join the group");
    assert.deepEqual(G().get(g.id).members, [docs[0].key, docs[1].key, docs[2].key]);
    await waitForGroupsFile(f => f.groups.length === 1 && f.groups[0].members.length === 3, "three members");
  });

  it("takes a tab dragged out of its group out of the group", async function () {
    const docs = await openDocs(3);
    const g = G().create([docs[0].key, docs[1].key], { name: "Source" });
    await waitFor(() => headNode(g.id), "the group tab");
    await waitFor(() => zoteroOrder()[2] === docs[2].id, "the order with the group first");
    await settle();
    await drag(tabNode(docs[1].id), bar().wrap, at(tabNode(docs[2].id), 0.9));
    await waitFor(() => !groupOf(docs[1]), "the tab to leave the group");
    assert.deepEqual(G().get(g.id).members, [docs[0].key]);
    await waitFor(() => zoteroOrder().join() === [docs[0].id, docs[2].id, docs[1].id].join(), "the tab at the end");
  });

  it("groups two tabs when a tab rests on the middle of another before the drop", async function () {
    const docs = await openDocs(3);
    // The longest waiting time, so that a slow test machine does not reach it by accident
    await SB().Store.setSetting("dragDwell", SB().SCHEMA.dragDwell.max);
    const dwell = SB().setting("dragDwell");
    await settle();
    // Without resting: only moved, no group
    await drag(tabNode(docs[2].id), bar().wrap, at(tabNode(docs[0].id), 0.5), { overs: 1 });
    await settle();
    assert.isNull(groupOf(docs[2]), "a short pass over the middle makes no group");
    await drag(tabNode(docs[2].id), bar().wrap, at(tabNode(docs[0].id), 0.5), { rest: dwell + 300 });
    const g = await waitFor(() => groupOf(docs[0]), "a new group");
    assert.sameMembers(g.members, [docs[0].key, docs[2].key]);
    await waitFor(() => headNode(g.id), "its group tab");
  });

  it("moves a whole group by its group tab and keeps it together", async function () {
    const docs = await openDocs(3);
    const g = G().create([docs[0].key, docs[1].key], { name: "Mover" });
    await waitFor(() => headNode(g.id), "the group tab");
    await waitFor(() => zoteroOrder()[2] === docs[2].id, "the order with the group first");
    await settle();
    await drag(headNode(g.id), bar().wrap, at(tabNode(docs[2].id), 0.9));
    await waitFor(() => zoteroOrder()[0] === docs[2].id, "the group to move behind the other tab");
    assert.deepEqual(zoteroOrder(), [docs[2].id, docs[0].id, docs[1].id]);
    assert.deepEqual(G().get(g.id).members, [docs[0].key, docs[1].key], "the group is unchanged");
    await waitFor(() => stripOrder()[0] === "tab:" + docs[2].id && stripOrder()[1] === "head:" + g.id, "the group tab after the other tab");
  });

  it("drags marked tabs together", async function () {
    const docs = await openDocs(4);
    const g = G().create([docs[3].key], { name: "Receiver" });
    await waitFor(() => headNode(g.id), "the group tab");
    await waitFor(() => zoteroOrder()[3] === docs[3].id, "the group at the end");
    win().Zotero_Tabs.select(docs[0].id);
    await waitFor(() => tabNode(docs[0].id).classList.contains("selected"), "the selection");
    await settle();
    mouseDown(tabNode(docs[1].id), { accel: true });
    await waitFor(() => tabNode(docs[1].id).classList.contains("btabs-marked"), "the marking");
    assert.sameMembers(bar().markedIDs(), [docs[0].id, docs[1].id], "the selected and the marked tab are marked");
    await drag(tabNode(docs[1].id), bar().wrap, at(tabNode(docs[3].id), 0.9));
    await waitFor(() => G().get(g.id) && G().get(g.id).members.length === 3, "both marked tabs in the group");
    assert.sameMembers(G().get(g.id).members, [docs[0].key, docs[1].key, docs[3].key]);
    assert.isNull(groupOf(docs[2]));
  });

  it("pins a tab dropped on the pinned zone and unpins it when it is dragged back", async function () {
    const docs = await openDocs(3);
    await settle();
    await drag(tabNode(docs[1].id), bar().pinZone, at(bar().pinZone, 0.5));
    await waitFor(() => G().isPinnedKey(docs[1].key), "the tab to be pinned");
    const pinned = await waitFor(() => bar().pinZone.querySelector(`.tab.btabs-pin[data-id="${docs[1].id}"]`), "the pinned tab");
    await waitForGroupsFile(f => f.pins.length === 1, "one pin");
    await settle();
    await drag(pinned, bar().wrap, at(tabNode(docs[2].id), 0.9));
    await waitFor(() => !G().isPinnedKey(docs[1].key), "the tab to be unpinned");
    await waitFor(() => tabNode(docs[1].id), "the tab back in the strip");
    await waitForGroupsFile(f => f.pins.length === 0, "no pin");
  });
});
