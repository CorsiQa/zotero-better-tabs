// Keyboard shortcuts (content/shortcuts.js, BetterTabs.Shortcuts).
import { assert } from "chai";
import { load, loadWithStore, plain } from "./sandbox.mjs";

/** A keydown event as the browser delivers it. */
function key(k, code, mods = {}) {
  return Object.assign({ key: k, code, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false }, mods);
}

describe("Shortcuts", function () {
  it("normalizes a shortcut: fixed order of the modifiers, upper-case letters", function () {
    const { SB } = load();
    const N = c => SB.Shortcuts.normalize(c);
    assert.equal(N("Shift+accel+e"), "accel+shift+E");
    assert.equal(N("alt + accel + ArrowRight"), "accel+alt+ArrowRight");
    assert.equal(N(""), "");
  });

  it("accepts only shortcuts with Ctrl/Cmd or Alt, or function keys", function () {
    const { SB } = load();
    const V = c => SB.Shortcuts.valid(c);
    assert.isTrue(V("accel+shift+E"));
    assert.isTrue(V("alt+G"));
    assert.isTrue(V("F7"));
    assert.isTrue(V(""), "no shortcut is allowed");
    assert.isFalse(V("shift+E"));
    assert.isFalse(V("E"));
  });

  it("reads Ctrl as accel on Windows and Linux and Cmd as accel on macOS", function () {
    const win = load({ platform: "win" }).SB.Shortcuts;
    const mac = load({ platform: "mac" }).SB.Shortcuts;
    // Letters follow the keyboard layout; Shift does not matter
    assert.equal(win.fromEvent(key("E", "KeyE", { ctrlKey: true, shiftKey: true })), "accel+shift+E");
    // German QWERTZ: the key labelled Z sits where QWERTY has Y
    assert.equal(win.fromEvent(key("z", "KeyY", { ctrlKey: true })), "accel+Z");
    assert.equal(win.fromEvent(key("y", "KeyZ", { ctrlKey: true })), "accel+Y");
    // No Latin letter (another script, Option on macOS): the position decides
    assert.equal(win.fromEvent(key("я", "KeyZ", { ctrlKey: true })), "accel+Z");
    assert.equal(mac.fromEvent(key("Ω", "KeyZ", { metaKey: true, altKey: true })), "accel+alt+Z");
    assert.equal(mac.fromEvent(key("e", "KeyE", { metaKey: true, shiftKey: true })), "accel+shift+E");
    assert.equal(mac.fromEvent(key("e", "KeyE", { ctrlKey: true })), "ctrl+E");
    assert.equal(win.fromEvent(key("ArrowRight", "ArrowRight", { ctrlKey: true, altKey: true })), "accel+alt+ArrowRight");
    assert.isNull(win.fromEvent(key("Control", "ControlLeft", { ctrlKey: true })), "a bare modifier is no shortcut");
  });

  it("shows a shortcut in the form of the platform", function () {
    const win = load({ platform: "win" }).SB.Shortcuts;
    const mac = load({ platform: "mac" }).SB.Shortcuts;
    assert.equal(win.format("accel+shift+E"), "Ctrl+Shift+E");
    assert.equal(mac.format("accel+shift+E"), "⌘⇧E");
    assert.equal(win.format("accel+alt+ArrowLeft"), "Ctrl+Alt+←");
  });

  it("takes the first default candidate that Zotero does not use", function () {
    const { SB } = load();
    SB.TabsAPI = { mainWindow: () => ({}) };
    SB.Shortcuts.zoteroShortcuts = () => new Map([["accel+alt+ArrowRight", "Zotero"], ["accel+alt+ArrowUp", "Zotero"]]);
    assert.equal(SB.Shortcuts.defaultOf("nextGroup"), "accel+alt+PageDown");
    assert.equal(SB.Shortcuts.defaultOf("previousGroup"), "accel+alt+ArrowLeft");
    assert.equal(SB.Shortcuts.defaultOf("collapseAllGroups"), "accel+alt+Home");
    assert.equal(SB.Shortcuts.defaultOf("searchTabs"), "accel+shift+E");
  });

  it("stores only shortcuts that differ from the default", async function () {
    const { SB } = await loadWithStore();
    SB.TabsAPI = { mainWindow: () => null };
    await SB.Shortcuts.set("searchTabs", "accel+shift+K");
    await SB.Shortcuts.set("newGroup", "alt+N");
    assert.deepEqual(plain(SB.setting("shortcuts")), { searchTabs: "accel+shift+K", newGroup: "alt+N" });
    assert.equal(SB.Shortcuts.get("searchTabs"), "accel+shift+K");
    await SB.Shortcuts.set("searchTabs", "accel+shift+E");
    assert.deepEqual(plain(SB.setting("shortcuts")), { newGroup: "alt+N" });
    assert.equal(SB.Shortcuts.all().undo, "accel+Z");
  });
});
