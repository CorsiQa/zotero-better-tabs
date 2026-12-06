// Loads the plugin's logic files into a Node vm context with a small stand-in
// for Zotero, so that the parts without windows (store, data model of the
// groups, undo, labels, search, shortcuts) can be tested in milliseconds.
// The files are loaded exactly as Zotero loads them (one shared scope, the
// object BetterTabs), without any change.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import vm from "node:vm";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

/** The files that work without a window, in the order of bootstrap.js. */
export const FILES = ["core", "design-tokens", "family-ui", "family-strings", "locale/en", "locale/de", "titles", "groups", "shortcuts", "search"];

/**
 * A fresh plugin scope. Returns { SB, Zotero, files, logs, errors, run }.
 *   files  Map path → text: the data directory in memory
 *   logs   lines of Zotero.debug
 *   errors errors passed to Zotero.logError
 *   run    evaluate code inside the scope (e.g. to build objects of its realm)
 */
export function load({ platform = "linux", locale = "en-US", files: initial = {} } = {}) {
  const files = new Map(Object.entries(initial));
  const logs = [];
  const errors = [];
  const items = new Map();
  const Zotero = {
    isWin: platform === "win",
    isMac: platform === "mac",
    isLinux: platform === "linux",
    locale,
    DataDirectory: { dir: "/data" },
    debug: msg => logs.push(String(msg)),
    logError: e => errors.push(e),
    getMainWindow: () => null,
    getMainWindows: () => [],
    Promise: { delay: ms => new Promise(r => setTimeout(r, ms)) },
    File: {
      async getContentsAsync(p) {
        if (!files.has(p)) {
          throw new Error("file not found: " + p);
        }
        return files.get(p);
      },
      async putContentsAsync(p, text) {
        files.set(p, String(text));
      },
      async createDirectoryIfMissingAsync() {},
    },
    Items: {
      get(id) {
        return Array.isArray(id) ? id.map(x => items.get(x)).filter(Boolean) : items.get(id) || null;
      },
    },
    /** Test helper: register a fake item for Zotero.Items.get. */
    _addItem(item) {
      items.set(item.id, item);
      return item;
    },
  };
  const context = vm.createContext({
    Zotero,
    Services: { startup: { shuttingDown: false } },
    ChromeUtils: {},
    console,
    setTimeout,
    clearTimeout,
  });
  for (const f of FILES) {
    const file = path.join(root, "content", f + ".js");
    vm.runInContext(readFileSync(file, "utf8"), context, { filename: file });
  }
  const SB = vm.runInContext("BetterTabs", context);
  return {
    SB,
    Zotero,
    files,
    logs,
    errors,
    run: code => vm.runInContext(code, context),
  };
}

/** Load and initialize the store (settings.json in /data/better-tabs). */
export async function loadWithStore(options) {
  const env = load(options);
  await env.SB.Store.init();
  return env;
}

/** Plain copy of a value from the vm realm, for deep comparisons. */
export function plain(value) {
  return value === undefined ? undefined : JSON.parse(JSON.stringify(value));
}

export const SETTINGS = "/data/better-tabs/settings.json";
export const GROUPS = "/data/better-tabs/groups.json";
