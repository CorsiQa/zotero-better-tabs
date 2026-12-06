// Checks the styles of the plugin against rules of the design system
// “Better for Zotero” that a script can test:
//   1. no color values of their own (hex, rgb(), hsl()); fallbacks inside
//      var(--zotero-variable, …) are allowed, as is a line marked with
//      “design-allow” and a reason (e.g. the color model of the color picker)
//   2. no focus ring with --color-focus-border (white on Windows)
//   3. --accent-blue only as the fallback of --color-accent (design-tokens.js)
//
//   node scripts/check-design.mjs
//
// Taken from Better Annotations (scripts/check-design.mjs, commit 283adad);
// changed: every file of content/ with styles or elements is checked, only
// data files are skipped.
//
// The script knows no plugin prefix, so the same file works in every plugin
// of the family. Values belong in content/design-tokens.js.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = new URL("..", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");

// Data, not styles: palettes and default colors (core.js), logos, generated tokens; every other file of content/ is checked
const SKIP = ["content/design-tokens.js", "content/family.js", "content/family-strings.js", "content/core.js"];

const COLOR = /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?)\(/g;

/** Removes var(--name, fallback) so that the fallbacks of Zotero's variables do not count. */
function withoutFallbacks(line) {
  let prev;
  do {
    prev = line;
    line = line.replace(/var\(--[\w-]+\s*,\s*(?:[^()]|\([^()]*\))*\)/g, "var()");
  } while (line !== prev);
  return line;
}

function check(file) {
  const findings = [];
  readFileSync(join(root, file), "utf8").split("\n").forEach((line, i) => {
    if (/design-allow/.test(line) || /^\s*(\/\/|\*|\/\*)/.test(line)) {
      return;
    }
    const at = `${file}:${i + 1}`;
    const bare = withoutFallbacks(line)
      .replace(/(["'`])(?:data:|chrome:|resource:|https?:)[^"'`]*\1/g, "")
      .replace(/#[\w-]*[g-zG-Z_-][\w-]*/g, ""); // ids and selectors such as #bac-root
    for (const m of bare.match(COLOR) || []) {
      findings.push(`${at}: color value of its own “${m}”`);
    }
    if (/--color-focus-border/.test(line)) {
      findings.push(`${at}: focus ring with --color-focus-border (use --color-accent)`);
    }
    if (/--accent-blue/.test(line) && !/--color-accent\s*,\s*var\(--accent-blue/.test(line)) {
      findings.push(`${at}: --accent-blue without --color-accent`);
    }
  });
  return findings;
}

const files = readdirSync(join(root, "content")).filter(f => f.endsWith(".js") || f.endsWith(".css"))
  .map(f => "content/" + f).filter(f => !SKIP.includes(f));
let errors = 0;
for (const file of files) {
  const findings = check(file);
  if (!findings.length) {
    continue;
  }
  errors += findings.length;
  findings.forEach(f => console.log("error   " + f));
}
console.log(errors ? `${errors} problem(s) in files that follow the design system.` : `Design check passed (${files.length} file(s) checked).`);
process.exit(errors ? 1 : 0);
