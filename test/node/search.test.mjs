// Search in the open tabs (content/search.js, BetterTabs.TabSearch).
import { assert } from "chai";
import { loadWithStore } from "./sandbox.mjs";

describe("Search in the open tabs", function () {
  let SB;
  let Zotero;
  let S;
  // A stand-in for the tab bar: the label is the title of the tab
  const bar = {
    labelSettings: () => ({ titleFormat: "zotero" }),
    labelPieces: () => null,
    itemData: t => t.data || null,
  };

  beforeEach(async function () {
    ({ SB, Zotero } = await loadWithStore());
    S = SB.TabSearch;
  });

  it("splits a query into lower-case words and turns notes into plain text", function () {
    assert.deepEqual([...S.words("  Prospect   THEORY ")], ["prospect", "theory"]);
    assert.deepEqual([...S.words("")], []);
    assert.equal(S.noteText("<p>Risk&nbsp;&amp;&lt;choice&gt;</p>").trim(), "Risk &<choice>");
  });

  it("finds a tab by its label or the name of its group; all words must occur", function () {
    const t = { id: "t1", title: "Kahneman 1979 Prospect Theory" };
    const group = { name: "Behavioral" };
    assert.equal(S.match(bar, t, group, "theory kahneman", "label"), "label");
    assert.equal(S.match(bar, t, group, "behavioral 1979", "label"), "label");
    assert.isNull(S.match(bar, t, group, "theory tversky", "label"));
    assert.equal(S.match(bar, t, null, "", "label"), "label", "an empty query matches every tab");
  });

  it("uses the scope chosen in the settings", async function () {
    assert.equal(S.scope(), "label");
    await SB.Store.setSetting("searchScope", "fields");
    assert.equal(S.scope(), "fields");
  });

  it("finds authors that are not in the label in the scope “title and creators”", function () {
    Zotero._addItem({ id: 7, parentItem: null });
    const t = {
      id: "t2",
      itemID: 7,
      title: "Prospect Theory.pdf",
      data: { title: "Prospect Theory", year: "1979", creators: [{ lastName: "Tversky" }] },
    };
    assert.isNull(S.match(bar, t, null, "tversky", "label"));
    assert.equal(S.match(bar, t, null, "tversky", "titleCreator"), "item");
    assert.equal(S.match(bar, t, null, "prospect", "titleCreator"), "label");
  });

  it("finds tags and fields of the item in the scope “all fields and tags”", function () {
    const fields = { 1: "Econometrica" };
    Zotero._addItem({
      id: 8,
      parentItem: null,
      getUsedFields: () => [1],
      getField: id => fields[id],
      getCreators: () => [],
      getTags: () => [{ tag: "decision-making" }],
    });
    const t = { id: "t3", itemID: 8, title: "Some file.pdf" };
    assert.equal(S.match(bar, t, null, "econometrica decision-making", "fields"), "item");
    assert.isNull(S.match(bar, t, null, "econometrica nothing", "fields"));
  });
});
