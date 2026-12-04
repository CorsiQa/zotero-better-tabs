/* Settings in a real Zotero: settings.json on disk, migration when the file
 * is read, and the switch between the tab bar of Better Tabs and Zotero's. */

/* global describe, it, beforeEach, after, assert, IOUtils */

import { SB, bar, win, reset, readData, dataPath, waitFor, openDocs, tabNode } from "./helpers.js";

describe("Settings", function () {
  beforeEach(async function () {
    await reset();
  });

  after(async function () {
    await reset();
  });

  it("writes a changed value to settings.json and removes it again at the default", async function () {
    const Store = SB().Store;
    await Store.setSetting("titleFormat", "citation");
    let file = await readData("settings.json");
    assert.equal(file.settings.titleFormat, "citation");
    await Store.setSetting("titleFormat", SB().SCHEMA.titleFormat.def);
    file = await readData("settings.json");
    assert.notProperty(file.settings, "titleFormat");
  });

  it("migrates an old settings.json when it reads the file", async function () {
    const Store = SB().Store;
    const old = { version: 1, settings: { showIcon: false, animationDuration: 240, titleFormat: "parts", language: "en" } };
    await IOUtils.writeUTF8(dataPath("settings.json"), JSON.stringify(old));
    Store._lastRaw = null;
    await Store.init();
    assert.equal(SB().setting("tabIcon"), "none");
    assert.equal(SB().setting("animationDuration"), SB().SCHEMA.animationDuration.def);
    assert.equal(SB().setting("titleFormat"), "parts");
    const file = await readData("settings.json");
    assert.equal(file.version, Store.sanitize(null).version, "written in the current data version");
    assert.deepEqual(file.settings, { language: "en", titleFormat: "parts", tabIcon: "none" });
    const backup = JSON.parse(await IOUtils.readUTF8(dataPath("settings.json.bak")));
    assert.equal(backup.version, 1, "the old file is kept as settings.json.bak");
  });

  it("applies a setting to the open tab bar at once", async function () {
    const [doc] = await openDocs(1);
    await SB().Store.setSetting("tabIcon", "none");
    await waitFor(() => bar().bar.classList.contains("btabs-noicon"), "the tab bar to switch the icons off");
    const icon = tabNode(doc.id).querySelector(".tab-icon");
    assert.equal(win().getComputedStyle(icon).display, "none");
  });

  it("gives the tab bar back to Zotero when it is switched off, and mounts it again", async function () {
    const container = win().document.getElementById("tab-bar-container");
    await SB().Store.setSetting("customTabBar", false);
    await waitFor(() => !bar() && !container.querySelector(".btabs-tabbar"), "the tab bar of Better Tabs to go");
    assert.isFalse(container.classList.contains("btabs-active"));
    await SB().Store.setSetting("customTabBar", true);
    await waitFor(() => bar() && container.firstElementChild === bar().bar, "the tab bar of Better Tabs to come back");
  });
});
