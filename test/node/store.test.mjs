// Settings store (content/core.js, BetterTabs.Store): validation, migration,
// “only changed values are stored”, backup, export and import.
import { assert } from "chai";
import { load, loadWithStore, plain, SETTINGS } from "./sandbox.mjs";

const stored = env => JSON.parse(env.files.get(SETTINGS));

describe("Store: validation", function () {
  it("keeps only known keys and replaces invalid values with the default", function () {
    const { SB } = load();
    const out = SB.Store.sanitize({
      version: 4,
      settings: { unknownKey: 1, titleFormat: "bogus", pinEnabled: "yes", titleParts: ["year", "nope", "year", 5], tabMinWidth: "120" },
    });
    assert.notProperty(out.settings, "unknownKey");
    assert.equal(out.settings.titleFormat, SB.SCHEMA.titleFormat.def);
    assert.equal(out.settings.pinEnabled, SB.SCHEMA.pinEnabled.def);
    assert.deepEqual(plain(out.settings.titleParts), ["year"]);
    assert.strictEqual(out.settings.tabMinWidth, 120);
    assert.equal(out.version, 11);
    // Every key of the schema has a value
    assert.sameMembers(Object.keys(out.settings), Object.keys(SB.SCHEMA));
  });

  it("clamps numbers to their range and keeps the maximum width above the minimum", function () {
    const { SB } = load();
    const rule = SB.SCHEMA.undoSteps;
    const out = SB.Store.sanitize({ version: 4, settings: { undoSteps: 100000, tabMinWidth: 300, tabMaxWidth: 150 } });
    assert.equal(out.settings.undoSteps, rule.max);
    assert.equal(out.settings.tabMinWidth, 300);
    assert.equal(out.settings.tabMaxWidth, 300);
    assert.equal(SB.Store.sanitize({ version: 4, settings: { undoSteps: -3 } }).settings.undoSteps, rule.min);
  });

  it("drops invalid colors and shortcuts of unknown actions", function () {
    const { SB } = load();
    const out = SB.Store.sanitize({
      version: 4,
      settings: { progressColor: "red-ish", customPalette: ["#ABCDEF", "nope", "#abcdef", "#123456"], shortcuts: { undo: "shift+accel+z", noSuchAction: "accel+K" } },
    });
    assert.equal(out.settings.progressColor, SB.SCHEMA.progressColor.def);
    assert.deepEqual(plain(out.settings.customPalette), ["#abcdef", "#123456"]);
    assert.deepEqual(plain(out.settings.shortcuts), { undo: "accel+shift+Z" });
  });
});

describe("Store: settings.json", function () {
  it("stores only values that differ from the default", async function () {
    const env = await loadWithStore();
    const { SB } = env;
    assert.deepEqual(stored(env).settings, {}, "a new installation stores no values");
    await SB.Store.setSetting("titleFormat", "parts");
    await SB.Store.setSetting("undoSteps", 12);
    assert.deepEqual(stored(env).settings, { titleFormat: "parts", undoSteps: 12 });
    await SB.Store.setSetting("titleFormat", SB.SCHEMA.titleFormat.def);
    assert.deepEqual(stored(env).settings, { undoSteps: 12 }, "a value set back to the default is no longer stored");
    assert.equal(SB.setting("titleFormat"), SB.SCHEMA.titleFormat.def);
  });

  it("keeps the previous file as settings.json.bak and tells listeners about the key", async function () {
    const env = await loadWithStore();
    const heard = [];
    env.SB.Store.onChange((what, key) => heard.push(what + ":" + key));
    await env.SB.Store.setSetting("pinEnabled", false);
    const before = env.files.get(SETTINGS);
    await env.SB.Store.setSetting("groupsEnabled", false);
    assert.equal(env.files.get(SETTINGS + ".bak"), before);
    assert.deepEqual(heard, ["settings:pinEnabled", "settings:groupsEnabled"]);
  });

  it("rejects unknown keys when setting a value", async function () {
    const { SB } = await loadWithStore();
    let error = null;
    try {
      await SB.Store.setSetting("noSuchSetting", 1);
    }
    catch (e) {
      error = e;
    }
    assert.match(String(error && error.message), /unknown setting/);
  });

  it("sets a broken settings.json aside and starts with the defaults", async function () {
    const env = await loadWithStore({ files: { [SETTINGS]: "{ broken" } });
    const broken = [...env.files.keys()].filter(p => p.startsWith(SETTINGS + ".broken-"));
    assert.lengthOf(broken, 1);
    assert.equal(env.files.get(broken[0]), "{ broken");
    assert.equal(env.SB.setting("titleFormat"), env.SB.SCHEMA.titleFormat.def);
    assert.deepEqual(stored(env), { version: 11, settings: {} });
  });

  it("resets all settings but keeps the language", async function () {
    const { SB } = await loadWithStore();
    await SB.Store.setSettings({ language: "de", titleFormat: "parts", pinEnabled: false });
    await SB.Store.resetSettings();
    assert.equal(SB.setting("language"), "de");
    assert.equal(SB.setting("titleFormat"), SB.SCHEMA.titleFormat.def);
    assert.equal(SB.setting("pinEnabled"), SB.SCHEMA.pinEnabled.def);
  });
});

describe("Store: migration of older files", function () {
  it("brings version 1 data to version 4 and rewrites the file", async function () {
    const old = {
      version: 1,
      settings: {
        // Up to version 3 every value was stored; old defaults become the new ones
        animationDuration: 240,
        hoverPreviewHeight: 160,
        // Fifteenth iteration: one setting for the icon
        showIcon: false,
        // Before the fifth iteration: surface and marker per state
        headExpandedSurface: "fill",
        headCollapsedSurface: "none",
        headCollapsedMarker: "dot",
        memberStyle: "edge",
        // A value that was valid then and now
        titleFormat: "parts",
      },
    };
    const raw = JSON.stringify(old);
    const env = await loadWithStore({ files: { [SETTINGS]: raw } });
    const { SB } = env;
    assert.equal(SB.setting("animationDuration"), SB.SCHEMA.animationDuration.def);
    assert.equal(SB.setting("hoverPreviewHeight"), SB.SCHEMA.hoverPreviewHeight.def);
    assert.equal(SB.setting("tabIcon"), "none");
    assert.equal(SB.setting("headStyle"), "fill");
    assert.equal(SB.setting("headStyleCollapsed"), "dot");
    assert.equal(SB.setting("memberStyle"), "barLeft");
    assert.equal(SB.setting("titleFormat"), "parts");
    const file = stored(env);
    assert.equal(file.version, 11);
    assert.notProperty(file.settings, "showIcon");
    assert.notProperty(file.settings, "animationDuration");
    assert.equal(env.files.get(SETTINGS + ".bak"), raw, "the old file is kept as a backup");
  });

  it("turns the icon checkbox and the collapsed style checkbox into one choice each (version 10), with a backup", async function () {
    const raw = JSON.stringify({ version: 9, settings: { groupHeadIcon: false, groupIcon: "grid", headCollapsedDiffers: true } });
    const env = await loadWithStore({ files: { [SETTINGS]: raw } });
    const { SB } = env;
    assert.equal(SB.setting("groupIcon"), "off", "the icon switched off becomes the value “off”");
    assert.equal(SB.setting("headStyleCollapsed"), "fill", "a different look with the old default style");
    const file = stored(env);
    assert.notProperty(file.settings, "groupHeadIcon");
    assert.notProperty(file.settings, "headCollapsedDiffers");
    assert.equal(env.files.get(SETTINGS + ".bak"), raw, "the old file is kept as a backup");
    const same = SB.Store.sanitize({ version: 9, settings: { headStyleCollapsed: "dot" } }).settings;
    assert.equal(same.headStyleCollapsed, "same", "a style that was not in use is dropped");
    const kept = SB.Store.sanitize({ version: 9, settings: { headCollapsedDiffers: true, headStyleCollapsed: "dot", groupIcon: "grid" } }).settings;
    assert.equal(kept.headStyleCollapsed, "dot");
    assert.equal(kept.groupIcon, "grid");
  });

  it("lets a stored former default duration of animations follow the new default of 160 ms (version 11), with a backup", async function () {
    for (const old of [120, 200]) {
      const raw = JSON.stringify({ version: 10, settings: { animationDuration: old, titleFormat: "citation" } });
      const env = await loadWithStore({ files: { [SETTINGS]: raw } });
      assert.equal(env.SB.setting("animationDuration"), 160, old + " ms becomes the default");
      assert.notProperty(stored(env).settings, "animationDuration");
      assert.equal(env.files.get(SETTINGS + ".bak"), raw, "the old file is kept as a backup");
    }
    const kept = (await loadWithStore({ files: { [SETTINGS]: JSON.stringify({ version: 10, settings: { animationDuration: 300 } }) } })).SB;
    assert.equal(kept.setting("animationDuration"), 300, "a chosen duration stays");
  });

  it("does not rewrite a current file", async function () {
    const raw = JSON.stringify({ version: 11, settings: { titleFormat: "citation" } }, null, 2);
    const env = await loadWithStore({ files: { [SETTINGS]: raw } });
    assert.equal(env.files.get(SETTINGS), raw);
    assert.isFalse(env.files.has(SETTINGS + ".bak"));
  });
});

describe("Store: functions with switches of their own (twenty-third iteration)", function () {
  it("turns the old value “off” of the automatic grouping into the switch, other values switch it on", function () {
    const { SB } = load();
    const off = SB.Store.sanitize({ version: 4, settings: { autoGroup: "off" } }).settings;
    assert.isFalse(off.autoGroupEnabled);
    assert.equal(off.autoGroup, "collection");
    const on = SB.Store.sanitize({ version: 4, settings: { autoGroup: "tags" } }).settings;
    assert.isTrue(on.autoGroupEnabled);
    assert.equal(on.autoGroup, "tags");
  });

  it("switches the windows on for whoever used one of their parts, and keeps a part that was off", function () {
    const { SB } = load();
    const out = SB.Store.sanitize({ version: 4, settings: { windowTabBar: true } }).settings;
    assert.isTrue(out.windowsEnabled);
    assert.isTrue(out.windowTabBar);
    assert.isFalse(out.windowTearOff);
    assert.isFalse(SB.Store.sanitize({ version: 4, settings: {} }).settings.windowsEnabled);
  });

  it("lets a function that is off act on its settings, and keeps their values", async function () {
    const { SB } = await loadWithStore();
    await SB.Store.setSettings({ autoGroupEnabled: false, autoGroup: "tags", windowsEnabled: false, windowTabBar: true });
    assert.equal(SB.setting("autoGroup"), "off");
    assert.equal(SB.rawSetting("autoGroup"), "tags");
    assert.isFalse(SB.setting("windowTabBar"));
    await SB.Store.setSettings({ autoGroupEnabled: true, windowsEnabled: true });
    assert.equal(SB.setting("autoGroup"), "tags");
    assert.isTrue(SB.setting("windowTabBar"));
  });

  it("gives actions their default shortcut again where an old map holds an empty one", function () {
    const { SB } = load();
    const out = SB.Store.sanitize({ version: 4, settings: { shortcuts: { undo: "", nextGroup: "", searchTabs: "accel+shift+K", pinTab: "" } } }).settings;
    assert.deepEqual(out.shortcuts, { searchTabs: "accel+shift+K", pinTab: "" });
    // From version 5 on, an empty shortcut is a choice
    const now = SB.Store.sanitize({ version: 5, settings: { shortcuts: { undo: "" } } }).settings;
    assert.deepEqual(now.shortcuts, { undo: "" });
  });
});

describe("Store: one choice for the number of tabs, accent color (twenty-fifth iteration)", function () {
  it("turns the switch and the position of the number of tabs into one choice", function () {
    const { SB } = load();
    const S = v => SB.Store.sanitize({ version: 5, settings: v }).settings;
    assert.equal(S({ groupCount: true }).groupCount, "after");
    assert.equal(S({ groupCount: true, groupCountPosition: "badge" }).groupCount, "badge");
    assert.equal(S({ groupCount: false }).groupCount, "off");
    assert.equal(S({}).groupCount, "off");
    assert.notProperty(S({ groupCountPosition: "badge" }), "groupCountPosition");
  });

  it("keeps gray icons and makes Zotero Blue the accent color", function () {
    const { SB } = load();
    const S = v => SB.Store.sanitize({ version: 5, settings: v }).settings;
    assert.equal(S({ iconColor: "none" }).iconColor, "gray");
    // Twenty-sixth iteration: the highlight of the open pinned group is a choice (ring by default)
    assert.equal(S({ pinActiveMark: true }).pinActiveMark, "ring");
    assert.equal(S({ pinActiveMark: false }).pinActiveMark, "off");
    assert.equal(S({}).pinActiveMark, "ring");
    assert.equal(S({}).guestStyle, "member");
    // Version 7: five steps of half a pixel; an old strength keeps its width (old step × 0.5 px)
    assert.equal(S({ markSize: 3 }).markSize, 2);
    assert.equal(S({ markSize: 1 }).markSize, 1);
    assert.equal(S({ markSize: 10 }).markSize, 5);
    assert.equal(SB.Store.sanitize({ version: 7, settings: { markSize: 4 } }).settings.markSize, 4);
    // Zotero Blue by default for all plugins (design system 1.6, decision of 2026-12-06)
    assert.equal(S({}).accentMode, "zotero");
    assert.equal(S({}).iconColor, "accent");
  });
});

describe("Store: export and import", function () {
  it("exports without the local values and imports only known keys", async function () {
    const { SB } = await loadWithStore();
    await SB.Store.setSettings({ titleFormat: "citation", uiTab: "groups", conflictDismissed: ["x"] });
    const exported = plain(SB.Store.exportSettings());
    assert.equal(exported.format, "better-tabs-settings");
    for (const key of SB.Store.LOCAL) {
      assert.notProperty(exported.settings, key);
    }
    assert.equal(exported.settings.titleFormat, "citation");

    const fresh = await loadWithStore();
    const n = await fresh.SB.Store.importSettings({ format: "better-tabs-settings", version: 1, settings: { titleFormat: "parts", uiTab: "about", bogus: 1, undoSteps: 7 } });
    assert.equal(n, 2);
    assert.equal(fresh.SB.setting("titleFormat"), "parts");
    assert.equal(fresh.SB.setting("undoSteps"), 7);
    assert.equal(fresh.SB.setting("uiTab"), fresh.SB.SCHEMA.uiTab.def, "local values are not imported");
  });

  it("refuses a file that is not a settings export", async function () {
    const { SB } = await loadWithStore();
    let error = null;
    try {
      await SB.Store.importSettings({ format: "something-else", settings: {} });
    }
    catch (e) {
      error = e;
    }
    assert.isNotNull(error);
  });
});

describe("Store: unfolding, delays and tab widths (twenty-eighth iteration)", function () {
  it("turns the switches of the card “Unfold on Hover” into one choice per element", function () {
    const { SB } = load();
    const S = v => SB.Store.sanitize({ version: 7, settings: v }).settings;
    const def = S({});
    assert.equal(def.libUnfold, "push");
    assert.equal(def.pinUnfold, "push");
    assert.equal(def.pinGroupUnfold, "push");
    const overlay = S({ pinUnfold: "overlay", libUnfold: "overlay" });
    assert.equal(overlay.pinUnfold, "overlay");
    assert.equal(overlay.pinGroupUnfold, "overlay");
    assert.equal(overlay.libUnfold, "overlay");
    const off = S({ unfoldEnabled: false });
    assert.equal(off.libUnfold, "off");
    assert.equal(off.pinUnfold, "off");
    assert.equal(off.pinGroupUnfold, "off");
    const pinOff = S({ pinHoverExpand: false });
    assert.equal(pinOff.pinUnfold, "off");
    assert.equal(pinOff.libUnfold, "push");
    for (const k of ["unfoldEnabled", "libHoverExpand", "pinHoverExpand"]) {
      assert.notProperty(def, k);
    }
  });

  it("sets the delays one by one where one was changed by hand, and resets the reading progress once", function () {
    const { SB } = load();
    const S = v => SB.Store.sanitize({ version: 7, settings: v }).settings;
    assert.isFalse(S({}).delaysSeparate);
    const own = S({ popoutDelay: 400 });
    assert.isTrue(own.delaysSeparate);
    assert.equal(own.popoutDelay, 400);
    assert.isFalse(S({ readingProgress: true }).readingProgress);
    assert.isTrue(SB.Store.sanitize({ version: 8, settings: { readingProgress: true } }).settings.readingProgress);
    assert.isTrue(S({}).ignoreReducedMotion);
  });

  it("uses one delay for all pop-ups unless they are set one by one", async function () {
    const { SB } = await loadWithStore();
    await SB.Store.setSettings({ hoverDelay: 300, tooltipDelay: 0, popoutDelay: 500 });
    assert.equal(SB.delay("tooltip"), 300);
    assert.equal(SB.delay("popout"), 300);
    await SB.Store.setSettings({ delaysSeparate: true });
    assert.equal(SB.delay("tooltip"), 0);
    assert.equal(SB.delay("popout"), 500);
    assert.equal(SB.delay("unfold"), SB.SCHEMA.pinnedNameDelay.def);
  });

  it("imports an export from before the twenty-eighth iteration with its unfolding", async function () {
    const { SB } = await loadWithStore();
    await SB.Store.importSettings({ format: "better-tabs-settings", version: 1, settings: { unfoldEnabled: true, libHoverExpand: false, pinUnfold: "overlay", readingProgress: true } });
    assert.equal(SB.setting("libUnfold"), "off");
    assert.equal(SB.setting("pinUnfold"), "overlay");
    assert.equal(SB.setting("pinGroupUnfold"), "overlay");
    assert.isTrue(SB.setting("readingProgress"));
  });
});

describe("Store: card “Menus” (twenty-ninth iteration)", function () {
  it("turns the switch of the card “Open Collections” into its two menu entries", function () {
    const { SB } = load();
    const S = v => SB.Store.sanitize({ version: 8, settings: v }).settings;
    assert.isTrue(S({}).menuCollectionOpenAll);
    const off = S({ collectionMenu: false });
    assert.isFalse(off.menuCollectionOpenAll);
    assert.isFalse(off.menuCollectionOpenGroup);
    assert.notProperty(off, "collectionMenu");
    assert.isTrue(S({ collectionMenu: true }).menuCollectionOpenGroup);
  });

  it("has every menu entry on by default", function () {
    const { SB } = load();
    for (const k of Object.keys(SB.SCHEMA).filter(k => /^menu[A-Z]/.test(k))) {
      assert.isTrue(SB.SCHEMA[k].def, k);
    }
  });
});
