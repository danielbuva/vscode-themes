// Generate the named workbench color sample and check colors in the design notes.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readJson } from "./theme-file.mjs";

const roles = {
  "Editor": "editor.background",
  "Text": "editor.foreground",
  "Cursor": "editorCursor.foreground",
  "Active tab": "tab.activeBackground",
  "Status bar": "statusBar.background",
};

function themeColors(theme) {
  const colors = [
    ...Object.values(theme.colors ?? {}),
    ...(theme.tokenColors ?? []).flatMap(({ settings = {} }) => [settings.foreground, settings.background]),
    ...Object.values(theme.semanticTokenColors ?? {}).map(style => typeof style === "string" ? style : style.foreground),
  ];
  return colors.filter(color => typeof color === "string" && color.startsWith("#"));
}

function normalizeHex(value) {
  let hex = value.slice(1).toLowerCase();
  if (hex.length <= 4) hex = [...hex].map(c => c + c).join("");
  return hex;
}

export function updateReadmePalette(root, checkOnly = false) {
  const table = [
    `| Theme | ${Object.keys(roles).join(" | ")} |`,
    `| ${Array(Object.keys(roles).length + 1).fill("---").join(" | ")} |`,
  ];
  const directories = fs.readdirSync(path.join(root, "themes"), { withFileTypes: true })
    .filter(entry => entry.isDirectory()).map(entry => entry.name).sort();
  for (const slug of directories) {
    const directory = path.join(root, "themes", slug);
    const manifest = JSON.parse(fs.readFileSync(path.join(directory, "package.json"), "utf8"));
    const notes = fs.readFileSync(path.join(directory, "DESIGN.md"), "utf8");
    const documentedColors = notes.split(/^## palette\s*$/im)[1]?.split(/^## /m)[0]
      .split("\n").filter(line => line.startsWith("|")).join("\n");
    if (!documentedColors) throw new Error(`${slug}/DESIGN.md must contain a palette table`);
    const colorsInPackage = new Set();
    for (const contribution of manifest.contributes.themes) {
      const source = fs.readFileSync(path.join(directory, contribution.path), "utf8");
      const { value: theme, errors } = readJson(source);
      if (errors.length) throw new Error(`${contribution.path}: ${errors.join(", ")}`);
      const values = Object.values(roles).map(key => {
        const value = theme.colors?.[key];
        return value ? `\`${value}\`` : "VS Code default";
      });
      table.push(`| [${contribution.label}](themes/${slug}/DESIGN.md) | ${values.join(" | ")} |`);
      for (const color of themeColors(theme)) {
        const hex = normalizeHex(color);
        colorsInPackage.add(hex);
        colorsInPackage.add(hex.slice(0, 6)); // Design notes may describe the hue used in a translucent color.
      }
    }
    for (const match of documentedColors.matchAll(/`(#[a-f\d]+)`/gi)) {
      if (!colorsInPackage.has(normalizeHex(match[1]))) {
        throw new Error(`${slug}/DESIGN.md lists ${match[1]} without a matching theme color`);
      }
    }
  }
  const readme = path.join(root, "README.md");
  const current = fs.readFileSync(readme, "utf8");
  const start = "<!-- palette:start -->";
  const end = "<!-- palette:end -->";
  if (current.split(start).length !== 2 || current.split(end).length !== 2 || current.indexOf(end) < current.indexOf(start)) {
    throw new Error("Expected one marked palette table in README.md");
  }
  const next = current.slice(0, current.indexOf(start) + start.length) + "\n\n" +
    table.join("\n") + "\n\n" + current.slice(current.indexOf(end));
  if (checkOnly && next !== current) throw new Error("README palette is stale. Run npm run docs:generate.");
  if (!checkOnly && next !== current) fs.writeFileSync(readme, next);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.length && !(args.length === 1 && args[0] === "--check")) throw new Error("Usage: node tools/readme-palette.mjs [--check]");
  updateReadmePalette(fileURLToPath(new URL("../", import.meta.url)), args[0] === "--check");
  console.log("README and design palettes agree with the theme definitions.");
}
