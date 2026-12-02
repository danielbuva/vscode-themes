// Offline collection checks. See validation.md for the registry and readability policy.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readJson } from "./theme-file.mjs";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const registry = JSON.parse(fs.readFileSync(new URL("./data/workbench-colors.json", import.meta.url)));
const colorIds = new Set(registry.colors);
// The only third-party color contributions used by the collection (usernamehw.errorlens).
for (const severity of ["error", "warning", "hint", "info"]) colorIds.add(`errorLens.${severity}Foreground`);

const contracts = {
  nya: ["dani.nya", "nya", "vs-dark", "^1.76.0"],
  danica: ["dani.danica", "danica", "vs-dark", "^1.76.0"],
  laurent: ["dani.laurent", "laurent", "vs-dark", "^1.76.0"],
  "cute-theme": ["dani.cute-theme-hi", "cute theme", "hc-light", "^1.69.0"],
};
const hex = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const isColor = (value) => typeof value === "string" && hex.test(value);
const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const isText = (value) => typeof value === "string" && value.trim().length > 0;
const validStyle = (value) => typeof value === "string" &&
  value.trim().split(/\s+/).every((word) => ["", "italic", "bold", "underline", "strikethrough"].includes(word));
const typeId = "[\\w][\\w+\\-]*";
const semanticSelector = new RegExp(`^(${typeId}|\\*)(\\.${typeId})*(:${typeId})?$`);

function rgba(value) {
  let digits = value.slice(1);
  if (digits.length <= 4) digits = [...digits].map((c) => c.repeat(2)).join("");
  return [...digits.matchAll(/../g)].map(([byte]) => parseInt(byte, 16));
}

function luminance(rgb) {
  const linear = rgb.map((c) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
}

// A translucent background has no single ratio without an identified backing surface.
export function contrast(foreground, background) {
  if (!isColor(foreground) || !isColor(background)) return undefined;
  const fg = rgba(foreground), bg = rgba(background);
  if ((bg[3] ?? 255) !== 255) return undefined;
  const alpha = (fg[3] ?? 255) / 255;
  const merged = bg.slice(0, 3).map((c, i) => fg[i] * alpha + c * (1 - alpha));
  const a = luminance(merged), b = luminance(bg);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

function checkStyle(style, location, semantic, report) {
  if (!isObject(style)) {
    report("error", location, "expected a style object");
    return;
  }
  for (const [key, value] of Object.entries(style)) {
    let valid;
    switch (key) {
      case "background":
        report("advice", location, "VS Code does not render per-token background styles");
        // fall through
      case "foreground": valid = isColor(value); break;
      case "fontStyle": valid = validStyle(value); break;
      case "bold": case "italic": case "underline": case "strikethrough":
        valid = semantic && typeof value === "boolean";
        if (semantic && style.fontStyle !== undefined) report("advice", location, `fontStyle overrides ${key}`);
        break;
      case "fontFamily": valid = !semantic && isText(value); break;
      case "fontSize": case "lineHeight": valid = !semantic && typeof value === "number"; break;
      default: report("error", location, `unknown style property "${key}"`); continue;
    }
    if (!valid) report("error", location, `invalid ${key}: ${JSON.stringify(value)}`);
  }
}

function checkTokens(rules, report) {
  const earlier = new Map();
  for (const [i, rule] of rules.entries()) {
    const loc = `tokenColors[${i}]`;
    if (!isObject(rule)) { report("error", loc, "expected a rule object"); continue; }
    for (const key of Object.keys(rule)) {
      if (!["name", "scope", "settings"].includes(key)) report("error", loc, `unknown rule property "${key}"`);
    }
    if (rule.name !== undefined && typeof rule.name !== "string") report("error", loc, "expected a string name");
    checkStyle(rule.settings, loc, false, report);
    // vscode-textmate splits a string on commas; array entries are individual selectors.
    const scopes = typeof rule.scope === "string" ? rule.scope.split(",") : rule.scope;
    if (scopes !== undefined && (!Array.isArray(scopes) || !scopes.every((item) => typeof item === "string"))) {
      report("error", loc, "expected a scope string or list of scope strings");
      continue;
    }
    if (scopes?.length === 0) report("advice", loc, "empty scope list matches no tokens");
    const selectors = (scopes ?? [""]).map((sc) => sc.trim().replace(/\s+/g, " "));
    if (new Set(selectors).size !== selectors.length) report("advice", loc, "duplicate selector in the same rule");
    if (!isObject(rule.settings)) continue;
    for (const selector of new Set(selectors)) {
      const previous = earlier.get(selector) ?? new Map();
      for (const key of Object.keys(rule.settings)) {
        if (previous.has(key)) {
          report("advice", loc, `${key} overrides tokenColors[${previous.get(key)}] for "${selector || "(default)"}"`);
        }
        previous.set(key, i);
      }
      earlier.set(selector, previous);
    }
  }
}

export function validateTheme(theme, report) {
  if (!isObject(theme)) { report("error", "theme", "expected an object"); return; }
  if (theme.colors !== undefined && !isObject(theme.colors)) report("error", "colors", "expected an object");
  if (isObject(theme.colors)) {
    const opaque = [];
    for (const [key, value] of Object.entries(theme.colors)) {
      if (!colorIds.has(key)) report("error", `colors.${key}`, `unknown in the VS Code ${registry.version} registry`);
      if (registry.transparent.includes(key) && isColor(value) && (rgba(value)[3] ?? 255) === 255) opaque.push(key);
      if (!isColor(value) && value !== "default") report("error", `colors.${key}`, `invalid color ${JSON.stringify(value)}`);
    }
    if (opaque.length) report("advice", "colors", `opaque overlays may hide decorations: ${opaque.join(", ")}`);
  }
  if (Array.isArray(theme.tokenColors)) checkTokens(theme.tokenColors, report);
  else if (theme.tokenColors !== undefined && !isText(theme.tokenColors)) report("error", "tokenColors", "expected rules or a tmTheme path");
  if (theme.semanticHighlighting !== undefined && typeof theme.semanticHighlighting !== "boolean") {
    report("error", "semanticHighlighting", "expected true or false");
  }
  if (theme.semanticTokenColors === undefined) return;
  if (!isObject(theme.semanticTokenColors)) { report("error", "semanticTokenColors", "expected an object"); return; }
  if (!theme.semanticHighlighting && Object.keys(theme.semanticTokenColors).length) {
    report("advice", "semanticTokenColors", "check enablement in the effective theme and editor settings");
  }
  for (const [key, style] of Object.entries(theme.semanticTokenColors)) {
    const loc = `semanticTokenColors.${key}`;
    if (!semanticSelector.test(key)) report("error", loc, "expected type.modifier:language (modifiers and language optional)");
    if (typeof style === "string") {
      if (!isColor(style)) report("error", loc, `invalid foreground "${style}"`);
    } else checkStyle(style, loc, true, report);
  }
}

export function checkReadability(colors, report) {
  for (const surface of ["editor", "sideBar", "badge", "button", "statusBar", "terminal", "input"]) {
    const ratio = contrast(colors[`${surface}.foreground`], colors[`${surface}.background`]);
    if (ratio === undefined || ratio >= 4.5) continue;
    const level = surface === "editor" && ratio < 3 ? "error" : "advice";
    report(level, `${surface}.foreground/background`, `${ratio.toFixed(2)}:1 contrast (4.5:1 reading reference)`);
  }
}

function showSyntaxContrast(theme, report) {
  const bg = theme.colors?.["editor.background"];
  const entries = new Map();
  const add = (value, where) => { if (isColor(value)) entries.set(value, [...(entries.get(value) ?? []), where]); };
  add(theme.colors?.["editor.foreground"], "editor.foreground");
  if (Array.isArray(theme.tokenColors)) {
    for (const rule of theme.tokenColors) add(rule?.settings?.foreground, rule?.name || [rule?.scope].flat()[0] || "(default)");
  }
  for (const [key, value] of Object.entries(theme.semanticTokenColors ?? {})) add(value?.foreground ?? value, key);
  const ratios = [...entries].map(([fg, names]) => [contrast(fg, bg), fg, names]);
  for (const [ratio, fg, names] of ratios.filter(([r]) => r !== undefined).sort(([a], [b]) => a - b)) {
    report("info", fg, `${ratio.toFixed(2)}:1 on ${bg} · ${names.slice(0, 3).join(", ")}`);
  }
}

export function validateCollection(root, { showContrast = false } = {}) {
  root = fs.realpathSync(root);
  const findings = [];
  const record = (level, where, message) => findings.push({ level, where, message });
  const dir = path.join(root, "themes");
  const dirs = fs.readdirSync(dir, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
  for (const id of Object.keys(contracts)) {
    if (!dirs.includes(id)) record("error", id, "published extension directory is missing");
  }
  const extensionIds = new Set();
  for (const folder of dirs) {
    const base = path.join(dir, folder);
    const relative = (file) => path.relative(root, file);
    const manifest = path.join(base, "package.json");
    function read(file, strict) {
      try {
        const { errors, value } = readJson(fs.readFileSync(file, "utf8"), { strict });
        for (const message of errors) record("error", relative(file), message);
        if (!errors.length) return value;
      } catch (error) { record("error", relative(file), error.message); }
    }
    function asset(from, address, property) {
      const target = isText(address) ? path.resolve(path.dirname(from), address) : null;
      if (!target || path.isAbsolute(address) || address.includes("\\") || !target.startsWith(base + path.sep)) {
        record("error", relative(from), `invalid extension-relative path for ${property}: ${JSON.stringify(address)}`);
        return;
      }
      if (!fs.statSync(target, { throwIfNoEntry: false })?.isFile()) {
        record("error", relative(from), `missing ${property}: ${address}`);
        return;
      }
      if (!fs.realpathSync(target).startsWith(fs.realpathSync(base) + path.sep)) {
        record("error", relative(from), `${property} resolves outside the extension`);
        return;
      }
      const relativeTarget = path.relative(base, target);
      if (Array.isArray(pkg.files) && !pkg.files.includes(relativeTarget.split(path.sep).join("/"))) {
        record("error", relative(from), `${property} is missing from package.json files: ${address}`);
      }
      return fs.realpathSync(target);
    }
    function inspectFile(file, ancestors = []) {
      if (ancestors.includes(file)) { record("error", relative(file), "cyclic theme include"); return {}; }
      if (path.extname(file).toLowerCase() !== ".json") return {};
      const theme = read(file, false);
      if (theme === undefined) return {};
      const report = (level, loc, message) => record(level, `${relative(file)} · ${loc}`, message);
      validateTheme(theme, report);
      if (!isObject(theme)) return {};
      let inheritedColors = {};
      if (theme.include !== undefined) {
        const include = asset(file, theme.include, "include");
        if (include) inheritedColors = inspectFile(include, [...ancestors, file]);
      }
      if (typeof theme.tokenColors === "string") asset(file, theme.tokenColors, "tokenColors");
      const colors = { ...inheritedColors, ...theme.colors };
      if (showContrast) showSyntaxContrast({ ...theme, colors }, report);
      return colors;
    }
    const pkg = read(manifest, true);
    if (pkg === undefined) continue;
    const issue = (msg) => record("error", relative(manifest), msg);
    if (!isObject(pkg)) { issue("expected a manifest object"); continue; }
    const id = pkg.publisher + "." + pkg.name;
    if (extensionIds.has(id)) issue(`duplicate extension ID ${id}`);
    extensionIds.add(id);
    for (const prop of ["publisher", "name", "displayName", "description", "version"]) {
      if (!isText(pkg[prop])) issue(`missing or invalid ${prop}`);
    }
    if (!/^[a-z0-9][a-z0-9-]*$/i.test(pkg.name ?? "")) issue("invalid extension name");
    if (!/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(pkg.version ?? "")) issue("expected a numeric major.minor.patch version");
    // VS Code's extensionValidator accepts these engine ranges for declarative extensions.
    const engine = pkg.engines?.vscode;
    if (!isText(engine) || !/^(?:\*|(?:\^|>=)?(?:\d+|x)\.(?:\d+|x)\.(?:\d+|x)(?:-.*)?)$/.test(engine.trim())) {
      issue("invalid engines.vscode range");
    }
    if (!Array.isArray(pkg.categories) || !pkg.categories.includes("Themes")) issue("missing Themes category");
    if (pkg.icon !== undefined) asset(manifest, pkg.icon, "icon");
    const contributions = pkg.contributes?.themes;
    if (!Array.isArray(contributions) || !contributions.length) { issue("expected contributes.themes entries"); continue; }
    const contract = contracts[folder];
    if (contract) {
      const [publishedId, label, baseTheme, engine] = contract;
      if (id !== publishedId) issue(`preserve the published extension ID ${publishedId}`);
      if (pkg.engines?.vscode !== engine) issue(`review the compatibility contract before changing ${engine}`);
      if (!contributions.some((c) => c?.label === label && c.uiTheme === baseTheme)) issue(`preserve "${label}" with base ${baseTheme}`);
    }
    for (const c of contributions) {
      if (!isObject(c) || !isText(c.label) || !["vs","vs-dark","hc-black","hc-light"].includes(c.uiTheme)) {
        issue("invalid theme contribution label or uiTheme");
        continue;
      }
      const file = asset(manifest, c.path, "theme");
      if (!file) continue;
      if (!/\.(json|tmTheme)$/.test(file)) { issue("expected a .json or .tmTheme contribution"); continue; }
      checkReadability(inspectFile(file), (level, loc, message) => record(level, `${relative(file)} · ${loc}`, message));
    }
  }
  return findings;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const findings = validateCollection(repo, { showContrast: process.argv.includes("--contrast") });
  for (const { level, where, message } of findings) console.log(`${level}  ${where} · ${message}`);
  const errors = findings.filter((item) => item.level === "error").length;
  const advice = findings.filter((item) => item.level === "advice").length;
  console.log(`VS Code ${registry.version}: ${registry.colors.length} registered colors · ${errors} errors · ${advice} advisories`);
  process.exitCode = errors ? 1 : 0;
}
