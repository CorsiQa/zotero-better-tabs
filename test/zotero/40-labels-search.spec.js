/* Labels of the tabs and the search, with real Zotero items: a journal
 * article with authors and date and its PDF as a child attachment. */

/* global describe, it, before, beforeEach, after, assert */

import {
  SB, G, bar, win, reset, createParent, importPDF, openDoc, keyOf, waitFor, tabNode, openDocs, settle,
} from "./helpers.js";

describe("Labels and search", function () {
  let parent;
  let att;

  before(async function () {
    parent = await createParent({
      title: "Prospect Theory: An Analysis of Decision under Risk",
      date: "1979-03",
      creators: [{ firstName: "Daniel", lastName: "Kahneman" }, { firstName: "Amos", lastName: "Tversky" }],
    });
    parent.addTag("decision-making");
    await parent.saveTx();
    att = await importPDF("Full Text PDF", { parentItemID: parent.id });
  });

  beforeEach(async function () {
    await reset();
  });

  after(async function () {
    await reset();
  });

  const label = id => tabNode(id).getAttribute("aria-label");

  it("labels a tab with the chosen parts, as a citation or as in Zotero, “Authors and Year” by default", async function () {
    const id = await openDoc(att);
    await waitFor(() => tabNode(id), "the tab");
    // Authors and year by default since 2026-12-06
    await waitFor(() => label(id) === "Kahneman and Tversky (1979)", "“Authors and Year” as the default", 5000, 50, () => label(id));
    await SB().Store.setSetting("titleFormat", "zotero");
    const zoteroTitle = () => win().Zotero_Tabs._tabs.find(t => t.id === id).title;
    await waitFor(() => label(id) === zoteroTitle(), "the label as in Zotero", 5000, 50, () => label(id) + " / " + zoteroTitle());

    await SB().Store.setSettings({ titleFormat: "parts", titleParts: ["author", "year", "shortTitle"] });
    await waitFor(() => label(id) === "Kahneman and Tversky · 1979 · Prospect Theory", "the label from parts");
    const seps = [...tabNode(id).querySelectorAll(".btabs-sepchar")].map(s => s.textContent);
    assert.deepEqual(seps, [" · ", " · "], "the separators are marked for bold display");

    await SB().Store.setSetting("titleFormat", "citation");
    await waitFor(() => label(id) === "Kahneman and Tversky (1979)", "the citation");

    await SB().Store.setSetting("language", "de");
    await waitFor(() => label(id) === "Kahneman und Tversky (1979)", "the citation in German");
  });

  it("names a recently closed tab as its tab, with the icon of the item type", async function () {
    const id = await openDoc(att);
    await SB().Store.setSetting("titleFormat", "citation");
    await waitFor(() => label(id) === "Kahneman and Tversky (1979)", "the citation");
    win().Zotero_Tabs.close(id);
    const entry = await waitFor(() => SB().Closed.entries.find(e => e.items[0].itemID === att.id), "the entry under “Recently closed”");
    const ov = bar().overview;
    const settings = bar().labelSettings();
    assert.equal(ov.closedLabel(entry, settings), "Kahneman and Tversky (1979)");
    const src = ov.itemIconURL(att.id, settings);
    assert.match(src || "", /^(chrome|resource|data):/, "the picture of Zotero's icon of the item type");
    const anchor = ov.menuAnchor(win().document.createXULElement("menuitem"));
    assert.isFalse(anchor.isConnected, "a menu item that is not shown is no place for a tooltip");
  });

  it("finds a tab by its label and by the name of its group", async function () {
    const id = await openDoc(att);
    const [other] = await openDocs(1, "Unrelated");
    const g = G().create([keyOf(att)], { name: "Behavioral" });
    await SB().Store.setSetting("titleFormat", "citation");
    await waitFor(() => label(id) === "Kahneman and Tversky (1979)", "the citation");
    const S = SB().TabSearch;
    const tabs = SB().TabsAPI.tabsForBar(win());
    const t = tabs.find(x => x.id === id);
    const u = tabs.find(x => x.id === other.id);
    assert.equal(S.match(bar(), t, g, "tversky 1979", "label"), "label");
    assert.equal(S.match(bar(), t, g, "behavioral", "label"), "label");
    assert.isNull(S.match(bar(), u, null, "tversky", "label"));
  });

  it("finds tags and fields of the item in the scope “all fields and tags”", async function () {
    const id = await openDoc(att);
    const t = SB().TabsAPI.tabsForBar(win()).find(x => x.id === id);
    const S = SB().TabSearch;
    S.reset();
    assert.isNull(S.match(bar(), t, null, "decision-making", "label"));
    assert.equal(S.match(bar(), t, null, "decision-making", "fields"), "item");
    assert.equal(S.match(bar(), t, null, "amos daniel", "fields"), "item");
  });

  it("filters the tab bar by a search text and keeps the selected tab", async function () {
    const id = await openDoc(att);
    const others = await openDocs(2, "Other");
    win().Zotero_Tabs.select(others[1].id);
    await SB().Store.setSetting("titleFormat", "citation");
    await waitFor(() => label(id) === "Kahneman and Tversky (1979)", "the citation");
    bar().setFilter({ text: "kahneman" });
    try {
      await settle();
      assert.isFalse(tabNode(id).hidden, "the matching tab stays");
      assert.isTrue(tabNode(others[0].id).hidden, "a tab that does not match is hidden");
      assert.isFalse(tabNode(others[1].id).hidden, "the selected tab always stays");
    }
    finally {
      bar().clearFilter();
    }
    await waitFor(() => !tabNode(others[0].id).hidden, "all tabs after clearing the filter");
  });
});
