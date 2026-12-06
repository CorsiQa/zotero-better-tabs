/* The library tab unfolds on hover to its whole label (path of the collection), whatever its width setting
 * (flexible, fixed, fitting) and the way of unfolding (push, overlay). Needs a real pointer: Gecko's
 * windowUtils.sendMouseEvent (not in every version). */

/* global describe, it, before, after, assert, Zotero */

import { SB, bar, win, reset, waitFor, settle, sleep } from "./helpers.js";

describe("Library tab: unfolding on hover", function () {
  this.timeout(120000);
  const made = [];

  before(async function () {
    await reset();
    // A long path: three levels with long names
    let parentID = null;
    for (const name of ["A collection with a rather long name", "Its subcollection with a long name too", "And the deepest one"]) {
      const c = new Zotero.Collection();
      c.libraryID = Zotero.Libraries.userLibraryID;
      c.name = name;
      if (parentID) {
        c.parentID = parentID;
      }
      await c.saveTx();
      made.push(c);
      parentID = c.id;
    }
    win().Zotero_Tabs.select("zotero-pane");
    await win().ZoteroPane.collectionsView.selectByID("C" + parentID);
    await waitFor(() => {
      const lib = bar() && bar().fixed.querySelector(".tab.btabs-lib");
      return lib && /deepest/.test(lib.textContent) && lib;
    }, "the path in the library tab");
  });

  after(async function () {
    const utils = win().windowUtils;
    utils && typeof utils.sendMouseEvent === "function" && utils.sendMouseEvent("mousemove", 5, win().innerHeight - 5, 0, 0, 0);
    await win().ZoteroPane.collectionsView.selectLibrary(Zotero.Libraries.userLibraryID);
    for (const c of made.reverse()) {
      await c.eraseTx();
    }
    await reset();
  });

  const cases = [
    { libWidthMode: "flexible", libUnfold: "push" },
    { libWidthMode: "flexible", libUnfold: "overlay" },
    { libWidthMode: "fixed", libWidth: 120, libUnfold: "push" },
    { libWidthMode: "fixed", libWidth: 120, libUnfold: "overlay" },
    { libMode: "square", libUnfold: "push" },
    { libMode: "square", libUnfold: "overlay" },
  ];
  for (const c of cases) {
    it("shows the whole path: " + JSON.stringify(c), async function () {
      const utils = win().windowUtils;
      if (!utils || typeof utils.sendMouseEvent !== "function") {
        this.skip();
      }
      const move = (x, y) => utils.sendMouseEvent("mousemove", x, y, 0, 0, 0);
      move(5, win().innerHeight - 5);
      await SB().Store.setSettings({ libMode: "tab", libWidthMode: "flexible", libWidth: 180, libPath: true, ...c });
      await settle(300);
      const lib = bar().fixed.querySelector(".tab.btabs-lib");
      const r = lib.getBoundingClientRect();
      move(r.left + Math.min(30, r.width / 2), r.top + r.height / 2);
      await sleep(1500);
      const pop = lib.querySelector(":scope > .btabs-libpop");
      const popOn = pop && win().getComputedStyle(pop).display !== "none" && parseFloat(win().getComputedStyle(pop).opacity) > 0.9;
      let full;
      let detail;
      if (popOn) {
        const text = pop.querySelector(".btabs-libpop-text");
        full = text.scrollWidth <= text.clientWidth + 1;
        detail = `label ${text.clientWidth} of ${text.scrollWidth} px (overlay)`;
      }
      else {
        const name = lib.querySelector(":scope > .tab-name");
        full = name.scrollWidth <= name.clientWidth + 1;
        detail = `label ${name.clientWidth} of ${name.scrollWidth} px, tab ${lib.offsetWidth} px, unfold ${lib.style.getPropertyValue("--btabs-unfold")}, `
          + `classes ${lib.className}`;
      }
      move(5, win().innerHeight - 5);
      await sleep(400);
      assert.isTrue(full, "the whole path is to be seen: " + detail);
    });
  }
});
