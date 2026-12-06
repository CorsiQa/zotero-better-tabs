/* Better Tabs – bootstrap
 *
 * Zotero calls these functions when the plugin is installed, started, shut down
 * or uninstalled. The actual logic lives in content/*.js.
 *
 * Adapted from Better Annotations (bootstrap.js, commit 775e8db).
 */

/* global Zotero, Services, Components, APP_SHUTDOWN, BetterTabs, FamilyHost */

var chromeHandle = null;

function install(data, reason) {}

async function startup({ id, version, rootURI }, reason) {
  await Zotero.initializationPromise;
  try {
    // chrome://better-tabs/content/ for windows of the plugin
    const aomStartup = Components.classes["@mozilla.org/addons/addon-manager-startup;1"]
      .getService(Components.interfaces.amIAddonManagerStartup);
    const manifestURI = Services.io.newURI(rootURI + "manifest.json");
    chromeHandle = aomStartup.registerChrome(manifestURI, [["content", "better-tabs", "content/"]]);
  }
  catch (e) {
    Zotero.logError(e);
  }
  try {
    Services.scriptloader.loadSubScript(rootURI + "content/core.js");
    // Design tokens and the family UI kit (shared by all plugins of “Better for Zotero”)
    for (const file of ["design-tokens", "family-ui", "family-strings"]) {
      Services.scriptloader.loadSubScript(rootURI + "content/" + file + ".js");
    }
    // The languages of Better Annotations (decision of 2026-12-06)
    for (const lang of ["en", "de", "es", "fr", "it", "ja", "pl", "pt", "ru", "zh", "zh-TW"]) {
      try {
        Services.scriptloader.loadSubScript(rootURI + "content/locale/" + lang + ".js");
      }
      catch (e) {
        Zotero.logError(e); // missing language: English is used instead
      }
    }
    for (const file of ["family", "tabs-api", "document-api", "titles", "groups", "marks", "shortcuts", "group-panel", "overview", "popout", "hover-preview", "menus", "integrations", "auto-group", "search", "sessions", "progress", "tabbar", "windows", "conflicts", "prefs-style", "prefs-ui", "prefs-pages", "preview"]) {
      Services.scriptloader.loadSubScript(rootURI + "content/" + file + ".js");
    }
    await BetterTabs.startup({ id, version, rootURI });
  }
  catch (e) {
    Zotero.logError(e);
  }
}

function onMainWindowLoad({ window }, reason) {
  try {
    BetterTabs?.onMainWindowLoad(window);
  }
  catch (e) {
    Zotero.logError(e);
  }
}

function onMainWindowUnload({ window }, reason) {
  try {
    BetterTabs?.onMainWindowUnload(window);
  }
  catch (e) {
    Zotero.logError(e);
  }
}

function shutdown(data, reason) {
  if (reason === APP_SHUTDOWN) {
    return;
  }
  try {
    if (typeof BetterTabs !== "undefined" && BetterTabs) {
      BetterTabs.shutdown();
    }
  }
  catch (e) {
    Zotero.logError(e);
  }
  if (chromeHandle) {
    chromeHandle.destruct();
    chromeHandle = null;
  }
  BetterTabs = undefined;
  FamilyHost = undefined;
}

function uninstall(data, reason) {
  // The data folder in the Zotero data directory is kept on purpose,
  // so that a reinstallation finds the settings, groups and pinned tabs again.
}
