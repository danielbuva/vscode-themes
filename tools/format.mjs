// Rewrites the theme files in one consistent layout. Formatting only: it never
// changes what a theme renders.
//
//   node tools/format.mjs [theme-file ...]   (defaults to every theme)
//
// - workbench colors are grouped by area (with a comment per group) and sorted
//   inside each group, so related surfaces sit together;
// - token rules keep their order (order is precedence) and get one layout;
// - hex values are lowercased and a redundant "ff" alpha is dropped.
import { parse } from "jsonc-parser";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const GROUPS = [
  [
    "base",
    /^(foreground|descriptionForeground|disabledForeground|errorForeground|icon\.|focusBorder|contrast|selection\.|widget\.|sash\.|scrollbar|progressBar|textLink|textBlockQuote|textCodeBlock|textPreformat|textSeparator|toolbar\.|profileBadge|badge\.|charts\.)/,
  ],
  ["buttons and inputs", /^(button\.|extensionButton|checkbox|dropdown|input|keybindingLabel|settings\.|radio\.)/],
  ["title bar, command center and menus", /^(titleBar|commandCenter|menu|menubar|window\.)/],
  ["activity bar", /^activityBar/],
  ["side bar, lists and quick input", /^(sideBar|list|tree\.|pickerGroup|quickInput|breadcrumb)/],
  ["editor groups and tabs", /^(editorGroup|tab\.)/],
  [
    "editor",
    /^(editor\.|editorCursor|editorLineNumber|editorIndentGuide|editorWhitespace|editorRuler|editorBracket|editorCodeLens|editorLink|editorInlayHint|editorGhostText|editorGutter|editorOverviewRuler|editorError|editorWarning|editorInfo|editorHint|editorUnnecessary|editorLightBulb|minimap)/,
  ],
  [
    "editor widgets and peek views",
    /^(editorWidget|editorHoverWidget|editorSuggestWidget|editorMarkerNavigation|peekView|debugExceptionWidget|editorStickyScroll)/,
  ],
  ["notifications", /^notification/],
  ["diff, merge and source control", /^(diffEditor|merge|gitDecoration|scmGraph|scm\.)/],
  ["symbol icons", /^symbolIcon/],
  ["panel and terminal", /^(panel|terminal|outputView)/],
  ["status bar", /^statusBar/],
  ["debugging", /^debug/],
  ["welcome and walkthroughs", /^(welcomePage|walkThrough)/],
  ["extensions", /^errorLens/],
];

const hex = (v) =>
  typeof v === "string" && /^#[0-9a-f]+$/i.test(v) ? v.toLowerCase().replace(/^(#[0-9a-f]{6})ff$/, "$1") : v;

function formatColors(colors) {
  const buckets = new Map(GROUPS.map(([g]) => [g, []]));
  buckets.set("other", []);
  for (const k of Object.keys(colors)) {
    const g = GROUPS.find(([, re]) => re.test(k))?.[0] ?? "other";
    buckets.get(g).push(k);
  }
  const out = [];
  for (const [g, keys] of buckets) {
    if (!keys.length) continue;
    out.push(`    // ${g}`);
    for (const k of keys.sort((a, b) => a.localeCompare(b, "en")))
      out.push(`    ${JSON.stringify(k)}: ${JSON.stringify(hex(colors[k]))},`);
    out.push("");
  }
  out.pop();
  out[out.length - 1] = out.at(-1).replace(/,$/, "");
  return `{\n${out.join("\n")}\n  }`;
}

function formatSettings(s) {
  const o = {};
  for (const k of ["foreground", "background", "fontStyle"])
    if (s[k] !== undefined) o[k] = k === "fontStyle" ? s[k].trim().replace(/\s+/g, " ") : hex(s[k]);
  for (const k of Object.keys(s)) if (!(k in o)) o[k] = s[k];
  return (
    "{ " +
    Object.entries(o)
      .map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`)
      .join(", ") +
    " }"
  );
}

function formatRule(r) {
  const lines = [];
  if (r.name) lines.push(`"name": ${JSON.stringify(r.name)}`);
  if (r.scope !== undefined) {
    const scopes = Array.isArray(r.scope) ? r.scope : [r.scope];
    lines.push(
      scopes.length === 1
        ? `"scope": ${JSON.stringify(scopes[0])}`
        : `"scope": [\n${scopes.map((s) => `        ${JSON.stringify(s)}`).join(",\n")}\n      ]`,
    );
  }
  lines.push(`"settings": ${formatSettings(r.settings ?? {})}`);
  return `    {\n${lines.map((l) => `      ${l}`).join(",\n")}\n    }`;
}

function formatSemantic(sem) {
  const entries = Object.entries(sem).map(([k, v]) => {
    const val = typeof v === "string" ? JSON.stringify(hex(v)) : formatSettings(v);
    return `    ${JSON.stringify(k)}: ${val}`;
  });
  return `{\n${entries.join(",\n")}\n  }`;
}

export function format(text) {
  const errors = [];
  const t = parse(text, errors);
  if (errors.length) throw new Error("cannot parse theme");
  const parts = [`  "$schema": "vscode://schemas/color-theme"`, `  "name": ${JSON.stringify(t.name)}`];
  if (t.type) parts.push(`  "type": ${JSON.stringify(t.type)}`);
  parts.push(`  "colors": ${formatColors(t.colors ?? {})}`);
  parts.push(`  "tokenColors": [\n${(t.tokenColors ?? []).map(formatRule).join(",\n")}\n  ]`);
  if (t.semanticHighlighting !== undefined) parts.push(`  "semanticHighlighting": ${t.semanticHighlighting}`);
  if (t.semanticTokenColors) parts.push(`  "semanticTokenColors": ${formatSemantic(t.semanticTokenColors)}`);
  return `{\n${parts.join(",\n")}\n}\n`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();

function main() {
  const files = process.argv.slice(2).length
    ? process.argv.slice(2)
    : fs.readdirSync(path.join(repo, "themes")).flatMap((d) => {
        const pkg = JSON.parse(fs.readFileSync(path.join(repo, "themes", d, "package.json"), "utf8"));
        return pkg.contributes.themes.map((c) => path.join(repo, "themes", d, c.path));
      });
  for (const f of files) {
    const before = fs.readFileSync(f, "utf8");
    const after = format(before);
    if (after !== before) {
      fs.writeFileSync(f, after);
      console.log(`formatted ${path.relative(repo, f)}`);
    }
  }
}
