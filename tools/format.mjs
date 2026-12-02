// Rewrites the theme files in one consistent layout. Formatting only: it never
// changes what a theme renders.
//
//   node tools/format.mjs [theme-file ...]   (defaults to every theme)
//
// - workbench colors are grouped by area (with a comment per group) and sorted
//   inside each group, so related surfaces sit together;
// - token rules keep their order (order is precedence) and get one layout;
// - hex values are lowercased and a redundant "ff" alpha is dropped.
import { visit, format as formatJsonc, applyEdits } from "jsonc-parser";
import { readJson } from "./theme-file.mjs";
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
  if (!colors || typeof colors !== "object" || Array.isArray(colors)) throw new Error("expected color properties");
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
  if (!out.length) return "{}";
  out.pop();
  out[out.length - 1] = out.at(-1).replace(/,$/, "");
  return `{\n${out.join("\n")}\n  }`;
}

function formatSettings(s) {
  if (!s || typeof s !== "object" || Array.isArray(s)) throw new Error("expected style settings");
  const o = Object.create(null);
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
  if (!r || typeof r !== "object" || Array.isArray(r)) throw new Error("expected a token rule object");
  const lines = [];
  if (r.name !== undefined) lines.push(`"name": ${JSON.stringify(r.name)}`);
  if (r.scope !== undefined) {
    const scopes = Array.isArray(r.scope) ? r.scope : [r.scope];
    lines.push(
      !Array.isArray(r.scope)
        ? `"scope": ${JSON.stringify(scopes[0])}`
        : `"scope": [\n${scopes.map((s) => `        ${JSON.stringify(s)}`).join(",\n")}\n      ]`,
    );
  }
  if (r.settings !== undefined) lines.push(`"settings": ${formatSettings(r.settings)}`);
  for (const [key, value] of Object.entries(r)) {
    if (!["name", "scope", "settings"].includes(key)) lines.push(`${JSON.stringify(key)}: ${JSON.stringify(value)}`);
  }
  return `    {\n${lines.map((l) => `      ${l}`).join(",\n")}\n    }`;
}

function formatSemantic(sem) {
  if (!sem || typeof sem !== "object" || Array.isArray(sem)) throw new Error("expected semantic rules");
  const entries = Object.entries(sem).map(([k, v]) => {
    const val = typeof v === "string" ? JSON.stringify(hex(v)) : formatSettings(v);
    return `    ${JSON.stringify(k)}: ${val}`;
  });
  return `{\n${entries.join(",\n")}\n  }`;
}

const groupComments = new Set([...GROUPS.map(([group]) => "// " + group), "// other"]);

export function format(text) {
  const { value: theme, errors } = readJson(text);
  if (errors.length) throw new Error(errors.join("\n"));
  if (!theme || typeof theme !== "object" || Array.isArray(theme)) throw new Error("expected a theme object");
  let handwrittenComments = false;
  visit(text, { onComment: (start, length) => {
    if (!groupComments.has(text.slice(start, start + length))) handwrittenComments = true;
  } }, { allowTrailingComma: true });

  // Preserve user comments with JSONC's whitespace-only formatter. The compact
  // collection layout regenerates its own section headings for ordinary edits.
  if (handwrittenComments) {
    const edits = formatJsonc(text, undefined, { tabSize: 2, insertSpaces: true, eol: "\n" });
    return applyEdits(text, edits).trimEnd() + "\n";
  }

  const parts = [];
  for (const [key, value] of Object.entries(theme)) {
    let rendered;
    switch (key) {
      case "colors": rendered = formatColors(value); break;
      case "tokenColors":
        rendered = Array.isArray(value)
          ? `[\n${value.map(formatRule).join(",\n")}\n  ]`
          : JSON.stringify(value);
        break;
      case "semanticTokenColors": rendered = formatSemantic(value); break;
      default: rendered = JSON.stringify(value);
    }
    parts.push(`  ${JSON.stringify(key)}: ${rendered}`);
  }
  return `{\n${parts.join(",\n")}\n}\n`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();

function main() {
  const args = process.argv.slice(2);
  const checkOnly = args.includes("--check");
  const requested = args.filter((arg) => arg !== "--check");
  const files = requested.length ? requested : fs.readdirSync(path.join(repo, "themes")).flatMap((dir) => {
    const pkg = JSON.parse(fs.readFileSync(path.join(repo, "themes", dir, "package.json"), "utf8"));
    return pkg.contributes.themes.map((c) => path.join(repo, "themes", dir, c.path)).filter((f) => f.endsWith(".json"));
  });
  const changes = [];
  for (const file of files) {
    const before = fs.readFileSync(file, "utf8");
    try {
      const after = format(before);
      if (after !== before) changes.push({ file, after });
    } catch (error) {
      throw new Error(`${file}: ${error.message}`, { cause: error });
    }
  }
  for (const { file, after } of changes) {
    if (!checkOnly) fs.writeFileSync(file, after);
    console.log(`${checkOnly ? "needs formatting" : "formatted"}: ${path.relative(repo, file)}`);
  }
  if (checkOnly && changes.length) process.exitCode = 1;
}
