// Consistency of the project files.
import { assert } from "chai";
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const json = f => JSON.parse(readFileSync(path.join(root, f), "utf8"));

describe("Project files", function () {
  it("package.json has the version of manifest.json", function () {
    assert.equal(json("package.json").version, json("manifest.json").version);
  });

  it("bootstrap.js loads every file of content/", function () {
    const bootstrap = readFileSync(path.join(root, "bootstrap.js"), "utf8");
    const list = [...bootstrap.matchAll(/for \(const file of (\[[^\]]+\])\)/g)].flatMap(m => JSON.parse(m[1]));
    const js = readdirSync(path.join(root, "content")).filter(f => f.endsWith(".js") && f !== "core.js").map(f => f.replace(/\.js$/, ""));
    assert.sameMembers(list, js);
  });

  it("all languages have the keys and placeholders of English", function () {
    // Throws (exit code 1) when a key or a placeholder is missing
    execFileSync("node", [path.join(root, "scripts", "check-locales.mjs")], { encoding: "utf8" });
  });

  it("ROADMAP.md holds the current table of all settings (the profile of the basic version)", function () {
    const table = execFileSync(process.execPath, [path.join(root, "scripts", "options-table.mjs")], { encoding: "utf8" }).trim();
    const roadmap = readFileSync(path.join(root, "ROADMAP.md"), "utf8");
    assert.include(roadmap, table, "run node scripts/options-table.mjs and put the table into ROADMAP.md");
  });
});

describe("Order of choices (design system “Better for Zotero”)", function () {
  // Scales keep their natural order; the default may stand anywhere in them
  const SCALES = {
    tabTextSize: ["small", "normal", "large"],
    popoutSize: ["small", "normal"],
    citationLength: ["short", "long"],
    tooltipAuthors: ["short", "long"],
    tabAlign: ["start", "end"],
    pinAlign: ["start", "end"],
    overviewPosition: ["start", "end"],
    progressPosition: ["top", "bottom"],
    searchScope: ["label", "titleCreator", "fields", "notes", "fulltext", "all"],
    hoverPreviewGrow: ["off", "1.5", "2", "3"],
  };
  // Dropdowns in groups of related styles (order in prefs-pages.js styleMenu)
  const GROUPED = new Set(["headStyle", "memberStyle", "headStyleCollapsed"]);
  const OFF = ["off", "none"];

  it("puts the default first and “Off”/“None” last, except in scales", async function () {
    const { load } = await import("./sandbox.mjs");
    const { SB } = load();
    for (const [key, rule] of Object.entries(SB.SCHEMA)) {
      if (rule.type !== "enum" || GROUPED.has(key)) {
        continue;
      }
      if (SCALES[key]) {
        assert.deepEqual(rule.values, SCALES[key], key);
        continue;
      }
      assert.equal(rule.values[0], rule.def, key + ": the default first");
      const off = rule.values.filter(v => OFF.includes(v));
      for (const v of off) {
        if (v !== rule.def) {
          assert.equal(rule.values[rule.values.length - 1], v, key + ": " + v + " last");
        }
      }
      if (rule.values.includes("custom") && /color|accent/i.test(key)) {
        assert.equal(rule.values[rule.values.length - 1], "custom", key + ": custom last");
      }
    }
  });
});

describe("Plugin family (design system “Better for Zotero”)", function () {
  it("has content/family.js and the logos generated from design/family.json", function () {
    const before = ["content/family.js", "content/icons/icon.svg", "content/icons/icon-16.svg"].map(f => readFileSync(path.join(root, f), "utf8"));
    execFileSync(process.execPath, [path.join(root, "scripts", "sync-family.mjs")], { cwd: root });
    const after = ["content/family.js", "content/icons/icon.svg", "content/icons/icon-16.svg"].map(f => readFileSync(path.join(root, f), "utf8"));
    assert.deepEqual(after, before, "run node scripts/sync-family.mjs");
  });

  it("lists every plugin with texts in English and German and a logo", function () {
    const fam = json("design/family.json");
    assert.includeMembers(fam.plugins.map(p => p.key), ["annotations", "tabs", "reader"]);
    for (const p of fam.plugins) {
      for (const lang of ["en", "de"]) {
        assert.isString(p.tagline[lang], p.key);
        assert.lengthOf(p.features[lang], 3, p.key);
      }
      assert.isOk(readFileSync(path.join(root, "design", "logos", p.logo)), p.key);
    }
  });
});
