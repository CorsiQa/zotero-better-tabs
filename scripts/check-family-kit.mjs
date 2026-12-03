#!/usr/bin/env node
// Better for Zotero – check a plugin's copy of the family kit
//
// Source: CorsiQa/better-for-zotero, scripts/check-family-kit.mjs. Each plugin
// keeps a byte-identical copy and runs it in its workflows:
//
//   node scripts/check-family-kit.mjs
//
// Fails when a copied file differs from design/kit.json (edited in the plugin
// instead of the family repository), when content/family-strings.js does not
// match design/family-strings.json, or when a locale file of the plugin
// defines a key of the family texts (it would hide the shared text).

import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const problems = [];
const kitFile = join(root, "design", "kit.json");
if (!existsSync(kitFile)) {
  console.error("design/kit.json missing: run scripts/sync-family-kit.mjs");
  process.exit(1);
}
const kit = JSON.parse(readFileSync(kitFile, "utf8"));
for (const [file, hash] of Object.entries(kit.files || {})) {
  const path = join(root, file);
  if (!existsSync(path)) {
    problems.push(file + ": missing");
    continue;
  }
  const actual = createHash("sha256").update(readFileSync(path)).digest("hex");
  if (actual !== hash) {
    problems.push(file + ": differs from the family kit (change it in CorsiQa/better-for-zotero and sync)");
  }
}

const family = JSON.parse(readFileSync(join(root, "design", "family-strings.json"), "utf8"));
const shared = new Set(Object.keys(family.strings.en || {}));
const localeDir = join(root, "content", "locale");
if (existsSync(localeDir)) {
  for (const file of readdirSync(localeDir).filter(f => f.endsWith(".js"))) {
    const text = readFileSync(join(localeDir, file), "utf8");
    for (const m of text.matchAll(/^\s*"([A-Za-z0-9_]+)"\s*:/gm)) {
      if (shared.has(m[1])) {
        problems.push("content/locale/" + file + ": defines the family text \"" + m[1] + "\"");
      }
    }
    const lang = file.replace(/\.js$/, "");
    if (!family.strings[lang]) {
      problems.push("design/family-strings.json: no texts for " + lang);
    }
  }
}

if (problems.length) {
  console.error("Family kit check failed:\n  " + problems.join("\n  "));
  process.exit(1);
}
console.log("Family kit check passed (" + Object.keys(kit.files || {}).length + " files" + (kit.commit ? ", " + kit.commit.slice(0, 7) : "") + ").");
