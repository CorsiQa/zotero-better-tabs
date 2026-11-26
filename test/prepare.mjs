// Adapted from Weavero (https://github.com/mjthoraval/Weavero, ci/prepare.mjs,
// commit aab8fc5): Chai comes from node_modules instead of a copy in the
// repository.
//
// Runs before every `npm run test:zotero`, so that a test run downloads
// nothing but Zotero itself:
//
// 1. The scaffold checks the npm registry for its own updates once a day; a
//    rate-limited answer crashes the run. The check is skipped while its
//    time stamp is less than a day old, so a fresh stamp is written.
// 2. The test runner looks for chai.js in .scaffold/cache and downloads it
//    from chaijs.com otherwise. The browser build of the pinned Chai 4
//    (node_modules/chai/chai.js) is copied there.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const home = os.homedir();
const notifierDir = process.platform === "win32"
  ? path.join(process.env.LOCALAPPDATA || path.join(home, "AppData", "Local"), "tiny-update-notifier", "Cache")
  : process.platform === "darwin"
    ? path.join(home, "Library", "Caches", "tiny-update-notifier")
    : path.join(process.env.XDG_CACHE_HOME || path.join(home, ".cache"), "tiny-update-notifier");
fs.mkdirSync(notifierDir, { recursive: true });
fs.writeFileSync(path.join(notifierDir, "zotero-plugin-scaffold"), String(Date.now()), "utf8");

const chai = path.join(root, "node_modules", "chai", "chai.js");
if (!fs.existsSync(chai)) {
  console.error("node_modules/chai/chai.js is missing: run npm ci first.");
  process.exit(1);
}
const cacheDir = path.join(root, ".scaffold", "cache");
fs.mkdirSync(cacheDir, { recursive: true });
fs.copyFileSync(chai, path.join(cacheDir, "chai.js"));
console.log("test/prepare: update check paused for today, chai.js in .scaffold/cache");
