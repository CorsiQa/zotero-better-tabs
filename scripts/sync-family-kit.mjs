#!/usr/bin/env node
// Better for Zotero – copy the family kit into a plugin
//
// Source: CorsiQa/better-for-zotero, scripts/sync-family-kit.mjs. Each plugin
// keeps a byte-identical copy in its scripts/ folder. Run in the plugin:
//
//   node scripts/sync-family-kit.mjs [--from ../better-for-zotero]
//
// Copies design/tokens.json, design/family.json, design/logos/ and
// kit/family-strings.json into the plugin's design/ folder, kit/family-ui.js
// to content/family-ui.js, generates content/family-strings.js and writes
// design/kit.json (source commit and checksums, read by
// scripts/check-family-kit.mjs). Then it runs the plugin's own sync scripts
// for tokens and family data, if it has them.

import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const root = process.cwd();
const arg = process.argv.indexOf("--from");
const from = resolve(arg > 0 ? process.argv[arg + 1] : join(root, "..", "better-for-zotero"));
if (!existsSync(join(from, "kit", "family-ui.js"))) {
  console.error("Family repository not found: " + from + " (use --from <path>)");
  process.exit(1);
}

export function stringsModule(json) {
  const data = JSON.parse(json);
  return "/* Better for Zotero – texts shared by the family. Generated from\n"
    + " * design/family-strings.json by scripts/sync-family-kit.mjs; do not edit. */\n\n"
    + "/* global FamilyHost */\n\n"
    + "FamilyHost.FAMILY_STRINGS = " + JSON.stringify(data.strings, null, 2) + ";\n";
}

const sha = file => createHash("sha256").update(readFileSync(join(root, file))).digest("hex");
const copy = (src, dst) => {
  mkdirSync(dirname(join(root, dst)), { recursive: true });
  cpSync(join(from, src), join(root, dst), { recursive: true });
};

rmSync(join(root, "design", "logos"), { recursive: true, force: true });
copy("design/logos", "design/logos");
copy("design/tokens.json", "design/tokens.json");
copy("design/family.json", "design/family.json");
copy("kit/family-strings.json", "design/family-strings.json");
copy("kit/family-ui.js", "content/family-ui.js");
copy("scripts/sync-family-kit.mjs", "scripts/sync-family-kit.mjs");
copy("scripts/check-family-kit.mjs", "scripts/check-family-kit.mjs");
writeFileSync(join(root, "content", "family-strings.js"), stringsModule(readFileSync(join(root, "design", "family-strings.json"), "utf8")));

let commit = null;
try {
  commit = execFileSync("git", ["-C", from, "rev-parse", "HEAD"], { encoding: "utf8" }).trim();
}
catch (e) {}
const files = ["content/family-ui.js", "content/family-strings.js", "design/family-strings.json", "design/tokens.json", "design/family.json",
  "scripts/sync-family-kit.mjs", "scripts/check-family-kit.mjs"];
const kit = {
  source: "CorsiQa/better-for-zotero",
  commit,
  files: Object.fromEntries(files.map(f => [f, sha(f)])),
};
writeFileSync(join(root, "design", "kit.json"), JSON.stringify(kit, null, 2) + "\n");
console.log("Family kit copied from " + from + (commit ? " (" + commit.slice(0, 7) + ")" : ""));

for (const script of ["scripts/sync-design-tokens.mjs", "scripts/sync-family.mjs"]) {
  if (existsSync(join(root, script))) {
    execFileSync(process.execPath, [join(root, script)], { cwd: root, stdio: "inherit" });
  }
}
