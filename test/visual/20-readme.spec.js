/* Pictures for the README and the documentation (set “readme” of the workflow “Visual”).
 *
 * Six open-access articles under CC BY 4.0 with their real metadata, so that the tabs carry labels such as
 * “Block et al. (2021)”. The workflow downloads their PDFs into $BTABS_PAPERS (<n>.pdf); a paper whose PDF did
 * not come gets a generated PDF with its title, and only its preview would show it. Light mode, Zotero in English,
 * window 1400 × 800, pictures at 2× in $BTABS_SHOTS. Each picture is a test of its own, so that one failure does
 * not stop the others; the frame and the crop for the README come later (frame.py).
 *
 * Source of the articles: README, “License and credits”. */

/* global describe, it, before, after, Services, Zotero, IOUtils, PathUtils */

import {
  SB, G, bar, win, reset, waitFor, settle, sleep, shot, barRect, note, openDoc, keyOf, minimalPDFBytes,
  headNode, tabNode, closeOtherWindows, moveToWindow, docBarOf, at, dragEvent, drag,
} from "../zotero/helpers.js";

const SET = (Services.env.get("BTABS_VISUAL_SET") || "marks").split(",");

const PAPERS = [
  {
    title: "New players in entrepreneurial finance and why they are there",
    creators: [["Joern H.", "Block"], ["Massimo G.", "Colombo"], ["Douglas J.", "Cumming"], ["Silvio", "Vismara"]],
    date: "2018", publicationTitle: "Small Business Economics", volume: "50", issue: "2", pages: "239–250",
    DOI: "10.1007/s11187-016-9826-6",
  },
  {
    title: "The entrepreneurial finance markets of the future: a comparison of crowdfunding and initial coin offerings",
    creators: [["Joern H.", "Block"], ["Alexander", "Groh"], ["Lars", "Hornuf"], ["Tom", "Vanacker"], ["Silvio", "Vismara"]],
    date: "2021", publicationTitle: "Small Business Economics", volume: "57", issue: "2", pages: "865–882",
    DOI: "10.1007/s11187-020-00330-2",
  },
  {
    title: "Inclusive digital finance: the industry of equity crowdfunding",
    creators: [["Vincenzo", "Butticè"], ["Silvio", "Vismara"]],
    date: "2022", publicationTitle: "The Journal of Technology Transfer", volume: "47", issue: "4", pages: "1224–1241",
    DOI: "10.1007/s10961-021-09875-0",
  },
  {
    title: "Equity crowdfunding in Germany and the United Kingdom: Follow-up funding and firm failure",
    creators: [["Lars", "Hornuf"], ["Matthias", "Schmitt"], ["Eliza", "Stenzhorn"]],
    date: "2018", publicationTitle: "Corporate Governance: An International Review", volume: "26", issue: "5", pages: "331–354",
    DOI: "10.1111/corg.12260",
  },
  {
    title: "Do business angels' investments make it easier to raise follow-on venture capital financing? An analysis of the relevance of business angels' investment practices",
    creators: [["Vincenzo", "Capizzi"], ["Annalisa", "Croce"], ["Francesca", "Tenca"]],
    date: "2022", publicationTitle: "British Journal of Management", volume: "33", issue: "1", pages: "306–326",
    DOI: "10.1111/1467-8551.12526",
  },
  {
    title: "VC investors' venture screening: the role of the decision maker's education and experience",
    creators: [["Alexandra", "Moritz"], ["Walter", "Diegel"], ["Joern", "Block"], ["Christian", "Fisch"]],
    date: "2022", publicationTitle: "Journal of Business Economics", volume: "92", issue: "1", pages: "27–63",
    DOI: "10.1007/s11573-021-01042-z",
  },
];

// Groups in the palette “Better Tabs”: 0 blue, 3 green, 2 yellow
const BLUE = 0;
const GREEN = 3;

(SET.includes("readme") ? describe : describe.skip)("Pictures for the README", function () {
  this.timeout(300000);

  const docs = [];
  const colls = {};
  let real = 0;

  /** Import paper i (0-based) as a journal article with its PDF and open it in a tab. */
  async function importPaper(i) {
    const p = PAPERS[i];
    const item = new Zotero.Item("journalArticle");
    item.libraryID = Zotero.Libraries.userLibraryID;
    for (const f of ["title", "date", "publicationTitle", "volume", "issue", "pages", "DOI"]) {
      item.setField(f, p[f]);
    }
    item.setCreators(p.creators.map(([firstName, lastName]) => ({ firstName, lastName, creatorType: "author" })));
    await item.saveTx();
    const dir = Services.env.get("BTABS_PAPERS");
    let file = dir ? PathUtils.join(dir, (i + 1) + ".pdf") : null;
    let temp = null;
    if (!file || !(await IOUtils.exists(file))) {
      temp = PathUtils.join(PathUtils.tempDir, "btabs-readme-" + (i + 1) + ".pdf");
      await IOUtils.writeUTF8(temp, minimalPDFBytes({ pages: 3, title: p.title.slice(0, 40) }));
      file = temp;
      note("paper " + (i + 1) + ": generated PDF");
    }
    else {
      real++;
    }
    const att = await Zotero.Attachments.importFromFile({ file: Zotero.File.pathToFile(file), parentItemID: item.id });
    temp && await IOUtils.remove(temp, { ignoreAbsent: true });
    return { item, att, key: keyOf(att) };
  }

  async function openAll(list) {
    for (const d of list) {
      d.id = await openDoc(d.att);
    }
    await waitFor(() => list.every(d => bar().nodes.has(d.id)), "the tabs of the papers");
  }

  async function collection(name, items) {
    const c = new Zotero.Collection();
    c.libraryID = Zotero.Libraries.userLibraryID;
    c.name = name;
    await c.saveTx();
    for (const it of items) {
      it.addToCollection(c.id);
      await it.saveTx();
    }
    return c;
  }

  const full = () => ({ left: 0, top: 0, width: win().innerWidth, height: win().innerHeight });
  /** The tab bar and room below it (for lists and tooltips that open below the bar). */
  const barAndBelow = (below, left = 0, width = null) => {
    const r = barRect(0);
    return { left, top: Math.max(0, r.top - 6), width: width || win().innerWidth - left, height: r.height + 12 + below };
  };
  const pointer = (x, y) => {
    const u = win().windowUtils;
    u && typeof u.sendMouseEvent === "function" && u.sendMouseEvent("mousemove", x, y, 0, 0, 0);
  };
  const away = () => pointer(win().innerWidth / 2, win().innerHeight - 20);

  before(async function () {
    await reset({ animations: true });
    win().resizeTo(1400, 800);
    await sleep(800);
    for (let i = 0; i < PAPERS.length; i++) {
      docs.push(await importPaper(i));
    }
    note("papers with their real PDF: " + real + " of " + PAPERS.length);
    colls.cf = await collection("Crowdfunding", [docs[1].item, docs[2].item, docs[3].item]);
    colls.vc = await collection("Venture capital", [docs[4].item, docs[5].item]);
    colls.ef = await collection("Entrepreneurial finance", [docs[0].item]);
  });

  after(async function () {
    away();
    await closeOtherWindows();
    await reset();
  });

  /** The standard scene: a pinned paper, a group “Crowdfunding” (open) and “Venture capital” (collapsed). */
  async function scene({ collapseVC = true, select = 2 } = {}) {
    await reset({ animations: true });
    await SB().Store.setSettings({ readingProgress: false });
    win().Zotero_Tabs.select("zotero-pane");
    await win().ZoteroPane.collectionsView.selectByID("C" + colls.cf.id);
    await openAll(docs);
    G().setPinnedTabs([docs[0].key], true);
    const cf = G().create([docs[1].key, docs[2].key, docs[3].key], { name: "Crowdfunding", color: BLUE });
    const vc = G().create([docs[4].key, docs[5].key], { name: "Venture capital", color: GREEN });
    win().Zotero_Tabs.select(docs[select].id);
    collapseVC && G().setCollapsed(vc.id, true);
    G().clearUndo();
    await settle(30);
    await sleep(1500);
    return { cf, vc };
  }

  it("overview: reader, pinned paper, two groups, tooltip with preview", async function () {
    await scene();
    // Let the reader draw the first page
    await sleep(4000);
    const t = SB().TabsAPI.tabsForBar(win()).find(x => x.id === docs[1].id);
    await bar().showTipWithPreview(tabNode(docs[1].id), t, null, "below");
    await waitFor(() => bar().tip && bar().tip.querySelector("img, canvas, .btabs-hps-page"), "the preview in the tooltip", 30000).catch(() => {});
    await sleep(1500);
    await shot("r01-overview", full());
    bar().hideTip();
  });

  it("groups: a collapsed group with the list of its tabs", async function () {
    const { vc } = await scene();
    bar().popout.show(vc.id, headNode(vc.id));
    await sleep(800);
    await shot("r10-groups-list", barAndBelow(150));
    bar().popout.close(true);
  });

  it("groups: the group menu with name and colors", async function () {
    const { cf } = await scene({ collapseVC: false });
    // The panel closes when its name field loses the focus: Zotero's window to the front first
    win().focus();
    await waitFor(() => win().document.hasFocus(), "Zotero's window in front", 5000).catch(() => {});
    SB().GroupPanel.open(bar(), cf.id, { selectName: false, anchor: headNode(cf.id) });
    await sleep(800);
    note("group menu open: " + !!SB().GroupPanel.current);
    await shot("r11-group-menu", barAndBelow(260));
    SB().GroupPanel.close && SB().GroupPanel.close(true);
    SB().GroupPanel.current && SB().GroupPanel.current.close && SB().GroupPanel.current.close(true);
  });

  it("groups: a tab dragged onto another one, before the drop", async function () {
    await scene({ collapseVC: false });
    G().ungroup(G().data.groups.find(g => g.name === "Venture capital").id);
    await settle(30);
    await sleep(600);
    const src = tabNode(docs[5].id);
    const target = tabNode(docs[4].id);
    const zone = bar().strip.parentNode;
    const dt = new (win().DataTransfer)();
    dragEvent("dragstart", src, dt, at(src));
    for (let i = 0; i < 4; i++) {
      dragEvent("dragover", zone, dt, at(target, 0.5));
      await sleep(40);
    }
    await sleep(SB().setting("dragDwell") + 300);
    dragEvent("dragover", zone, dt, at(target, 0.5));
    await sleep(300);
    await shot("r12-drag-to-group", barAndBelow(10));
    dragEvent("dragend", src, dt, at(src));
  });

  it("pinned: pinned tabs and a pinned group that unfolds on hover", async function () {
    const { vc } = await scene({ collapseVC: false });
    G().setPinnedGroup(vc.id, true);
    await settle(30);
    await sleep(1200);
    await shot("r20-pinned", barAndBelow(10));
    const el = await waitFor(() => bar().inner.querySelector(`.btabs-pins > [data-group="${vc.id}"]`), "the pinned group");
    const p = at(el);
    pointer(p.clientX, p.clientY);
    // Unfolded, before the close button appears on dwelling
    await sleep(SB().setting("hoverDelay") + 450);
    await shot("r21-pinned-unfolded", barAndBelow(150));
    away();
  });

  it("preview: scrolling through the pages in the tooltip", async function () {
    await scene();
    await sleep(1500);
    const d = docs[2];
    const t = SB().TabsAPI.tabsForBar(win()).find(x => x.id === d.id);
    await bar().showTipWithPreview(tabNode(d.id), t, null, "below");
    const tip = await waitFor(() => bar().tip, "the tooltip");
    await sleep(2500);
    const around = () => {
      const b = tip.getBoundingClientRect();
      const left = Math.max(0, b.left - 260);
      return { left, top: 0, width: Math.min(win().innerWidth - left, b.width + 520), height: Math.min(win().innerHeight, b.bottom + 16) };
    };
    await shot("r30-preview", around());
    const sc = tip.querySelector(".btabs-hps-scroll");
    if (sc) {
      const page = sc.querySelector(".btabs-hps-page");
      sc.scrollTop = (page ? page.offsetHeight : 400) * 0.7;
      sc.dispatchEvent(new (win().WheelEvent)("wheel", { deltaY: 3, deltaMode: 1, bubbles: true }));
      await sleep(2500);
      await shot("r31-preview-scrolled", around());
    }
    bar().hideTip();
  });

  it("tab overview: search across all tabs", async function () {
    await scene({ collapseVC: false });
    const ov = bar().overview;
    win().focus();
    await sleep(300);
    ov.open();
    await waitFor(() => ov.panel, "the tab overview");
    await sleep(600);
    await shot("r40-overview-list", barAndBelow(420, Math.round(win().innerWidth * 0.45)));
    const field = ov.search;
    if (field) {
      field.value = "crowd";
      field.dispatchEvent(new (win().Event)("input", { bubbles: true }));
      await sleep(800);
      await shot("r41-overview-search", barAndBelow(420, Math.round(win().innerWidth * 0.45)));
    }
    ov.close();
  });

  it("labels and tab bar: authors and year, path of the collection, reading progress", async function () {
    const { vc } = await scene({ collapseVC: false });
    G().setCollapsed(vc.id, true);
    await SB().Store.setSettings({ readingProgress: true });
    // Some reading in the papers of the open group
    for (const d of [docs[1], docs[2]]) {
      win().Zotero_Tabs.select(d.id);
      await sleep(2500);
      const r = Zotero.Reader.getByTabID(d.id);
      try {
        const pdfWin = SB().DocumentAPI.pdfWindow(r);
        const app = pdfWin && (pdfWin.wrappedJSObject || pdfWin).PDFViewerApplication;
        const c = app && app.pdfViewer && app.pdfViewer.container;
        c && (c.scrollTop = (c.scrollHeight - c.clientHeight) * (d === docs[1] ? 0.35 : 0.6));
        note("reading progress: " + (c ? "scrolled" : "no viewer"));
      }
      catch (e) {
        note("no scrolling in the reader: " + e.message);
      }
    }
    win().Zotero_Tabs.select(docs[3].id);
    await sleep(3500);
    await shot("r50-labels", barAndBelow(10));
    await SB().Store.setSettings({ titleFormat: "parts" });
    await sleep(800);
    await shot("r51-labels-parts", barAndBelow(10));
    await SB().Store.setSettings({ titleFormat: "zotero" });
    await sleep(800);
    await shot("r52-labels-zotero", barAndBelow(10));
  });

  it("collections: a collection opened as a group", async function () {
    await reset({ animations: true });
    win().Zotero_Tabs.select("zotero-pane");
    await win().ZoteroPane.collectionsView.selectByID("C" + colls.vc.id);
    await sleep(800);
    await SB().CollectionOpen.open(win(), colls.vc, true);
    await waitFor(() => G().data.groups.length, "the new group", 30000);
    // Close the name field if it opened, and show the library with the collection
    SB().GroupPanel.current && SB().GroupPanel.current.close && SB().GroupPanel.current.close(true);
    win().Zotero_Tabs.select("zotero-pane");
    // Zotero's banners of a new profile (upgrade notice, sync reminder) are not part of the picture
    for (const el of win().document.querySelectorAll("#post-upgrade-container, #sync-reminder-container, #retracted-items-container, .banner-container, [id*=\"reminder\"], [id*=\"upgrade\"]")) {
      el.hidden = true;
      el.style.display = "none";
    }
    await sleep(1500);
    await shot("r60-collection-group", { left: 0, top: 0, width: win().innerWidth, height: Math.round(win().innerHeight * 0.55) });
  });

  it("windows: a document window with its own tab bar (Zotero 10)", async function () {
    if (!SB().TabsAPI.moveTabToReaderWindow) {
      this.skip();
    }
    await scene({ collapseVC: false });
    await SB().Store.setSettings({ windowsEnabled: true });
    await sleep(500);
    let rw;
    try {
      rw = await moveToWindow(docs[4]);
    }
    catch (e) {
      note("no reader window: " + e.message);
      this.skip();
    }
    rw.resizeTo(1100, 700);
    await sleep(1500);
    // A second paper dragged onto the tab bar of the window: both share it
    try {
      const docTabs = () => [...docBarOf(rw).bar.querySelectorAll(".tab")];
      await drag(tabNode(docs[5].id), docBarOf(rw).bar, at(docTabs()[0], 0.9));
      await waitFor(() => docTabs().length === 2, "two tabs in the window", 20000);
    }
    catch (e) {
      note("second paper not in the window: " + e.message);
    }
    await sleep(4000);
    const b = docBarOf(rw);
    note("tab bar in the reader window: " + !!b);
    await shot("r70-window", { left: 0, top: 0, width: rw.innerWidth, height: rw.innerHeight }, rw);
    await closeOtherWindows();
  });
});
