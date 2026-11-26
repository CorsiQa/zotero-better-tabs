/* Document windows (roadmap W1–W3).
 *
 * Zotero 10: a document “in a new window” is a reader window. With the
 * setting “Tab bar in document windows” it gets a tab bar of Better Tabs,
 * and windows coupled by dragging form a window group (only the selected
 * window is visible), stored in groups.json (field “windows”). A document
 * dragged from such a window onto the main tab bar opens there as a tab.
 *
 * Zotero 11: document windows are main windows with the tab bar of Better
 * Tabs; tabs move between them with Zotero's own moveToWindow.
 *
 * Each part runs only on the Zotero version it is meant for and is marked
 * pending on the other one.
 */

/* global describe, it, before, beforeEach, after, assert, Zotero */

import {
  SB, G, bar, win, reset, openDocs, waitFor, waitForGroupsFile, tabNode, headNode, drag, at, settle,
  readerWindowOf, docBarOf, moveToWindow, sleep, note,
} from "./helpers.js";

const API = () => SB().TabsAPI;
const W = () => SB().Windows;
const entryOf = rw => W().docs.get(rw);
const docTabs = rw => [...docBarOf(rw).strip.children];
const visible = rw => API().isWindowVisible(rw);

/**
 * Whether this system hides windows. A virtual display without a window
 * manager (the Linux test machines) does not: there the tests check which
 * window of a group is selected, not whether the others are hidden.
 */
let hiding = null;
async function probeHiding(rw) {
  if (hiding === null) {
    const before = API().isWindowVisible(rw);
    const ok = API().setWindowVisible(rw, false);
    await sleep(300);
    const after = API().isWindowVisible(rw);
    const page = rw.document.visibilityState;
    hiding = !after;
    API().setWindowVisible(rw, true);
    await sleep(300);
    note("hiding a window: visible before " + before + ", setWindowVisible → " + ok + ", visible after " + after
      + ", page " + page + ", shown again " + API().isWindowVisible(rw) + " (page " + rw.document.visibilityState + ")");
    hiding || note("this system does not hide windows: the tests check the selected window only");
  }
  return hiding;
}

/** The window group of sel shows sel (and, where the system hides windows, hides the others). */
function shows(sel) {
  const g = entryOf(sel) && entryOf(sel).group;
  return !!g && g.selected === sel && (!hiding || g.wins.every(w => visible(w) === (w === sel)));
}

/** What the windows look like, for the message of a failed wait. */
function state() {
  const list = [...W().docs.values()].map(e => (e.key || "?") + (API().isWindowVisible(e.win) ? " visible" : " hidden")
    + ", group of " + (e.group ? e.group.wins.length : 0) + (e.group && e.group.selected === e.win ? ", selected" : ""));
  return "reader windows: " + API().readerWindows().length + "; " + (list.join("; ") || "none known to Better Tabs")
    + "; drag: " + (W().drag ? W().drag.kind : "none");
}

/** Waiting with the state of the windows in the message, and time for slow windows. */
const wait = (cb, what) => waitFor(cb, what, 40000, 100, state);

/** Two documents in reader windows, coupled into one window group (the second one selected). */
async function coupled(docs) {
  const rw0 = await moveToWindow(docs[0]);
  await probeHiding(rw0);
  const rw1 = await moveToWindow(docs[1]);
  W().addToGroup(entryOf(rw1), entryOf(rw0).group, 1, { select: true });
  await wait(() => entryOf(rw1).group === entryOf(rw0).group && shows(rw1), "the window group");
  return [rw0, rw1];
}

describe("Document windows (Zotero 10)", function () {
  // Opening a reader window takes several seconds on the test machines
  this.timeout(120000);

  before(function () {
    if (!SB().TabsAPI.features.readerWindows) {
      this.skip(); // Zotero 11 and later: no reader windows
    }
  });

  beforeEach(async function () {
    await reset();
    await SB().Store.setSetting("windowTabBar", true);
  });

  after(async function () {
    await reset();
  });

  it("moves a tab into a window of its own, which gets a tab bar of Better Tabs", async function () {
    const docs = await openDocs(2);
    const labelInMain = tabNode(docs[0].id).getAttribute("aria-label");
    const rw = await moveToWindow(docs[0]);
    await wait(() => !tabNode(docs[0].id), "the tab to leave the main window");
    assert.isOk(tabNode(docs[1].id), "the other tab stays");
    const tabs = docTabs(rw);
    assert.lengthOf(tabs, 1);
    assert.equal(tabs[0].getAttribute("aria-label"), labelInMain, "the same label as in the main window");
    assert.isTrue(tabs[0].classList.contains("selected"));
    assert.deepEqual(entryOf(rw).group.wins, [rw]);
  });

  it("couples a tab dragged onto the tab bar of a document window into a window group", async function () {
    const docs = await openDocs(2);
    const rw0 = await moveToWindow(docs[0]);
    await probeHiding(rw0);
    await drag(tabNode(docs[1].id), docBarOf(rw0).bar, at(docTabs(rw0)[0], 0.9));
    const rw1 = await wait(() => readerWindowOf(docs[1].att), "a reader window for the dragged tab");
    await wait(() => entryOf(rw1) && entryOf(rw1).group === entryOf(rw0).group, "both windows in one group");
    const group = entryOf(rw0).group;
    assert.deepEqual(group.wins, [rw0, rw1], "the dropped document comes after the one it was dropped behind");
    assert.strictEqual(group.selected, rw1, "the dropped document is shown");
    await wait(() => shows(rw1), "only the selected window to be shown");
    await wait(() => docTabs(rw1).length === 2 && docTabs(rw0).length === 2, "both tab bars to show both documents");
    await wait(() => !tabNode(docs[1].id), "the tab to leave the main window");
    const file = await waitForGroupsFile(f => f.windows.length === 1, "one window group");
    assert.deepEqual(file.windows[0], { keys: [docs[0].key, docs[1].key], selected: docs[1].key });
  });

  it("shows the window of a tab clicked in the tab bar of a window group and hides the other", async function () {
    const docs = await openDocs(2);
    const [rw0, rw1] = await coupled(docs);
    const tab0 = await wait(() => docTabs(rw1).find(t => !t.classList.contains("selected")), "the tab of the hidden document");
    tab0.click();
    await wait(() => shows(rw0), "the clicked document to be shown");
    assert.strictEqual(entryOf(rw0).group.selected, rw0);
    await waitForGroupsFile(f => f.windows.length === 1 && f.windows[0].selected === docs[0].key, "the selected document");
  });

  it("shows the next window when the visible one is closed, and drops a group of one", async function () {
    const docs = await openDocs(2);
    const [rw0, rw1] = await coupled(docs);
    await waitForGroupsFile(f => f.windows.length === 1, "one window group");
    W().closeDoc(rw1);
    await wait(() => rw1.closed, "the window to close");
    await wait(() => shows(rw0) && visible(rw0), "the other window of the group to appear");
    await wait(() => docTabs(rw0).length === 1, "its tab bar with one document");
    await waitForGroupsFile(f => f.windows.length === 0, "no stored group of one window");
  });

  it("opens a document dragged from its window onto the main tab bar as a tab, in the group it lands in", async function () {
    const docs = await openDocs(3);
    const g = G().create([docs[1].key, docs[2].key], { name: "Home" });
    await wait(() => headNode(g.id), "the group tab");
    const rw0 = await moveToWindow(docs[0]);
    await settle();
    await drag(docTabs(rw0)[0], bar().wrap, at(tabNode(docs[2].id), 0.9));
    await wait(() => rw0.closed, "the document window to close");
    const id = await wait(() => (win().Zotero_Tabs._tabs.find(t => t.data && t.data.itemID === docs[0].att.id) || {}).id, "the tab in the main window");
    await wait(() => tabNode(id), "the tab in the tab bar");
    await wait(() => G().get(g.id).members.includes(docs[0].key), "the document to join the group");
    await waitForGroupsFile(f => f.groups[0] && f.groups[0].members.includes(docs[0].key), "the group with the document");
  });

  it("gives every document window back to the main window", async function () {
    const docs = await openDocs(2);
    await coupled(docs);
    await W().allToMain();
    await wait(() => !API().readerWindows().length, "all document windows to close");
    await wait(() => docs.every(d => win().Zotero_Tabs._tabs.some(t => t.data && t.data.itemID === d.att.id)), "both documents as tabs");
    await waitForGroupsFile(f => f.windows.length === 0, "no window group");
  });
});

describe("Several main windows (Zotero 11)", function () {
  this.timeout(90000);

  before(function () {
    const F = SB().TabsAPI.features;
    if (!F.multipleMainWindows || typeof win().ZoteroPane.newWindow !== "function") {
      this.skip(); // Zotero 10: one main window
    }
  });

  beforeEach(async function () {
    await reset();
  });

  after(async function () {
    await reset();
  });

  it("gives a second main window the tab bar of Better Tabs and moves a tab into it and back", async function () {
    const docs = await openDocs(2);
    const before = new Set(Zotero.getMainWindows());
    win().ZoteroPane.newWindow();
    const other = await waitFor(() => Zotero.getMainWindows().find(w => !before.has(w) && w.Zotero_Tabs), "a second main window", 25000);
    const otherBar = await waitFor(() => SB().TabBars.bars.get(other), "the tab bar of Better Tabs in the second window", 20000);
    const moved = await API().moveTabToWindow(win(), docs[0].id, other);
    assert.isOk(moved, "Zotero moves the tab");
    await waitFor(() => otherBar.strip && otherBar.strip.querySelector(`.tab[data-id="${moved}"]`), "the tab in the second window");
    await waitFor(() => !tabNode(docs[0].id), "the tab to leave the first window");
    const back = await API().moveTabToWindow(other, moved, win());
    assert.isOk(back);
    await waitFor(() => bar().strip.querySelector(`.tab[data-id="${back}"]`), "the tab back in the first window");
    other.close();
    await waitFor(() => other.closed, "the second window to close");
  });
});
