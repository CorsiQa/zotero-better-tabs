/* Markings of groups after the layout, the gray frame, the menus of the
 * action button and of Zotero's menu “View”, the settings window (advanced
 * settings, one preview for all tabs, size) and the preview that can be
 * scrolled (H3). */

/* global describe, it, beforeEach, after, assert, Zotero, Services */

import {
  SB, G, bar, win, reset, openDocs, waitFor, headNode, tabNode, settle, sleep,
} from "./helpers.js";

const box = el => el.getBoundingClientRect();

/** Zotero's settings window on the pane of Better Tabs, once its page is drawn. */
async function openSettings() {
  SB().openPrefs();
  const pw = await waitFor(() => {
    const w = Services.wm.getMostRecentWindow("zotero:pref");
    return w && w.document.readyState === "complete" ? w : null;
  }, "Zotero's settings window", 20000);
  const root = await waitFor(() => {
    const r = pw.document.getElementById("btabs-root");
    return r && r.hasAttribute("data-ready") && r.querySelector(".btabs-card") ? r : null;
  }, "the page of Better Tabs in the settings", 20000);
  return { pw, root, pane: SB().Prefs.current };
}

function closeSettings() {
  const w = Services.wm.getMostRecentWindow("zotero:pref");
  w && w.close();
}

describe("Markings, menus and the settings window", function () {
  this.timeout(60000);

  beforeEach(async function () {
    await reset();
  });

  after(async function () {
    closeSettings();
    await reset();
  });

  it("places the continuous line of a new group under the whole group, also beside another group", async function () {
    await SB().Store.setSettings({ memberStyle: "line", headStyle: "border", animations: true });
    const docs = await openDocs(5);
    win().Zotero_Tabs.select(docs[4].id);
    const a = G().create([docs[0].key, docs[1].key], { name: "First" });
    const b = G().create([docs[2].key, docs[3].key], { name: "Second" });
    const check = (g, first, last) => {
      const span = bar().areas.get(g.id);
      if (!span) {
        return false;
      }
      const s = box(span);
      const h = box(headNode(g.id));
      const l = box(tabNode(last.id));
      return Math.abs(s.left - h.left) < 1.5 && Math.abs(s.right - l.right) < 1.5;
    };
    await waitFor(() => check(a, docs[0], docs[1]) && check(b, docs[2], docs[3]), "both lines to span exactly their groups",
      5000, 50, () => [a, b].map(g => bar().areas.get(g.id) && JSON.stringify(box(bar().areas.get(g.id)))).join(" "));
    // The lines of neighboring groups do not overlap
    assert.isAtMost(box(bar().areas.get(a.id)).right, box(bar().areas.get(b.id)).left + 0.5);
  });

  it("draws a bar on the left of the group tab and the continuous line each as on their own", async function () {
    await SB().Store.setSettings({ memberStyle: "line", headStyle: "barLeft" });
    const docs = await openDocs(5);
    win().Zotero_Tabs.select(docs[4].id);
    const a = G().create([docs[0].key, docs[1].key], { name: "Left" });
    const b = G().create([docs[2].key, docs[3].key], { name: "Right" });
    await waitFor(() => bar().areas.get(a.id) && bar().areas.get(b.id), "the lines of both groups");
    for (const g of [a, b]) {
      const span = bar().areas.get(g.id);
      assert.equal(span.className, "btabs-area btabs-span btabs-span-line", "a plain line");
      const sh = win().getComputedStyle(span).boxShadow;
      assert.match(sh, /^(rgba?|color)\([^)]*\) 0px [0-9.]+px 0px 0px/, "a line below only: " + sh);
    }
    // Both group tabs draw their bar on the left the same way
    const shadows = [a, b].map(g => win().getComputedStyle(headNode(g.id)).boxShadow);
    assert.match(shadows[0], /-[0-9.]+px 0px 0px 0px/, "a bar on the left: " + shadows[0]);
    const plain = sh => sh.replace(/(rgba?|color)\([^)]*\)/g, "c");
    assert.equal(plain(shadows[0]), plain(shadows[1]));
  });

  it("draws the bars outside the tab and a gray frame around the tabs when switched on", async function () {
    await SB().Store.setSettings({ memberStyle: "barBottom", tabFrame: true, tabFrameStrength: 40 });
    const docs = await openDocs(3);
    G().create([docs[0].key, docs[1].key], { name: "Frame" });
    await settle(200);
    assert.isTrue(bar().bar.classList.contains("btabs-frame"));
    const member = win().getComputedStyle(tabNode(docs[0].id)).boxShadow;
    const plain = win().getComputedStyle(tabNode(docs[2].id)).boxShadow;
    // The tab outside the group: the frame only (an inset shadow); the member: frame and the bar below
    assert.match(plain, /inset/);
    assert.match(member, /inset/);
    assert.notEqual(member, plain);
    assert.equal(tabNode(docs[0].id).querySelectorAll(".btabs-edge").length, 0, "no bar inside the tab");
  });

  it("ends the action menu with the settings and puts its entries into Zotero's menu “View”", async function () {
    await openDocs(2);
    const doc = win().document;
    const menu = doc.getElementById("btabs-view-actions");
    assert.isOk(menu, "the entry in “View”");
    assert.equal(menu.previousElementSibling && menu.previousElementSibling.id, "show-tabs-menu");
    assert.equal(menu.nextElementSibling && menu.nextElementSibling.id, "btabs-view-prefs");
    const popup = doc.getElementById("btabs-view-actions-popup");
    popup.dispatchEvent(new (win().Event)("popupshowing"));
    const items = [...popup.children];
    assert.isAbove(items.length, 8);
    const last = items[items.length - 1];
    assert.equal(last.getAttribute("label"), SB().S("actSettings"));
    assert.equal(items[items.length - 2].localName, "menuseparator");
  });

  it("shows only the basic settings until the advanced ones are switched on, and one preview in every tab", async function () {
    await SB().Store.setSettings({ uiAdvanced: false, markSize: 5 });
    const { pw, root, pane } = await openSettings();
    try {
      // Hidden: advanced rows, also a changed one; nothing points to them but a dot at the switch
      assert.isAbove(root.querySelectorAll(".btabs-adv-hidden").length, 5);
      assert.equal(root.querySelectorAll(".btabs-adv-more, .btabs-adv-kept").length, 0);
      assert.isOk(root.querySelector(".btabs-adv-toggle .btabs-adv-dot"), "a dot: a hidden value differs from its default");
      // The card of the reading progress (all advanced, at its defaults) is hidden
      const progress = [...root.querySelectorAll(".btabs-card")].find(c => c.dataset.title === SB().S("secProgress"));
      assert.isTrue(progress.classList.contains("btabs-adv-hidden"));
      // One preview, moved into the open tab
      assert.equal(root.querySelectorAll(".btabs-pv-wrap").length, 1);
      pane.showTab("groups");
      assert.isTrue(pane.panels.get("groups").contains(root.querySelector(".btabs-pv-wrap")));
      pane.showTab("tabs");
      assert.isTrue(pane.panels.get("tabs").contains(root.querySelector(".btabs-pv-wrap")));
      // The switch shows everything
      root.querySelector(".btabs-adv-toggle .btabs-switch").click();
      await waitFor(() => SB().setting("uiAdvanced") === true && !pw.document.querySelector("#btabs-root .btabs-adv-hidden"), "all settings to show");
      // Size of the window: the whole page wide, three quarters of the screen high
      const scr = pw.screen;
      const want = Math.min(scr.availHeight, Math.round(scr.availHeight * 3 / 4));
      if (scr.availHeight >= 900) {
        assert.closeTo(pw.outerHeight, want, 4);
      }
      else {
        // Small screens (Windows test machine 1024 × 768): Zotero's settings window has a smallest height of its own
        assert.isAtLeast(pw.outerHeight, want - 4);
        assert.isAtMost(pw.outerHeight, scr.availHeight);
      }
      const r = pw.document.getElementById("btabs-root").getBoundingClientRect();
      const full = SB().Prefs.current.pageMaxWidth();
      if (scr.availWidth >= r.left + full + 60) {
        assert.isAtLeast(Math.round(r.width), Math.floor(full) - 2, "the page at its full width (" + full + " px)");
      }
    }
    finally {
      pw.close();
      await SB().Store.setSettings({ uiAdvanced: false });
    }
  });

  it("scrolls through the pages of a document in the preview and shows the page number", async function () {
    await SB().Store.setSettings({ hoverPreview: true, hoverPreviewScroll: true, hoverPreviewSize: "page", hoverPreviewPageWidth: 200 });
    const [doc] = await openDocs(1, "Pages", { pages: 4 });
    const pic = await waitFor(() => SB().Previews.get(doc.att.id), "the preview of the first page", 30000);
    const fig = bar().hover.figure(pic);
    bar().bar.append(fig.fig);
    try {
      const scroller = await waitFor(() => fig.fig.querySelector(".btabs-hps-scroll"), "the view of the pages");
      const no = fig.fig.querySelector(".btabs-hps-no");
      await waitFor(() => no.textContent === "1", "page 1");
      scroller.scrollTop = scroller.scrollHeight;
      await waitFor(() => fig.fig.querySelectorAll(".btabs-hps-page").length === 4, "four pages and no more", 30000, 100,
        () => fig.fig.querySelectorAll(".btabs-hps-page").length + " pages");
      scroller.scrollTop = scroller.scrollHeight;
      await waitFor(() => no.textContent === "4", "page 4 below left", 10000, 100, () => no.textContent);
      await waitFor(() => fig.fig.querySelectorAll(".btabs-hps-page > img").length >= 2, "pictures of further pages", 30000);
    }
    finally {
      fig.fig.remove();
    }
  });

  it("enlarges the whole tooltip after a few lines of scrolling and makes it small again at the top of the first page", async function () {
    await SB().Store.setSettings({ hoverPreview: true, hoverPreviewScroll: true, hoverPreviewSize: "page", hoverPreviewPageWidth: 160,
      hoverPreviewGrow: "1.5", previewWithTooltip: true, instantTooltip: true, tooltipEnabled: true, hoverPreviewPageNumber: true });
    const [doc] = await openDocs(1, "Grow", { pages: 4 });
    assert.ok(await SB().Previews.get(doc.att.id), "a preview of the document");
    const t = SB().TabsAPI.tabsForBar(win()).find(x => x.id === doc.id);
    await bar().showTipWithPreview(tabNode(doc.id), t, null, "below");
    const tip = await waitFor(() => bar().tip, "the tooltip");
    const scroller = await waitFor(() => tip.querySelector(".btabs-hps-scroll"), "the pages in the tooltip");
    await settle();
    try {
      // Firefox 143 and later do not show the property to scripts (Zotero 11); it still works in Zotero's styles
      const drag = win().getComputedStyle(tip).getPropertyValue("-moz-window-dragging");
      if (drag) {
        assert.equal(drag, "no-drag", "the tooltip is no place to drag the window");
      }
      const wheel = lines => scroller.dispatchEvent(new (win().WheelEvent)("wheel", { deltaY: lines, deltaMode: 1, bubbles: true,
        clientX: tip.getBoundingClientRect().left + 20 }));
      const page = scroller.querySelector(".btabs-hps-page");
      const fig = tip.querySelector(".btabs-hps");
      const title = tip.querySelector(".btabs-tip-line, .btabs-tip-title, b, div");
      const font0 = title ? win().getComputedStyle(title).fontSize : "";
      const w0 = fig.offsetWidth;
      const left0 = tip.getBoundingClientRect().left;
      // One line is not enough
      scroller.scrollTop = page.offsetHeight * 0.5;
      wheel(1);
      await sleep(100);
      assert.closeTo(fig.offsetWidth, w0, 1, "still its size after one line");
      wheel(2);
      // Only the preview grows, to the right; the text keeps its size, and so does the page number
      await waitFor(() => Math.abs(fig.offsetWidth - Math.round(w0 * 1.5)) <= 2, "the larger preview", 5000, 50, () => fig.offsetWidth + " px");
      await sleep(SB().setting("animationDuration") + 100);
      if (title) {
        assert.equal(win().getComputedStyle(title).fontSize, font0, "the text keeps its size");
      }
      const no = tip.querySelector(".btabs-hps-no");
      assert.equal(no.getBoundingClientRect().height, 18, "the page number keeps its size");
      if (left0 + tip.offsetWidth + 8 < win().innerWidth) {
        assert.closeTo(tip.getBoundingClientRect().left, left0, 1, "grows to the right");
      }
      // Back in the top quarter of the first page: its size again
      scroller.scrollTop = 0;
      await waitFor(() => Math.abs(fig.offsetWidth - w0) <= 1, "the preview in its size again", 5000, 50, () => fig.offsetWidth + " px");
      // A factor that does not fit into the window: it stays as it is
      await SB().Store.setSettings({ hoverPreviewGrow: "3", hoverPreviewPageWidth: 560 });
      bar().hideTip();
      await bar().showTipWithPreview(tabNode(doc.id), t, null, "below");
      const tip2 = await waitFor(() => bar().tip !== tip && bar().tip, "the second tooltip");
      const sc2 = await waitFor(() => tip2.querySelector(".btabs-hps-scroll"), "its pages");
      await settle();
      const fig2 = tip2.querySelector(".btabs-hps");
      const w2 = fig2.offsetWidth;
      const big = tip2.offsetHeight + fig2.offsetHeight * 2 > win().innerHeight - 8 || tip2.offsetWidth + w2 * 2 > win().innerWidth - 8;
      sc2.scrollTop = sc2.querySelector(".btabs-hps-page").offsetHeight * 0.5;
      sc2.dispatchEvent(new (win().WheelEvent)("wheel", { deltaY: 5, deltaMode: 1, bubbles: true }));
      await sleep(SB().setting("animationDuration") + 150);
      if (big) {
        assert.closeTo(fig2.offsetWidth, w2, 1, "too large for the window: not enlarged");
      }
    }
    finally {
      bar().hideTip();
      await SB().Store.setSettings({ hoverPreviewGrow: "off", hoverPreviewPageWidth: 260 });
    }
  });

  it("shows the tooltip with a preview that can be scrolled", async function () {
    await SB().Store.setSettings({ hoverPreview: true, hoverPreviewScroll: true, previewWithTooltip: true, instantTooltip: true, hoverPreviewSize: "page" });
    const [doc] = await openDocs(1, "Tip", { pages: 3 });
    assert.ok(await SB().Previews.get(doc.att.id), "a preview of the document");
    const t = SB().TabsAPI.tabsForBar(win()).find(x => x.id === doc.id);
    await bar().showTipWithPreview(tabNode(doc.id), t, null, "below");
    const tip = await waitFor(() => bar().tip, "the tooltip");
    await waitFor(() => tip.querySelector(".btabs-hps-scroll"), "the pages in the tooltip");
    assert.isTrue(tip.classList.contains("btabs-tip-live"), "the tooltip takes the pointer");
    bar().hideTip();
  });

  it("keeps the tooltip with a preview that can be scrolled while the pointer moves from a tab onto it, also in a group", async function () {
    await SB().Store.setSettings({ hoverPreview: true, hoverPreviewScroll: true, previewWithTooltip: true, instantTooltip: true,
      tooltipEnabled: true, hoverPreviewSize: "page", hoverPreviewPageWidth: 160 });
    const docs = await openDocs(3, "Move", { pages: 3 });
    for (const d of docs) {
      assert.ok(await SB().Previews.get(d.att.id), "a preview of the document");
    }
    const g = G().create([docs[1].key, docs[2].key], { name: "Pair" });
    await settle(30);
    const w = win();
    const utils = w.windowUtils;
    if (!utils || typeof utils.sendMouseEvent !== "function") {
      this.skip();
    }
    const move = (x, y) => utils.sendMouseEvent("mousemove", x, y, 0, 0, 0);
    // Who hid the tooltip, for the message of a failure
    const stacks = [];
    const b = bar();
    const orig = b.hideTip;
    b.hideTip = function () {
      stacks.push(String(new Error().stack).split("\n").slice(1, 6).join(" < "));
      return orig.apply(this, arguments);
    };
    try {
      for (const d of [docs[0], docs[2]]) {
        move(5, w.innerHeight - 5);
        await sleep(300);
        stacks.length = 0;
        // Zotero's window in front (on Windows a window in the back gets no hover)
        w.focus();
        await waitFor(() => w.document.hasFocus(), "Zotero's window in front", 5000).catch(() => {});
        const tab = tabNode(d.id);
        tab.scrollIntoView({ block: "nearest", inline: "nearest" });
        await sleep(100);
        const r = tab.getBoundingClientRect();
        move(r.left + r.width / 2 - 3, r.top + r.height / 2);
        await sleep(50);
        move(r.left + r.width / 2, r.top + r.height / 2);
        const tip = await waitFor(() => b.tip && b.tip.btabsAnchor === tabNode(d.id) && b.tip.classList.contains("btabs-tip-live") && b.tip,
          "the tooltip with the pages of " + d.key, 15000);
        await sleep(300);
        // Down through the gap onto the tooltip, in small steps like a hand
        const tr = tip.getBoundingClientRect();
        const x = Math.max(tr.left + 10, Math.min(r.left + r.width / 2, tr.right - 10));
        for (let y = r.top + r.height / 2; y < tr.top + 30; y += 3) {
          move(x, y);
          await sleep(16);
        }
        await sleep(600);
        assert.strictEqual(b.tip, tip, (d === docs[2] ? "in the group: " : "single tab: ") + "the tooltip stays; hidden by " + stacks.join(" || "));
        move(5, w.innerHeight - 5);
        await sleep(600);
      }
    }
    finally {
      b.hideTip = orig;
      b.hideTip();
      G().ungroup(g.id);
    }
  });

  it("draws the reading progress as thin as set, the dot two pixels larger, and gray on request", async function () {
    await SB().Store.setSettings({ readingProgress: true, progressStyle: "dot", progressThickness: 1, progressColorMode: "gray" });
    const [doc] = await openDocs(1, "Progress", { pages: 3 });
    const show = sel => waitFor(() => {
      SB().Progress._value.set(doc.att.id, { p: 0.5, a: 0.4, b: 0.6 });
      SB().Progress.apply(bar());
      return tabNode(doc.id).querySelector(sel);
    }, "the display");
    const line = await show(".btabs-progress.btabs-ps-dot");
    assert.equal(Math.round(line.getBoundingClientRect().height), 1);
    assert.equal(Math.round(line.querySelector(".btabs-pmark").getBoundingClientRect().height), 3);
    assert.isTrue(line.classList.contains("btabs-pgray"));
    const top = line.getBoundingClientRect().top;
    await SB().Store.setSettings({ progressStyle: "bar" });
    const bar2 = await show(".btabs-progress.btabs-ps-bar");
    assert.closeTo(bar2.getBoundingClientRect().top, top, 0.5, "the line stays where it is");
  });

  it("lets flexible tabs share the room and scroll at a larger width once they do not fit", async function () {
    await SB().Store.setSettings({ tabWidthMode: "flex", tabTextSize: "normal" });
    const docs = await openDocs(3, "Flex");
    await settle();
    const widths = SB().TabBar.tabWidths(k => SB().setting(k));
    assert.isFalse(bar().bar.classList.contains("btabs-flex-scroll"), "three tabs fit");
    const w = box(tabNode(docs[0].id)).width;
    assert.isAtLeast(w, widths.min - 1);
    assert.isAtMost(w, widths.max + 1);
    // Many tabs: scrolling at the larger width
    const more = await openDocs(Math.ceil(win().innerWidth / widths.min) + 2, "Many");
    await waitFor(() => bar().bar.classList.contains("btabs-flex-scroll"), "the tab bar to scroll");
    assert.closeTo(box(tabNode(more[0].id)).width, widths.scroll, 1);
    await SB().Store.setSettings({ tabWidthMode: "range" });
    await waitFor(() => !bar().bar.classList.contains("btabs-flex-scroll"), "the range without the scroll width");
  });

  it("lights up a card from the preview only once, also after switching tabs of the settings", async function () {
    const { root, pane } = await openSettings();
    try {
      pane.showTab("tabs");
      pane.goToCard("groups", "secGroupLook");
      pane.goToCard("tabs", "secLabels");
      await sleep(3200);
      assert.lengthOf(root.querySelectorAll(".btabs-flash"), 0, "no card keeps the highlight");
      pane.showTab("groups");
      assert.lengthOf(root.querySelectorAll(".btabs-flash"), 0);
    }
    finally {
      closeSettings();
    }
  });
});

