// Data model of the groups (content/groups.js, BetterTabs.Groups): reading
// groups.json, the rules for groups and pins, and undo.
import { assert } from "chai";
import { loadWithStore, plain, GROUPS } from "./sandbox.mjs";

async function groupsEnv(groupsFile) {
  const files = groupsFile === undefined ? {} : { [GROUPS]: typeof groupsFile === "string" ? groupsFile : JSON.stringify(groupsFile) };
  const env = await loadWithStore({ files });
  await env.SB.Groups.init();
  return { ...env, G: env.SB.Groups };
}

const names = G => G.data.groups.map(g => g.name);
const members = (G, name) => plain(G.data.groups.find(g => g.name === name).members);

describe("Groups: reading groups.json", function () {
  it("starts empty without a file", async function () {
    const { G } = await groupsEnv();
    assert.deepEqual(plain(G.data), { version: 2, groups: [], pins: [], saved: [], windows: [], workspaces: [] });
  });

  it("drops broken entries, invalid keys, duplicates and pins of missing groups", async function () {
    const { G } = await groupsEnv({
      version: 2,
      groups: [
        { id: "g1", name: "Theory", color: 3, collapsed: true, members: ["1/ABCD1234", "not a key", 5, "2/EFGH5678"] },
        { id: "g1", name: "Duplicate id", color: 0, members: ["1/XXXX0000"] },
        { name: "No id", members: ["1/YYYY0000"] },
        null,
        { id: "g2", name: "Hex", color: "#ABCDEF", members: [] },
      ],
      pins: [{ kind: "tab", key: "1/PIN00000" }, { kind: "tab", key: "1/PIN00000" }, { kind: "group", id: "gone" }, { kind: "group", id: "g1" }, { kind: "other" }],
    });
    assert.deepEqual(names(G), ["Theory", "Hex"]);
    assert.deepEqual(plain(G.get("g1").members), ["1/ABCD1234", "2/EFGH5678"]);
    assert.isTrue(G.get("g1").collapsed);
    assert.equal(G.get("g2").color, "#abcdef");
    assert.deepEqual(plain(G.data.pins), [{ kind: "tab", key: "1/PIN00000" }, { kind: "group", id: "g1" }]);
  });

  it("moves the color slots of version 1 down by one (gray was first)", async function () {
    const { G } = await groupsEnv({ version: 1, groups: [{ id: "a", name: "A", color: 0, members: ["1/AAAA"] }, { id: "b", name: "B", color: 4, members: ["1/BBBB"] }] });
    assert.equal(G.get("a").color, 0);
    assert.equal(G.get("b").color, 3);
  });

  it("keeps each document in one window group and drops window groups with fewer than two documents", async function () {
    const { G } = await groupsEnv({
      version: 2,
      windows: [
        { keys: ["1/A", "1/B", "1/A"], selected: "1/B" },
        { keys: ["1/B", "1/C"], selected: "1/X" },
        { keys: ["1/C", "1/D"], selected: "1/X" },
      ],
    });
    assert.deepEqual(plain(G.data.windows), [{ keys: ["1/A", "1/B"], selected: "1/B" }, { keys: ["1/C", "1/D"], selected: "1/C" }]);
  });

  it("writes the data back as JSON with flush()", async function () {
    const env = await groupsEnv();
    env.G.create(["1/AAAA", "1/BBBB"], { name: "Read first" });
    await env.G.flush();
    const file = JSON.parse(env.files.get(GROUPS));
    assert.equal(file.version, 2);
    assert.deepEqual(file.groups.map(g => [g.name, g.members]), [["Read first", ["1/AAAA", "1/BBBB"]]]);
  });
});

describe("Groups: rules for groups and pins", function () {
  it("a new group takes its documents out of other groups and unpins them; empty groups disappear", async function () {
    const { G } = await groupsEnv();
    G.create(["1/A", "1/B"], { name: "One" });
    G.setPinnedTabs(["1/C"], true);
    G.create(["1/A", "1/B", "1/C"], { name: "Two" });
    assert.deepEqual(names(G), ["Two"]);
    assert.deepEqual(members(G, "Two"), ["1/A", "1/B", "1/C"]);
    assert.deepEqual(plain(G.data.pins), []);
  });

  it("new groups start without a name and get the first free color", async function () {
    const { G } = await groupsEnv();
    const a = G.create(["1/A"]);
    const b = G.create(["1/B"]);
    assert.equal(a.name, "", "no “Group 1”: the name is typed into the name field");
    assert.equal(b.name, "");
    assert.isTrue(G.unnamed(a));
    assert.notEqual(a.color, b.color);
    assert.deepEqual([a.color, b.color], plain(G.NEW_COLOR_ORDER.slice(0, 2)));
  });

  it("pinning a tab takes it out of its group; a pinned group stays pinned when it grows", async function () {
    const { G } = await groupsEnv();
    const g = G.create(["1/A", "1/B"], { name: "G" });
    G.setPinnedGroup(g.id, true);
    G.add(g.id, ["1/C"]);
    assert.isTrue(G.isPinnedGroup(g.id));
    assert.deepEqual(members(G, "G"), ["1/A", "1/B", "1/C"]);
    G.setPinnedTabs(["1/A"], true);
    assert.isTrue(G.isPinnedKey("1/A"));
    assert.deepEqual(members(G, "G"), ["1/B", "1/C"]);
  });

  it("moves pins and keeps their order", async function () {
    const { G } = await groupsEnv();
    G.setPinnedTabs(["1/A", "1/B", "1/C"], true);
    G.movePin({ kind: "tab", key: "1/C" }, 0);
    assert.deepEqual(plain(G.data.pins.map(p => p.key)), ["1/C", "1/A", "1/B"]);
  });

  it("“Group by” fills a group of the same name instead of making a second one", async function () {
    const { G } = await groupsEnv();
    G.create(["1/A"], { name: "2020" });
    const n = G.groupBy([{ name: "2020", keys: ["1/B"] }, { name: "2021", keys: ["1/C", null] }, { name: "empty", keys: [] }]);
    assert.equal(n, 2);
    assert.deepEqual(names(G), ["2020", "2021"]);
    assert.deepEqual(members(G, "2020"), ["1/A", "1/B"]);
  });

  it("closed documents leave their groups and pins (prune)", async function () {
    const { G } = await groupsEnv();
    G.create(["1/A", "1/B"], { name: "Half open" });
    G.create(["1/C"], { name: "Closed" });
    G.setPinnedTabs(["1/D"], true);
    G.prune(["1/A"]);
    assert.deepEqual(names(G), ["Half open"]);
    assert.deepEqual(members(G, "Half open"), ["1/A"]);
    assert.deepEqual(plain(G.data.pins), []);
  });
});

describe("Groups: undo", function () {
  it("undoes each change in one step and names it", async function () {
    const { G } = await groupsEnv();
    // Undo restores the data through sanitize(), which fills in optional fields (savedID, auto)
    const state = () => JSON.stringify(G.sanitize(JSON.parse(JSON.stringify(G.data))));
    const empty = state();
    const g = G.create(["1/A", "1/B"], { name: "G" });
    const afterCreate = state();
    G.rename(g.id, "Renamed");
    G.setColor(g.id, 5);
    assert.equal(G.undoLabel(), "Undo: " + G.SB.S("undoColor"));
    G.undo();
    G.undo();
    assert.equal(state(), afterCreate);
    assert.equal(G.get(g.id).name, "G");
    G.undo();
    assert.equal(state(), empty);
    assert.isFalse(G.canUndo());
  });

  it("keeps at most as many steps as set under undoSteps", async function () {
    const { SB, G } = await groupsEnv();
    await SB.Store.setSetting("undoSteps", 5);
    const g = G.create(["1/A"], { name: "G" });
    for (let i = 0; i < 10; i++) {
      G.rename(g.id, "Name " + i);
    }
    assert.lengthOf(G.undoStack, 5);
  });

  it("collapsing is no undo step by default; window groups and workspaces are never undone", async function () {
    const { G } = await groupsEnv();
    const g = G.create(["1/A", "1/B"], { name: "G" });
    G.setCollapsed(g.id, true);
    assert.lengthOf(G.undoStack, 1);
    G.setWindowGroups([{ keys: ["1/X", "1/Y"], selected: "1/X" }]);
    G.putWorkspace({ id: "w1", name: "Desk", tabs: ["1/A", "1/B"], groups: [] });
    G.undo();
    assert.deepEqual(names(G), []);
    assert.lengthOf(G.data.windows, 1);
    assert.lengthOf(G.data.workspaces, 1);
  });
});

describe("Groups: steps in Zotero's undo history (Zotero 11)", function () {
  /** A stand-in for Zotero.UndoHistory that keeps only what the provider reports. */
  function fakeHistory(Zotero) {
    const H = {
      providers: new Map(),
      steps: [],
      isEnabled: () => true,
      registerProvider(id, p) {
        this.providers.set(id, p);
      },
      unregisterProvider(id) {
        this.providers.delete(id);
      },
      setProviderSteps(id, { undoSteps }) {
        this.steps = undoSteps.map(s => ({ ...s }));
      },
    };
    Zotero.UndoHistory = H;
    Zotero.Libraries = { userLibraryID: 1 };
    const added = [];
    Zotero.ftl = {
      addResourceIds: ids => added.push(...ids),
      removeResourceIds: () => {},
      formatValueSync: (id, args) => (id === "better-tabs-undo-action" && added.includes("better-tabs.ftl") ? args.action : null),
    };
    Zotero.getMainWindow = () => null;
    return H;
  }

  it("reports every step with its name and takes the undo from Zotero", async function () {
    const { SB, Zotero, G } = await groupsEnv();
    const H = fakeHistory(Zotero);
    SB.UndoBridge.init();
    assert.isTrue(SB.UndoBridge.active);
    assert.isTrue(SB.UndoBridge.handlesCombo("accel+Z"), "Zotero answers Ctrl/Cmd+Z");
    assert.isFalse(SB.UndoBridge.handlesCombo("accel+alt+Z"), "a shortcut of one's own stays with Better Tabs");
    const g = G.create(["1/AAAA0000", "1/BBBB0000"], { name: "First" });
    G.rename(g.id, "Second");
    assert.deepEqual(H.steps.map(s => s.actionArgs.action), [SB.S("undoCreate"), SB.S("undoRename")]);
    assert.isBelow(H.steps[0].id, H.steps[1].id, "ids increase");
    assert.isTrue(H.providers.get("better-tabs").undo(), "the provider undoes the newest step");
    assert.equal(G.get(g.id).name, "First");
    await new Promise(r => setTimeout(r, 5));
    assert.lengthOf(H.steps, 1, "the undone step is no longer reported");
    SB.UndoBridge.shutdown();
    assert.isFalse(SB.UndoBridge.active);
    assert.isFalse(H.providers.has("better-tabs"));
  });

  it("stays with its own shortcut when Zotero has no undo history", async function () {
    const { SB, G } = await groupsEnv();
    SB.UndoBridge.init();
    assert.isFalse(SB.UndoBridge.active);
    G.create(["1/AAAA0000"], { name: "Own" });
    assert.isTrue(G.canUndo());
  });
});
