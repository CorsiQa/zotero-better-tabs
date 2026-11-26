// Labels of tabs (content/titles.js, BetterTabs.Titles).
import { assert } from "chai";
import { loadWithStore } from "./sandbox.mjs";

const PAPER = {
  title: "Prospect Theory: An Analysis of Decision under Risk",
  shortTitle: "",
  year: "1979",
  publication: "Econometrica",
  creators: [{ lastName: "Kahneman", name: "" }, { lastName: "Tversky", name: "" }],
};

describe("Titles: labels of tabs", function () {
  let SB;
  let T;
  beforeEach(async function () {
    ({ SB } = await loadWithStore());
    T = SB.Titles;
  });

  it("names authors after APA 7, short and long", function () {
    const one = { creators: [{ lastName: "Simon" }] };
    const three = { creators: [{ lastName: "A" }, { name: "B Corp" }, { lastName: "C" }] };
    assert.equal(T.authors(one, "short"), "Simon");
    assert.equal(T.authors(PAPER, "short"), "Kahneman and Tversky");
    assert.equal(T.authors(three, "short"), "A et al.");
    assert.equal(T.authors(three, "long"), "A, B Corp, and C");
    assert.equal(T.authors({ creators: [] }, "short"), "");
  });

  it("follows the language of the plugin", async function () {
    await SB.Store.setSetting("language", "de");
    assert.equal(T.citation(PAPER, "short"), "Kahneman und Tversky (1979)");
    assert.equal(T.citation({ title: "Untitled draft", creators: [] }, "short"), "Untitled draft (o. J.)");
  });

  it("builds a citation, with the short title when there are no authors", function () {
    assert.equal(T.citation(PAPER, "short"), "Kahneman and Tversky (1979)");
    assert.equal(T.citation({ title: "Annual report: 2024", year: "", creators: [] }, "short"), "Annual report (n.d.)");
  });

  it("joins the chosen parts with the separator and skips empty parts", function () {
    const settings = { titleFormat: "parts", titleParts: ["year", "author", "publication"], titleSeparator: "dash" };
    const pieces = T.pieces(PAPER, "zotero title", settings);
    assert.deepEqual(pieces.map(p => p.sep), [false, true, false, true, false]);
    assert.equal(T.format(PAPER, "zotero title", settings), "1979 – Kahneman and Tversky – Econometrica");
    const noYear = Object.assign({}, PAPER, { year: "" });
    assert.equal(T.format(noYear, "x", settings), "Kahneman and Tversky – Econometrica");
  });

  it("falls back to Zotero's title for “As in Zotero” and when all parts are empty", function () {
    assert.equal(T.format(PAPER, "Kahneman and Tversky - 1979 - Prospect Theory.pdf", { titleFormat: "zotero" }), "Kahneman and Tversky - 1979 - Prospect Theory.pdf");
    assert.equal(T.format({ creators: [] }, "Zotero title", { titleFormat: "parts", titleParts: ["year", "publication"] }), "Zotero title");
  });

  it("shortens a title at the first colon or period and at 60 characters", function () {
    assert.equal(T.shortTitle(PAPER), "Prospect Theory");
    assert.equal(T.shortTitle({ shortTitle: "Prospect", title: PAPER.title }), "Prospect");
    const long = { title: "A very long title without any punctuation that goes on and on beyond the limit" };
    const short = T.shortTitle(long);
    assert.isAtMost(short.length, 61);
    assert.match(short, /…$/);
    assert.notMatch(short, / …$/);
  });

  it("reads the data of a Zotero item from the parent of an attachment", function () {
    const fields = { title: PAPER.title, date: "1979-03-01", publicationTitle: "Econometrica", shortTitle: "" };
    const parent = {
      getField: f => fields[f] || "",
      getCreators: () => [{ lastName: "Kahneman", firstName: "Daniel" }, { name: "Org", lastName: "" }],
    };
    const data = T.fromItem({ parentItem: parent });
    assert.equal(data.year, "1979");
    assert.equal(data.publication, "Econometrica");
    assert.deepEqual(JSON.parse(JSON.stringify(data.creators)), [{ lastName: "Kahneman", name: "" }, { lastName: "", name: "Org" }]);
  });
});
