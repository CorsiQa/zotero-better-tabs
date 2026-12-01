/* The tab bar in the real main window: documents, groups, collapsing,
 * pinning and closing, checked in the DOM and in groups.json. */

/* global describe, it, beforeEach, after, assert */

import {
  SB, G, bar, win, reset, openDocs, waitFor, waitForGroupsFile, stripOrder, tabNode, headNode, mouseDown, settle, sleep,
} from "./helpers.js";

const zoteroOrder = () => win().Zotero_Tabs._tabs.map(t => t.id);

describe("Tab bar and groups", function () {
  beforeEach(async function () {
    await reset();
  });

  after(async function () {
    await reset();
  });

  it("draws one tab per document, in Zotero's order, and follows the selection", async function () {
    const docs = await openDocs(3);
    const ids = docs.map(d => d.id);
    assert.deepEqual(stripOrder(), zoteroOrder().slice(1).map(id => "tab:" + id));
    assert.sameMembers(zoteroOrder().slice(1), ids);
    // A press on a tab selects it in Zotero
    mouseDown(tabNode(docs[0].id));
    await waitFor(() => win().Zotero_Tabs.selectedID === docs[0].id, "Zotero to select the first document");
    await waitFor(() => tabNode(docs[0].id).classList.contains("selected"), "the tab to show the selection");
    assert.isFalse(tabNode(docs[2].id).classList.contains("selected"));
  });

  it("shows a new group as a group tab before its members and stores it in groups.json", async function () {
    const docs = await openDocs(3);
    // The first and the last document: the group pulls them together
    const g = G().create([docs[0].key, docs[2].key], { name: "Theory" });
    await waitFor(() => headNode(g.id), "the group tab");
    await waitFor(() => {
      const order = stripOrder();
      const h = order.indexOf("head:" + g.id);
      return h >= 0 && order[h + 1] === "tab:" + docs[0].id && order[h + 2] === "tab:" + docs[2].id;
    }, "the members to follow their group tab");
    // Zotero's own order of the tabs is changed too
    await waitFor(() => {
      const z = zoteroOrder();
      return Math.abs(z.indexOf(docs[0].id) - z.indexOf(docs[2].id)) === 1;
    }, "Zotero's tabs of the group to stand together");
    assert.match(headNode(g.id).getAttribute("aria-label"), /^Theory · 2\b/);
    const file = await waitForGroupsFile(d => d.groups.length === 1, "one group");
    assert.equal(file.groups[0].name, "Theory");
    assert.deepEqual(file.groups[0].members, [docs[0].key, docs[2].key]);
  });

  it("collapses and expands a group with a click on its group tab", async function () {
    // With the animation of the default settings
    await reset({ animations: true });
    const docs = await openDocs(3);
    win().Zotero_Tabs.select(docs[2].id);
    const g = G().create([docs[0].key, docs[1].key], { name: "Fold" });
    const head = await waitFor(() => headNode(g.id), "the group tab");
    head.click();
    await waitFor(() => G().get(g.id).collapsed, "the group to collapse");
    await waitFor(() => tabNode(docs[0].id).hidden && tabNode(docs[1].id).hidden, "the members to be hidden");
    assert.isTrue(headNode(g.id).classList.contains("btabs-collapsed"));
    assert.equal(headNode(g.id).getAttribute("aria-expanded"), "false");
    assert.isFalse(tabNode(docs[2].id).hidden);
    await waitForGroupsFile(d => d.groups[0] && d.groups[0].collapsed === true, "collapsed: true");
    headNode(g.id).click();
    await waitFor(() => !G().get(g.id).collapsed && !tabNode(docs[0].id).hidden && !tabNode(docs[1].id).hidden, "the group to expand");
    await waitForGroupsFile(d => d.groups[0] && d.groups[0].collapsed === false, "collapsed: false");
  });

  it("keeps the selected tab beside its group when the group collapses (default)", async function () {
    const docs = await openDocs(3);
    const g = G().create([docs[1].key, docs[2].key], { name: "Beside" });
    win().Zotero_Tabs.select(docs[2].id);
    await waitFor(() => headNode(g.id), "the group tab");
    bar().toggleGroup(g.id);
    await waitFor(() => G().get(g.id).collapsed, "the group to collapse");
    await settle();
    assert.equal(win().Zotero_Tabs.selectedID, docs[2].id, "the selected tab stays selected");
    const guest = tabNode(docs[2].id);
    assert.isFalse(guest.hidden, "it is shown beside the group tab");
    assert.isTrue(guest.classList.contains("btabs-guest"));
    assert.isTrue(tabNode(docs[1].id).hidden, "the other tab of the group stays folded in");
    assert.isTrue(G().get(g.id).collapsed, "the group stays collapsed");
    const shown = [...bar().strip.children].filter(el => el.matches(".tab, .btabs-head") && !el.hidden);
    assert.equal(shown.indexOf(guest), shown.indexOf(headNode(g.id)) + 1, "right after its group tab");
    // Another tab of the collapsed group, e.g. from the keyboard, takes its place
    win().Zotero_Tabs.select(docs[1].id);
    await waitFor(() => !tabNode(docs[1].id).hidden && tabNode(docs[2].id).hidden, "the newly selected tab beside the group");
    assert.isTrue(G().get(g.id).collapsed);
  });

  it("selects a neighbor when the group of the selected tab collapses, and expands it when one of its tabs is selected (tab beside the group off)", async function () {
    await SB().Store.setSetting("guestTab", false);
    const docs = await openDocs(3);
    const g = G().create([docs[1].key, docs[2].key], { name: "Busy" });
    win().Zotero_Tabs.select(docs[2].id);
    await waitFor(() => headNode(g.id), "the group tab");
    bar().toggleGroup(g.id);
    await waitFor(() => G().get(g.id).collapsed, "the group to collapse");
    const selected = win().Zotero_Tabs.selectedID;
    assert.notInclude([docs[1].id, docs[2].id], selected, "the selected tab is outside the collapsed group");
    win().Zotero_Tabs.select(docs[1].id);
    await waitFor(() => !G().get(g.id).collapsed, "the group to expand for its selected tab");
    await waitFor(() => !tabNode(docs[1].id).hidden, "the selected tab to be visible");
  });

  it("moves a pinned tab into the pinned zone and stores the pin", async function () {
    const docs = await openDocs(3);
    G().setPinnedTabs([docs[2].key], true);
    const pinned = await waitFor(() => bar().pinZone.querySelector(`.tab.btabs-pin[data-id="${docs[2].id}"]`), "the pinned tab");
    assert.isOk(pinned);
    assert.isNull(tabNode(docs[2].id), "the pinned tab is no longer in the strip");
    // Pinned tabs come right after the library tab in Zotero's order
    await waitFor(() => zoteroOrder()[1] === docs[2].id, "the pinned tab to move to the front");
    const file = await waitForGroupsFile(d => d.pins.length === 1, "one pin");
    assert.deepEqual(file.pins, [{ kind: "tab", key: docs[2].key }]);
    G().setPinnedTabs([docs[2].key], false);
    await waitFor(() => tabNode(docs[2].id) && !bar().pinZone.querySelector(".tab.btabs-pin"), "the tab to come back to the strip");
  });

  it("shows a pinned group in the pinned zone", async function () {
    const docs = await openDocs(3);
    win().Zotero_Tabs.select(docs[2].id);
    const g = G().create([docs[0].key, docs[1].key], { name: "Pinned" });
    G().setPinnedGroup(g.id, true);
    await waitFor(() => bar().pinZone.querySelector(`.btabs-pin-group[data-group="${g.id}"]`), "the pinned group");
    await waitFor(() => !tabNode(docs[0].id) && !tabNode(docs[1].id), "its tabs to leave the strip while not selected");
    await waitForGroupsFile(d => d.pins.some(p => p.kind === "group" && p.id === g.id), "the pinned group");
  });

  it("removes a closed document from its group and the group with its last document", async function () {
    const docs = await openDocs(3);
    const g = G().create([docs[0].key, docs[1].key], { name: "Short-lived" });
    await waitFor(() => headNode(g.id), "the group tab");
    win().Zotero_Tabs.close(docs[0].id);
    await waitForGroupsFile(d => d.groups.length === 1 && d.groups[0].members.length === 1, "one member left");
    assert.deepEqual(G().get(g.id).members, [docs[1].key]);
    win().Zotero_Tabs.close(docs[1].id);
    await waitForGroupsFile(d => d.groups.length === 0, "no group");
    await waitFor(() => !headNode(g.id), "the group tab to go");
  });

  it("“Close Group” closes its tabs; Undo reopens them in the group", async function () {
    const docs = await openDocs(3);
    win().Zotero_Tabs.select(docs[2].id);
    const g = G().create([docs[0].key, docs[1].key], { name: "Closable" });
    await waitFor(() => headNode(g.id), "the group tab");
    bar().closeGroup(g.id);
    await waitFor(() => zoteroOrder().length === 2, "the two tabs of the group to close");
    await waitFor(() => !G().get(g.id), "the group to go with its tabs");
    G().undo(win());
    await waitFor(() => zoteroOrder().length === 4, "Zotero to reopen the two tabs");
    const back = await waitFor(() => G().data.groups.find(x => x.name === "Closable"), "the group to come back");
    assert.sameMembers(back.members, [docs[0].key, docs[1].key]);
    await waitFor(() => headNode(back.id), "the group tab to come back");
  });

  it("brings groups and pins back from groups.json (as after a restart)", async function () {
    const docs = await openDocs(3);
    const g = G().create([docs[0].key, docs[1].key], { name: "Kept" });
    G().setPinnedTabs([docs[2].key], true);
    await G().flush();
    // Forget everything in memory, then read the file as at startup
    G().data = G().sanitize(null);
    G().emit();
    await waitFor(() => !headNode(g.id), "the group tab to go");
    await G().init();
    G().emit();
    await waitFor(() => headNode(g.id), "the group tab to come back");
    await waitFor(() => bar().pinZone.querySelector(`.tab.btabs-pin[data-id="${docs[2].id}"]`), "the pinned tab to come back");
    assert.equal(G().get(g.id).name, "Kept");
    await settle();
  });

  it("shows the close button only after resting on a group tab, over its icon, and closes the group with it", async function () {
    await SB().Store.setSettings({ dwellCloseDelay: 500, dwellCloseConfirm: false, groupHeadIcon: true });
    const docs = await openDocs(3);
    win().Zotero_Tabs.select(docs[2].id);
    const g = G().create([docs[0].key, docs[1].key], { name: "Rest" });
    const head = await waitFor(() => headNode(g.id), "the group tab");
    assert.isTrue(head.classList.contains("btabs-head-wicon"), "a group tab with its icon starts like a tab");
    // The tabs must stand still first: a tab moving under the real pointer of the test machine sends mouse events of its own
    await waitFor(() => win().Zotero_Tabs._tabs.map(t => t.id).slice(1).join() === [docs[0].id, docs[1].id, docs[2].id].join(), "the group in place");
    await settle(300);
    const start = Date.now();
    head.dispatchEvent(new (win().MouseEvent)("mouseover", { bubbles: true }));
    assert.isNull(head.querySelector(".btabs-hclose"), "no button right away");
    const btn = await waitFor(() => headNode(g.id).querySelector(".btabs-hclose"), "the close button");
    assert.isAtLeast(Date.now() - start, 450, "the button comes after the waiting time");
    assert.isTrue(headNode(g.id).classList.contains("btabs-hb-on"));
    btn.click();
    await waitFor(() => !tabNode(docs[0].id) && !tabNode(docs[1].id), "the tabs of the group to close");
    assert.isOk(tabNode(docs[2].id), "the other tab stays");
  });

  it("centers the close button in a pinned square and hides it when the pointer leaves", async function () {
    await SB().Store.setSettings({ dwellCloseDelay: 500 });
    const docs = await openDocs(2);
    win().Zotero_Tabs.select(docs[1].id);
    G().setPinnedTabs([docs[0].key], true);
    const node = await waitFor(() => bar().pinZone.querySelector(`.tab.btabs-pin[data-id="${docs[0].id}"]`), "the pinned tab");
    node.dispatchEvent(new (win().MouseEvent)("mouseover", { bubbles: true }));
    const btn = await waitFor(() => node.querySelector(".btabs-hclose"), "the close button");
    assert.isTrue(btn.classList.contains("btabs-hclose-sq"));
    const nr = node.getBoundingClientRect();
    const br = btn.getBoundingClientRect();
    assert.closeTo(br.left + br.width / 2, nr.left + nr.width / 2, 1.5, "centered in the square");
    bar().inner.dispatchEvent(new (win().MouseEvent)("mouseleave"));
    await waitFor(() => !node.querySelector(".btabs-hclose"), "the button to go");
  });
});
