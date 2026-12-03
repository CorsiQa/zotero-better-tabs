/* Start of the plugin in a fresh Zotero profile. */

/* global describe, it, before, afterEach, assert, Zotero */

import { SB, bar, win, reset, readData, dataPath, waitFor, note, memoryMB, runnerToFront } from "./helpers.js";

// For all spec files (hooks at the top level belong to Mocha's root suite):
// the last log lines and errors of Better Tabs are kept in a small ring
// buffer; after a failed test they go to the output of the run. (Zotero's
// own debug store is not used: at the test profile's debug level it keeps
// far too much in memory.)
const ring = [];
before(function () {
  const sb = SB();
  const log = sb.log;
  const logError = sb.logError;
  const keep = (line) => {
    ring.push(new Date().toISOString().slice(11, 23) + " " + line);
    if (ring.length > 40) {
      ring.shift();
    }
  };
  sb.log = function (msg) {
    keep(String(msg));
    return log.call(this, msg);
  };
  sb.logError = function (e) {
    keep("Error: " + String(e && e.stack ? e.stack : e).split("\n").slice(0, 4).join(" | "));
    return logError.call(this, e);
  };
});

afterEach(async function () {
  const t = this.currentTest;
  if (t && t.state === "failed") {
    note("log of Better Tabs before the failure of “" + t.title + "”:\n  " + (ring.join("\n  ") || "(nothing)"));
  }
  ring.length = 0;
  // A slow test: how much memory Zotero uses (the test machines have a few GB)
  if (t && (t.state === "failed" || t.duration > 8000)) {
    note("memory after “" + t.title + "”: " + (await memoryMB()) + " MB");
  }
  runnerToFront();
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
    // reset() set the language and switched animations off; everything else is at its default (the notice about
    // reduced motion was checked once at the start)
    const file = await waitFor(() => readData("settings.json"), dataPath("settings.json"));
    assert.equal(file.version, SB().Store.sanitize(null).version);
    assert.deepEqual(file.settings, { language: "en", animations: false, motionNoticeShown: true });
  });

  it("knows the tab functions of the running Zotero", function () {
    // tabs-api.js detects them once; the description goes to the debug output
    const text = SB().TabsAPI.describe();
    assert.isString(text);
    assert.isAbove(text.length, 0);
  });
});
