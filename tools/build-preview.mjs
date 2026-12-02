// Produce a portable static directory; all links and assets work under a subpath.
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { readJson } from "./theme-file.mjs";
import { themes, scenes, capturePath } from "../site/catalog.mjs";

export const root = fileURLToPath(new URL("../", import.meta.url));
const sha256 = (file) => createHash("sha256").update(fs.readFileSync(path.join(root, file))).digest("hex");

function loadTheme(slug) {
  const directory = path.join("themes", slug);
  const manifest = JSON.parse(fs.readFileSync(path.join(root, directory, "package.json")));
  const contribution = manifest.contributes.themes[0];
  const source = path.posix.join("themes", slug, contribution.path);
  const { value: definition, errors } = readJson(fs.readFileSync(path.join(root, source), "utf8"));
  if (errors.length) throw Error(`${source}: ${errors.join(", ")}`);
  return { directory, manifest, contribution, source, definition };
}

export function captureContribution(slug) {
  const { contribution } = loadTheme(slug);
  return { label: contribution.label, uiTheme: contribution.uiTheme, path: contribution.path };
}

export function captureInputs(slug) {
  const { source } = loadTheme(slug);
  const fixtures = fs.readdirSync(path.join(root, "fixtures/src")).sort().map((file) => `fixtures/src/${file}`);
  return Object.fromEntries([source, ...fixtures, "fixtures/tsconfig.json", "tools/ansi.sh"].map((file) => [file, sha256(file)]));
}

export function iconSource(slug) {
  const { directory, manifest } = loadTheme(slug);
  const file = path.join(directory, manifest.icon);
  return { file, sha256: sha256(file) };
}

export function digestCapture(slug, scene) {
  return sha256(capturePath(slug, scene));
}

const paletteRoles = [
  ["Editor", "editor.background"],
  ["Cursor", "editorCursor.foreground"],
  ["Strings", "string"],
  ["Functions", "entity.name.function"],
  ["Numbers", "constant.numeric"],
  ["Variables", "variable"],
];

function themePalette(definition) {
  return paletteRoles.map(([label, key]) => {
    // Inspect these exact base selectors. Language-specific selectors can resolve differently in the editor.
    const rule = definition.tokenColors.findLast((entry) =>
      [entry.scope].flat().flatMap((s) => (s ?? "").split(",").map((v) => v.trim())).includes(key) &&
      typeof entry.settings?.foreground === "string");
    const color = definition.colors[key] ?? rule?.settings.foreground;
    if (!/^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(color)) throw Error(`Missing preview palette value for ${key}`);
    return { label, key, color };
  });
}

function build() {
  const provenance = JSON.parse(fs.readFileSync(path.join(root, "site/captures.json")));
  const output = path.join(root, "dist/preview");
  const catalog = {};
  const expected = Object.keys(themes).sort();
  const installed = fs.readdirSync(path.join(root, "themes"), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();
  if (JSON.stringify(expected) !== JSON.stringify(installed)) throw Error("Update site/catalog.mjs for the themes in themes/");

  for (const [slug, copy] of Object.entries(themes)) {
    const { manifest, contribution, definition } = loadTheme(slug);
    const record = provenance[slug];
    if (JSON.stringify(record?.contribution) !== JSON.stringify(captureContribution(slug))) {
      throw Error(`Theme picker metadata changed for ${slug}. Review the workbench and refresh the gallery.`);
    }
    const inputs = captureInputs(slug);
    for (const file of new Set([...Object.keys(inputs), ...Object.keys(record.inputs)])) {
      if (record.inputs[file] !== inputs[file]) {
        throw Error(`Stale gallery for ${slug}: ${file} changed. Capture and import its scenes again (site/README.md).`);
      }
    }
    for (const scene of scenes) {
      if (record?.assets[scene.id] !== digestCapture(slug, scene.id)) throw Error(`Gallery image checksum differs: ${slug}/${scene.id}`);
    }
    if (iconSource(slug).sha256 !== record.icon.source || sha256(`site/icons/${slug}.webp`) !== record.icon.asset) {
      throw Error(`Stale ${slug} gallery icon. Regenerate with npm run preview:assets (site/README.md).`);
    }
    const extension = `${manifest.publisher}.${manifest.name}`;
    catalog[slug] = {
      ...copy,
      label: contribution.label,
      base: { "vs-dark": "Dark", "hc-light": "High-contrast light", vs: "Light", "hc-black": "High-contrast dark" }[contribution.uiTheme],
      icon: `icons/${slug}.webp`,
      palette: themePalette(definition),
      marketplace: `https://marketplace.visualstudio.com/items?itemName=${extension}`,
      renderer: { version: record.renderer.version, platform: record.renderer.os },
    };
  }
  fs.rmSync(output, { recursive: true, force: true }); // Dedicated build output.
  fs.mkdirSync(output, { recursive: true });
  for (const file of ["app.js", "style.css", "fonts", "icons"]) {
    fs.cpSync(path.join(root, "site", file), path.join(output, file), { recursive: true });
  }
  for (const slug of Object.keys(themes)) {
    fs.mkdirSync(path.join(output, "captures", slug), { recursive: true });
    for (const { id } of scenes) {
      fs.copyFileSync(path.join(root, capturePath(slug, id)), path.join(output, "captures", slug, `${id}.webp`));
    }
  }
  const revision = spawnSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).stdout?.trim();
  const ref = /^[a-f0-9]{40}$/.test(revision ?? "") ? revision : "main";
  // Keep cached CSS and JavaScript in step with the deployed HTML.
  const html = fs.readFileSync(path.join(root, "site/index.html"), "utf8")
    .replace(/"(\.\/(?:style\.css|catalog\.js|app\.js))"/g, `"$1?v=${ref.slice(0, 12)}"`);
  fs.writeFileSync(path.join(output, "index.html"), html);
  fs.writeFileSync(path.join(output, "catalog.js"), `window.gallery = ${JSON.stringify({ themes: catalog, scenes, ref })};\n`);
  console.log(`Built ${Object.keys(themes).length} themes × ${scenes.length} real editor views in dist/preview/`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) build();
