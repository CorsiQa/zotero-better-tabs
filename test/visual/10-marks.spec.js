/* Pictures of the tab bar for a look by eye (not part of the normal run):
 * every style of group tab and member tab that draws at the edge, the gray
 * frame, a group just created, and the settings page. Run by the workflow
 * “Visual” with BTABS_VISUAL=1; the pictures land in $BTABS_SHOTS and are
 * kept as an artifact of the run. Set “marks” (BTABS_VISUAL_SET, the default). */

/* global describe, it, before, after, Services */

import {
  SB, G, bar, win, reset, openDocs, waitFor, settle, shot, barRect, sleep, note,
} from "../zotero/helpers.js";

const STYLES = [
  ["border", "barBottom"],
  ["barLeft", "line"],
  ["barBottom", "line"],
  ["border", "line"],
  ["borderOuter", "borderOuter"],
  ["barLeft", "barLeft"],
  ["barBottom", "barBottom"],
  ["fill", "borderGroup"],
  ["lightFill", "area"],
  ["glow", "dot"],
];

const SET = (Services.env.get("BTABS_VISUAL_SET") || "marks").split(",");

(SET.includes("marks") ? describe : describe.skip)("Pictures of the tab bar", function () {
  this.timeout(180000);

  let docs;
  before(async function () {
    await reset();
    win().resizeTo(1400, 800);
    await sleep(500);
    docs = await openDocs(6, "Paper");
    win().Zotero_Tabs.select(docs[3].id);
  });

  after(async function () {
    await reset();
  });

  it("a new group at once and after the layout has settled", async function () {
    await SB().Store.setSettings({ headStyle: "border", memberStyle: "line", animations: true });
    const a = G().create([docs[0].key, docs[1].key], { name: "Group 2" });
    await settle(30);
    await shot("01-new-group-at-once", barRect());
    G().create([docs[3].key, docs[4].key], { name: "Group 1" });
    await settle(30);
    await shot("02-second-group-at-once", barRect());
    await sleep(1200);
    await shot("03-two-groups-settled", barRect());
    G().ungroup && G().ungroup(a.id);
  });

  for (const [head, member] of STYLES) {
    for (const size of [3, 8]) {
      it(`group tab ${head}, members ${member}, strength ${size}`, async function () {
        G().ungroupAll();
        await SB().Store.setSettings({ headStyle: head, memberStyle: member, markSize: size, tabFrame: false });
        G().create([docs[0].key, docs[1].key], { name: "Group 2" });
        G().create([docs[3].key, docs[4].key], { name: "Group 1" });
        await sleep(1200);
        await shot(`10-${head}-${member}-${size}`, barRect());
      });
    }
  }

  for (const [head, member] of [["border", "barBottom"], ["barLeft", "line"], ["dot", "border"]]) {
    for (const strength of [10, 30]) {
      it(`gray frame ${strength} % with ${head} / ${member}`, async function () {
        G().ungroupAll();
        await SB().Store.setSettings({ headStyle: head, memberStyle: member, markSize: 3, tabFrame: true, tabFrameStrength: strength, tabFrameWidth: 1 });
        G().create([docs[0].key, docs[1].key], { name: "Group 2" });
        await sleep(1200);
        await shot(`20-frame-${strength}-${head}-${member}`, barRect());
      });
    }
  }

  it("groups without a name beside a pinned group, the close button with and without icon", async function () {
    await SB().Store.setSettings({ headStyle: "lightFill", memberStyle: "line", pinEnabled: true, dwellClose: true, groupIcon: "stack" });
    const pinned = G().create([docs[0].key], { name: "Pinned" });
    G().setPinnedGroup(pinned.id, true);
    const loose = G().create([docs[1].key, docs[2].key], { name: "" });
    const named = G().create([docs[4].key, docs[5].key], { name: "Reading list" });
    await settle(30);
    await sleep(600);
    await shot("50-unnamed-and-pinned", barRect());
    const dwell = async (id, name) => {
      const host = id === pinned.id ? bar().inner.querySelector(`.btabs-pins > [data-group="${id}"]`) : bar().heads.get(id);
      const hb = { host, btn: null, timer: null };
      bar().hb = hb;
      bar().hoverBtnShow(hb);
      await sleep(300);
      await shot(name, barRect());
      bar().hoverBtnHide();
    };
    await dwell(pinned.id, "51-close-pinned");
    await dwell(loose.id, "52-close-unnamed");
    await dwell(named.id, "53-close-named-icon");
    await SB().Store.setSettings({ groupIcon: "off" });
    await sleep(600);
    await shot("54-icon-off", barRect());
    await dwell(loose.id, "55-close-unnamed-icon-off");
    await dwell(named.id, "56-close-named-icon-off");
    await SB().Store.setSettings({ groupIcon: "stack" });
    for (const g of [pinned, loose, named]) {
      G().ungroup(g.id);
    }
  });

  it("the settings page, basic and advanced, and the menu “View”", async function () {
    await SB().Store.setSettings({ tabFrame: false, uiAdvanced: false });
    SB().openPrefs();
    const pw = await waitFor(() => {
      const w = Services.wm.getMostRecentWindow("zotero:pref");
      return w && w.document.readyState === "complete" ? w : null;
    }, "the settings window", 30000);
    await waitFor(() => pw.document.querySelector("#btabs-root[data-ready] .btabs-card"), "the page", 30000);
    await sleep(1500);
    const full = { left: 0, top: 0, width: pw.innerWidth, height: pw.innerHeight };
    await shot("30-settings-basic", full, pw, 1);
    await SB().Store.setSettings({ uiAdvanced: true });
    SB().Prefs.current.render();
    await sleep(800);
    await shot("31-settings-advanced", full, pw, 1);
    SB().Prefs.current.showTab("groups");
    await sleep(800);
    await shot("32-settings-groups", full, pw, 1);
    // The card Look below the preview
    const look = [...pw.document.querySelectorAll("#btabs-root .btabs-card")].find(c => c.dataset.title === SB().S("secGroupLook"));
    if (look) {
      look.scrollIntoView({ block: "end" });
      await sleep(500);
      await shot("33-settings-look", full, pw, 1);
    }
    // Head zone: tabs and preview over scrolled content, and a page without preview at its top
    const scroller = SB().Prefs.current.findScroller();
    SB().Prefs.current.showTab("tabs");
    await sleep(600);
    if (scroller) {
      scroller.scrollTop = 0;
      await sleep(300);
      await shot("34-settings-tabs-top", full, pw, 1);
      scroller.scrollTop = 260;
      await sleep(600);
      await shot("35-settings-tabs-scrolled", full, pw, 1);
    }
    SB().Prefs.current.showTab("about");
    await sleep(600);
    if (scroller) {
      scroller.scrollTop = 0;
      await sleep(400);
    }
    await shot("36-settings-about-top", full, pw, 1);
    if (scroller) {
      scroller.scrollTop = 120;
      await sleep(500);
      await shot("37-settings-about-scrolled", full, pw, 1);
    }
    pw.close();
    await SB().Store.setSettings({ uiAdvanced: false });
  });

  it("the scrollable preview", async function () {
    G().ungroupAll();
    await SB().Store.setSettings({ hoverPreview: true, hoverPreviewScroll: true, hoverPreviewSize: "page", hoverPreviewPageWidth: 240 });
    const [doc] = await openDocs(1, "Scrolling", { pages: 5 });
    const pic = await waitFor(() => SB().Previews.get(doc.att.id), "the preview", 30000);
    const fig = bar().hover.figure(pic);
    const tip = bar().h("div", "btabs-tip btabs-tip-hp");
    tip.style.setProperty("--btabs-hp-w", fig.w + "px");
    tip.append(fig.fig);
    tip.style.left = "40px";
    tip.style.top = "60px";
    bar().bar.append(tip);
    const scroller = await waitFor(() => fig.fig.querySelector(".btabs-hps-scroll"), "the view");
    await sleep(800);
    const r = () => {
      const b = tip.getBoundingClientRect();
      return { left: b.left - 8, top: b.top - 8, width: b.width + 16, height: b.height + 16 };
    };
    await shot("40-preview-start", r());
    scroller.scrollTop = fig.h * 0.8;
    await sleep(2500);
    await shot("41-preview-between-pages", r());
    tip.remove();
    // The whole tooltip enlarged after a few lines of scrolling
    await SB().Store.setSettings({ hoverPreviewGrow: "1.5", previewWithTooltip: true, instantTooltip: true, tooltipEnabled: true });
    const t = SB().TabsAPI.tabsForBar(win()).find(x => x.id === doc.id);
    const node = bar().strip.querySelector(`.tab[data-id="${doc.id}"]`);
    await bar().showTipWithPreview(node, t, null, "below");
    const tip2 = await waitFor(() => bar().tip, "the tooltip");
    const sc = await waitFor(() => tip2.querySelector(".btabs-hps-scroll"), "its pages");
    await sleep(800);
    const around = () => {
      const b = tip2.getBoundingClientRect();
      const left = Math.max(0, b.left - 220);
      return { left, top: 0, width: Math.min(win().innerWidth - left, b.width + 240), height: Math.min(win().innerHeight, b.bottom + 12) };
    };
    await shot("42-tooltip-normal", around());
    sc.scrollTop = sc.querySelector(".btabs-hps-page").offsetHeight * 0.6;
    sc.dispatchEvent(new (win().WheelEvent)("wheel", { deltaY: 3, deltaMode: 1, bubbles: true, clientX: tip2.getBoundingClientRect().left + 40 }));
    await sleep(1500);
    note("preview width: " + tip2.querySelector(".btabs-hps").offsetWidth);
    await shot("43-tooltip-enlarged", around());
    bar().hideTip();
    await SB().Store.setSettings({ hoverPreviewGrow: "off" });
  });
});
