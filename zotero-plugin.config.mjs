// Adapted from Weavero (https://github.com/mjthoraval/Weavero,
// zotero-plugin.config.ts, commit aab8fc5): plain JavaScript, no esbuild,
// files copied as they are; the runner prefs and `server.devtools: false`
// are taken over with their reasons.
//
// Configuration of zotero-plugin-scaffold, used only for the tests in a real
// Zotero (`npm run test:zotero`). The .xpi is still built by
// scripts/build.mjs; the scaffold's own build and release are not used.
import { readFileSync } from "node:fs";
import { defineConfig } from "zotero-plugin-scaffold";

const manifest = JSON.parse(readFileSync(new URL("./manifest.json", import.meta.url), "utf8"));

export default defineConfig({
  name: manifest.name,
  id: manifest.applications.zotero.id,
  namespace: "better-tabs",

  // The plugin's files sit at the root of the repository. The scaffold
  // removes the `source` prefix from every copied path; an empty list keeps
  // the paths as they are (content/core.js → <dist>/addon/content/core.js).
  source: [],
  dist: ".scaffold/build",

  build: {
    // Exactly the files that scripts/build.mjs puts into the .xpi.
    assets: ["manifest.json", "bootstrap.js", "content/**/*", "locale/**/*", "!**/.DS_Store"],
    // manifest.json is used as it is (no update_url from the scaffold).
    makeManifest: { enable: false },
    // locale/*/better-tabs.ftl and its IDs stay as they are.
    fluent: { prefixFluentMessages: false, prefixLocaleFiles: false, ignore: [], dts: false },
    prefs: { prefixPrefKeys: false, dts: false, prefix: "extensions.zotero.better-tabs" },
  },

  server: {
    // No Browser Toolbox on the runner's Zotero: an attached toolbox keeps
    // every closed reader document in memory (Weavero's measurements).
    devtools: false,
  },

  test: {
    // BTABS_VISUAL=1: only the pictures for a look by eye (workflow “Visual”)
    entries: [process.env.BTABS_VISUAL ? "test/visual" : "test/zotero"],
    // The suite starts when the settings and the groups are loaded
    // (BetterTabs.startup sets Groups.path after Store.init and Groups.init).
    startupDelay: 2000,
    waitForPlugin: "() => !!(Zotero.BetterTabs && Zotero.BetterTabs.Groups && Zotero.BetterTabs.Groups.path)",
    mocha: { timeout: 30000 },
    abortOnFail: false,
    // One pass, then Zotero quits (also needs --exit-on-finish on the command line).
    watch: false,
    prefs: {
      // The scaffold turns Zotero's debug output on at the highest level; it
      // slows the run down and fills the memory of the test machine
      "extensions.zotero.debug.log": false,
      "extensions.zotero.debug.time": false,
      // The runner's window is in the background whenever the plugin focuses the main
      // window (after a drag, for instance); timers in background windows are slowed
      // down more and more, and every wait of the tests with them
      "dom.min_background_timeout_value": 4,
      "dom.timeout.enable_budget_throttling": false,
      // Windows throttles a covered or occluded window, and timers in it then stall.
      "widget.windows.window_occlusion_tracking.enabled": false,
      "widget.windows.window_occlusion_tracking_display_state.enabled": false,
      // macOS: let the runner's windows take focus while Zotero is in the background.
      ...(process.platform === "darwin" ? { "focusmanager.testmode": true } : {}),
    },
  },
});
