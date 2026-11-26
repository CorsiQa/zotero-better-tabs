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
    assert.equal(out.version, 4);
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
    await SB.Store.setSetting("titleFormat", "citation");
    await SB.Store.setSetting("undoSteps", 12);
    assert.deepEqual(stored(env).settings, { titleFormat: "citation", undoSteps: 12 });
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
    assert.deepEqual(stored(env), { version: 4, settings: {} });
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
    assert.equal(SB.setting("headCollapsedDiffers"), true);
    assert.equal(SB.setting("headStyleCollapsed"), "dot");
    assert.equal(SB.setting("memberStyle"), "barLeft");
    assert.equal(SB.setting("titleFormat"), "parts");
    const file = stored(env);
    assert.equal(file.version, 4);
    assert.notProperty(file.settings, "showIcon");
    assert.notProperty(file.settings, "animationDuration");
    assert.equal(env.files.get(SETTINGS + ".bak"), raw, "the old file is kept as a backup");
  });

  it("does not rewrite a current file", async function () {
    const raw = JSON.stringify({ version: 4, settings: { titleFormat: "citation" } }, null, 2);
    const env = await loadWithStore({ files: { [SETTINGS]: raw } });
    assert.equal(env.files.get(SETTINGS), raw);
    assert.isFalse(env.files.has(SETTINGS + ".bak"));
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
