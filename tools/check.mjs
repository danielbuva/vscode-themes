// Validates the theme files and prints a short report.
//
//   node tools/check.mjs            (all themes)
//   node tools/check.mjs --contrast (also print composited contrast of syntax colors)
//
// Checks: JSONC syntax, duplicate keys, color value format, color ids unknown to
// the installed VS Code, and token rules whose properties are fully shadowed by a
// later rule with the identical selector (TextMate: equal selectors, last wins).
import { parse, visit, printParseErrorCode } from "jsonc-parser";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const showContrast = process.argv.includes("--contrast");
const app = process.env.VSCODE_APP ?? "/Applications/vscode.app/Contents/Resources/app";

// Every color id VS Code knows: core registry strings plus built-in extension contributions.
let known = null;
try {
  const bundle = fs.readFileSync(path.join(app, "out/vs/workbench/workbench.desktop.main.js"), "utf8");
  known = (id) => bundle.includes(JSON.stringify(id)) || /^terminal\.ansi/.test(id) || extColors.has(id);
  var extColors = new Set();
  for (const dir of fs.readdirSync(path.join(app, "extensions"))) {
    const pkg = path.join(app, "extensions", dir, "package.json");
    if (!fs.existsSync(pkg)) continue;
    for (const c of JSON.parse(fs.readFileSync(pkg, "utf8")).contributes?.colors ?? []) extColors.add(c.id);
  }
} catch {
  console.warn("VS Code not found; skipping color id validation (set VSCODE_APP)");
}
// Colors contributed by popular extensions that the themes style on purpose.
const thirdParty = /^(errorLens)\./;

const HEX = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const themes = fs.readdirSync(path.join(repo, "themes")).flatMap((t) => {
  const pkg = JSON.parse(fs.readFileSync(path.join(repo, "themes", t, "package.json"), "utf8"));
  return pkg.contributes.themes.map((c) => ({ id: t, label: c.label, file: path.join(repo, "themes", t, c.path) }));
});

const rgba = (hex) => {
  let h = hex.slice(1);
  if (h.length <= 4) h = [...h].map((c) => c + c).join("");
  const n = (i) => parseInt(h.slice(i, i + 2), 16);
  return [n(0), n(2), n(4), h.length === 8 ? n(6) / 255 : 1];
};
const over = (fg, bg) =>
  fg
    .slice(0, 3)
    .map((c, i) => c * fg[3] + bg[i] * (1 - fg[3]))
    .concat(1);
const lum = (c) =>
  c
    .slice(0, 3)
    .map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    .reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
export const contrast = (fg, bg) => {
  const b = rgba(bg),
    f = over(rgba(fg), b);
  const [x, y] = [lum(f), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

let problems = 0;
const report = (theme, msg) => (problems++, console.log(`  ✗ ${msg}`));

for (const t of themes) {
  console.log(`${t.id} (${path.relative(repo, t.file)})`);
  const text = fs.readFileSync(t.file, "utf8");
  const errors = [];
  const theme = parse(text, errors, { allowTrailingComma: false });
  for (const e of errors) report(t, `syntax: ${printParseErrorCode(e.error)} at offset ${e.offset}`);

  // Duplicate keys inside any object.
  const stack = [];
  visit(text, {
    onObjectBegin: () => stack.push(new Set()),
    onObjectEnd: () => stack.pop(),
    onObjectProperty: (key, offset) => {
      const seen = stack.at(-1);
      if (seen.has(key)) report(t, `duplicate key "${key}" at offset ${offset}`);
      seen.add(key);
    },
  });

  for (const [k, v] of Object.entries(theme.colors ?? {})) {
    if (typeof v !== "string" || !HEX.test(v)) report(t, `colors.${k}: invalid value ${JSON.stringify(v)}`);
    if (known && !known(k) && !thirdParty.test(k)) report(t, `colors.${k}: not a VS Code color id`);
  }
  for (const [k, v] of Object.entries(theme.semanticTokenColors ?? {})) {
    const c = typeof v === "string" ? v : v.foreground;
    if (c && !HEX.test(c)) report(t, `semanticTokenColors.${k}: invalid color ${c}`);
  }

  // Token rules: format and fully shadowed properties.
  const last = new Map(); // selector -> {prop -> rule index}
  const rules = theme.tokenColors ?? [];
  rules.forEach((r, i) => {
    const s = r.settings ?? {};
    for (const p of ["foreground", "background"])
      if (s[p] && !HEX.test(s[p])) report(t, `tokenColors[${i}] ${p}: invalid ${s[p]}`);
    if (s.fontStyle !== undefined && !/^\s*$|^(\s*(italic|bold|underline|strikethrough)\s*)+$/.test(s.fontStyle))
      report(t, `tokenColors[${i}] fontStyle: invalid "${s.fontStyle}"`);
    const scopes =
      r.scope === undefined ? [""] : (Array.isArray(r.scope) ? r.scope : r.scope.split(",")).map((x) => x.trim());
    const dupes = scopes.filter((x, j) => scopes.indexOf(x) !== j);
    if (dupes.length) report(t, `tokenColors[${i}] lists ${dupes.join(", ")} twice`);
    for (const sc of scopes) {
      for (const p of ["foreground", "fontStyle"]) {
        if (s[p] === undefined) continue;
        const m = last.get(sc) ?? new Map();
        m.set(p, i);
        last.set(sc, m);
      }
    }
  });
  rules.forEach((r, i) => {
    const s = r.settings ?? {};
    const scopes =
      r.scope === undefined ? [""] : (Array.isArray(r.scope) ? r.scope : r.scope.split(",")).map((x) => x.trim());
    for (const p of ["foreground", "fontStyle"]) {
      if (s[p] === undefined) continue;
      const dead = scopes.filter((sc) => last.get(sc).get(p) !== i);
      if (dead.length)
        report(t, `tokenColors[${i}]${r.name ? ` "${r.name}"` : ""} ${p} is overridden later for: ${dead.join(", ")}`);
    }
  });

  if (showContrast) {
    const bg = theme.colors["editor.background"];
    const seen = new Map();
    const add = (c, where) => c && seen.set(c.toLowerCase(), [...(seen.get(c.toLowerCase()) ?? []), where]);
    add(theme.colors["editor.foreground"], "editor.foreground");
    rules.forEach((r) => add(r.settings?.foreground, r.name ?? [r.scope].flat()[0] ?? "default"));
    for (const [k, v] of Object.entries(theme.semanticTokenColors ?? {}))
      add(typeof v === "string" ? v : v.foreground, `semantic ${k}`);
    console.log(`  contrast on ${bg}:`);
    [...seen]
      .sort((a, b) => contrast(a[0], bg) - contrast(b[0], bg))
      .forEach(([c, w]) =>
        console.log(
          `    ${contrast(c, bg).toFixed(2).padStart(5)}  ${c.padEnd(9)} ${[...new Set(w)].slice(0, 3).join(" | ")}`,
        ),
      );
  }
}
console.log(problems ? `\n${problems} problem(s)` : "\nall good");
process.exitCode = problems ? 1 : 0;
