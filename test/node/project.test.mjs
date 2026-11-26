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
    const list = JSON.parse(bootstrap.match(/for \(const file of (\[[^\]]+\])\)/)[1]);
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
