/* Start of the plugin in a fresh Zotero profile. */

/* global describe, it, before, afterEach, assert, Zotero */

import { SB, bar, win, reset, readData, dataPath, waitFor, note } from "./helpers.js";

// For all spec files (hooks at the top level belong to Mocha's root suite):
// Zotero keeps its debug output in memory; after a failed test the lines of
// Better Tabs and the errors go to the output of the run, then the memory
// is cleared for the next test.
before(function () {
  try {
    Zotero.Debug.setStore(true);
  }
  catch (e) {}
});

afterEach(async function () {
  try {
    if (this.currentTest && this.currentTest.state === "failed") {
      const text = String(await Zotero.Debug.get());
      const lines = text.split("\n").filter(l => /\[BetterTabs\]|JavaScript error|Error:|\[btabs-test\]/.test(l)).slice(-30);
      note("debug output before the failure of “" + this.currentTest.title + "”:\n  " + (lines.join("\n  ") || "(nothing)"));
    }
    Zotero.Debug.clear();
  }
  catch (e) {}
});

describe("Startup", function () {
  before(async function () {
    Zotero.debug("[BetterTabs test] Zotero " + Zotero.version + " on " + Zotero.platform);
    await waitFor(() => bar(), "the tab bar of Better Tabs", 20000);
    await reset();
  });

  it("runs and mounts its tab bar in the main window", function () {
    const sb = SB();
    assert.equal(sb.id, "better-tabs@corsiqa.github.io");
    assert.isString(sb.version);
    const container = win().document.getElementById("tab-bar-container");
    assert.isTrue(container.classList.contains("btabs-active"));
    assert.strictEqual(container.firstElementChild, bar().bar, "the bar of Better Tabs comes first in the container");
    const lib = bar().fixed.querySelector(".tab.btabs-lib");
    assert.isNotNull(lib, "the library tab is drawn");
    assert.equal(lib.dataset.id, "zotero-pane");
  });

  it("stores only the changed settings in its data folder", async function () {
    // reset() set the language and switched animations off; everything else is at its default
    const file = await waitFor(() => readData("settings.json"), dataPath("settings.json"));
    assert.equal(file.version, 4);
    assert.deepEqual(file.settings, { language: "en", animations: false });
  });

  it("knows the tab functions of the running Zotero", function () {
    // tabs-api.js detects them once; the description goes to the debug output
    const text = SB().TabsAPI.describe();
    assert.isString(text);
    assert.isAbove(text.length, 0);
  });
});
