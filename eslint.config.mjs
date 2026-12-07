// Taken over from Better Annotations (eslint.config.mjs, commit 78bf6bf): global BetterTabs.
// Static check of the plugin code: undeclared names (like a missing `const`)
// break whole parts of the interface at run time. Run: npx eslint@9 .
// The plugin itself has no build step; this file is only for checks.
export default [
  {
    files: ["bootstrap.js", "content/**/*.js"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "script",
      globals: {
        Zotero: "readonly", Services: "readonly", Components: "readonly", ChromeUtils: "readonly",
        IOUtils: "readonly", PathUtils: "readonly", Cc: "readonly", Ci: "readonly", Cu: "readonly",
        BetterTabs: "writable", FamilyHost: "writable",
        window: "readonly", document: "readonly", console: "readonly", setTimeout: "readonly", clearTimeout: "readonly",
        setInterval: "readonly", clearInterval: "readonly", URL: "readonly", Blob: "readonly", TextEncoder: "readonly",
        TextDecoder: "readonly", AbortController: "readonly", structuredClone: "readonly", Intl: "readonly",
        fetch: "readonly", btoa: "readonly", atob: "readonly", requestAnimationFrame: "readonly", DOMParser: "readonly",
        XMLSerializer: "readonly", Node: "readonly", Event: "readonly", CustomEvent: "readonly", MutationObserver: "readonly",
        ResizeObserver: "readonly", queueMicrotask: "readonly", performance: "readonly",
        // bootstrap.js entry points
        install: "writable", uninstall: "writable", startup: "writable", shutdown: "writable",
        onMainWindowLoad: "writable", onMainWindowUnload: "writable",
      },
    },
    rules: { "no-undef": "error" },
  },
];
