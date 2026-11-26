/* Helpers for the tests in a real Zotero.
 *
 * Imported by the spec files; the test runner of zotero-plugin-scaffold
 * bundles each spec with esbuild and runs it in its own window, in which
 * Zotero, IOUtils and PathUtils are available. The plugin is reached through
 * Zotero.BetterTabs, its tab bar through BetterTabs.TabBars.
 *
 * minimalPDFBytes() is adapted from Weavero
 * (https://github.com/mjthoraval/Weavero, test/000-helpers.spec.js,
 * commit aab8fc5).
 */

/* global Zotero, IOUtils, PathUtils */

export function SB() {
  const sb = Zotero.BetterTabs;
  if (!sb) {
    throw new Error("Better Tabs is not running (Zotero.BetterTabs is missing)");
  }
  return sb;
}

export const G = () => SB().Groups;
export const win = () => Zotero.getMainWindow();
export const bar = () => SB().TabBars.bars.get(win()) || null;

export function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

/** Poll cb until it returns a truthy value (returned) or throw after timeout ms. */
export async function waitFor(cb, what, timeout = 15000, interval = 50) {
  const start = Date.now();
  let last = null;
  for (;;) {
    let v = null;
    try {
      v = await cb();
    }
    catch (e) {
      last = e;
    }
    if (v) {
      return v;
    }
    if (Date.now() - start > timeout) {
      throw new Error("Timed out waiting for " + (what || "a condition") + (last ? " (last error: " + last.message + ")" : ""));
    }
    await sleep(interval);
  }
}

/** One frame and a pause, so that a render that was scheduled has run. */
export async function settle(ms = 100) {
  await new Promise(r => win().requestAnimationFrame(() => r()));
  await sleep(ms);
}

// --- Documents -------------------------------------------------------------

/** A one-page PDF with correct xref offsets, so that pdf.js opens it without repairs. */
export function minimalPDFBytes() {
  const objs = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] >>\nendobj\n",
  ];
  let body = "%PDF-1.4\n";
  const offsets = [];
  for (const o of objs) {
    offsets.push(body.length);
    body += o;
  }
  const xrefPos = body.length;
  let xref = "xref\n0 4\n0000000000 65535 f \n";
  for (const off of offsets) {
    xref += String(off).padStart(10, "0") + " 00000 n \n";
  }
  return body + xref + "trailer\n<< /Size 4 /Root 1 0 R >>\nstartxref\n" + xrefPos + "\n%%EOF\n";
}

let counter = 0;

/** A regular item (journal article) with title, date and authors. */
export async function createParent({ title = "Untitled", date = "", creators = [] } = {}) {
  const item = new Zotero.Item("journalArticle");
  item.libraryID = Zotero.Libraries.userLibraryID;
  item.setField("title", title);
  if (date) {
    item.setField("date", date);
  }
  item.setCreators(creators.map(c => Object.assign({ creatorType: "author" }, c)));
  await item.saveTx();
  return item;
}

/** Import the minimal PDF as an attachment (standalone, or child of parentItemID). */
export async function importPDF(name, { parentItemID } = {}) {
  counter++;
  const file = PathUtils.join(PathUtils.tempDir, "btabs-test-" + Date.now() + "-" + counter + ".pdf");
  await IOUtils.writeUTF8(file, minimalPDFBytes());
  try {
    const options = { file: Zotero.File.pathToFile(file) };
    if (parentItemID) {
      options.parentItemID = parentItemID;
    }
    const att = await Zotero.Attachments.importFromFile(options);
    if (name) {
      att.setField("title", name);
      await att.saveTx();
    }
    return att;
  }
  finally {
    await IOUtils.remove(file, { ignoreAbsent: true });
  }
}

/** "libraryID/key", as Better Tabs stores members and pins. */
export const keyOf = item => item.libraryID + "/" + item.key;

/** The tab of an item in the main window, or null. */
export function tabOf(item) {
  return win().Zotero_Tabs._tabs.find(t => t.data && t.data.itemID === item.id) || null;
}

/** Open an attachment in a tab of the main window; returns the tab ID. */
export async function openDoc(att) {
  await Zotero.Reader.open(att.id, null, { openInBackground: false });
  const tab = await waitFor(() => tabOf(att), "the tab of " + att.getField("title"));
  return tab.id;
}

/** n new PDFs, each open in a tab: [{ att, id, key }]. */
export async function openDocs(n, prefix = "Doc") {
  const out = [];
  for (let i = 1; i <= n; i++) {
    const att = await importPDF(prefix + " " + i);
    const id = await openDoc(att);
    out.push({ att, id, key: keyOf(att) });
  }
  // Every tab must be drawn by the tab bar
  await waitFor(() => out.every(d => bar() && bar().nodes.has(d.id)), "the tab bar to draw the new tabs");
  return out;
}

/** Close every document tab of the main window. */
export async function closeAllDocs() {
  const tabs = win().Zotero_Tabs;
  const ids = tabs._tabs.filter(t => t.id !== "zotero-pane").map(t => t.id);
  if (ids.length) {
    tabs.close(ids);
  }
  await waitFor(() => tabs._tabs.length === 1, "all document tabs to close");
}

// --- State of the plugin -----------------------------------------------------

/**
 * A clean start for each test: no document tabs, no groups or pins, no undo
 * steps, default settings in English. Animations are off unless a test
 * turns them on, so that collapsing takes effect at once.
 */
export async function reset({ animations = false } = {}) {
  await closeAllDocs();
  const g = G();
  g.data = g.sanitize(null);
  g.undoStack.length = 0;
  g.emit();
  await g.flush();
  const Store = SB().Store;
  await Store.resetSettings();
  await Store.setSettings({ language: "en", animations });
  await waitFor(() => bar(), "the tab bar of Better Tabs");
  await settle();
}

/** Path of a file in the data folder of Better Tabs. */
export function dataPath(name) {
  return PathUtils.join(Zotero.DataDirectory.dir, SB().DATA_DIR, name);
}

/** Content of a JSON file in the data folder, or null. */
export async function readData(name) {
  try {
    return JSON.parse(await IOUtils.readUTF8(dataPath(name)));
  }
  catch (e) {
    return null;
  }
}

/** Wait until groups.json on disk passes check(data); returns the data. */
export function waitForGroupsFile(check, what) {
  return waitFor(async () => {
    const data = await readData("groups.json");
    return data && check(data) ? data : null;
  }, "groups.json: " + what);
}

// --- The tab bar ---------------------------------------------------------------

/** Elements of the strip in their order: "tab:<id>", "head:<group id>". */
export function stripOrder() {
  return [...bar().strip.children]
    .filter(el => el.matches(".tab, .btabs-head"))
    .map(el => (el.matches(".btabs-head") ? "head:" + el.dataset.group : "tab:" + el.dataset.id));
}

export const tabNode = id => bar().strip.querySelector(`.tab[data-id="${id}"]`);
export const headNode = groupID => bar().strip.querySelector(`.btabs-head[data-group="${groupID}"]`);

/** Keydown as the keyboard sends it; combo like "accel+shift+U" (accel: Cmd on macOS, else Ctrl). */
export function press(combo, target) {
  const w = win();
  const parts = combo.split("+");
  const key = parts.pop();
  const has = m => parts.includes(m);
  const accel = has("accel");
  const init = {
    key: key.length === 1 ? (has("shift") ? key.toUpperCase() : key.toLowerCase()) : key,
    code: /^[A-Z]$/i.test(key) ? "Key" + key.toUpperCase() : key,
    ctrlKey: (accel && !Zotero.isMac) || has("ctrl"),
    metaKey: accel && Zotero.isMac,
    altKey: has("alt"),
    shiftKey: has("shift"),
    bubbles: true,
    cancelable: true,
  };
  const event = new w.KeyboardEvent("keydown", init);
  (target || w.document.documentElement).dispatchEvent(event);
  return event;
}

/** A left mouse button press as the tab bar handles it (selection, marking with accel). */
export function mouseDown(el, { accel = false } = {}) {
  const w = win();
  el.dispatchEvent(new w.MouseEvent("mousedown", {
    button: 0,
    bubbles: true,
    cancelable: true,
    ctrlKey: accel && !Zotero.isMac,
    metaKey: accel && Zotero.isMac,
  }));
}
