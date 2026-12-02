// Import screenshots from a verified run of the local VS Code capture harness.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { parseArgs } from "node:util";
import { captureInputs, captureContribution, iconSource, root } from "./build-preview.mjs";
import { themes, scenes, capturePath } from "../site/catalog.mjs";

const { values } = parseArgs({ options: { from: { type: "string" }, theme: { type: "string" } } });
const from = path.resolve(values.from ?? path.join(root, "shots/current"));
const selected = values.theme ? [values.theme] : Object.keys(themes);
const provenanceFile = path.join(root, "site/captures.json");
const provenance = JSON.parse(fs.readFileSync(provenanceFile));
const staging = fs.mkdtempSync(path.join(os.tmpdir(), "theme-gallery-"));
const copies = [];
try {
  for (const slug of selected) {
    if (!Object.hasOwn(themes, slug)) throw Error(`Unknown theme: ${slug}`);
    const inputs = captureInputs(slug);
    const directory = path.join(from, slug);
    const renderer = JSON.parse(fs.readFileSync(path.join(directory, "renderer.json")));
    if (!/^\d+\.\d+\.\d+$/.test(renderer.version) || !["darwin", "linux"].includes(renderer.os)) {
      throw Error(`Invalid VS Code renderer metadata for ${slug}`);
    }
    const actual = JSON.parse(fs.readFileSync(path.join(directory, "inputs.json"))).sha256;
    for (const [file, hash] of Object.entries(inputs)) {
      if (hash !== actual[file]) throw Error(`Capture inputs differ for ${slug}: ${file}`);
    }
    const assets = {};
    for (const { id } of scenes) {
      const staged = path.join(staging, `${slug}-${id}.webp`);
      execFileSync("cwebp", ["-quiet", "-lossless", "-m", "6", path.join(directory, `${id}.png`), "-o", staged]);
      assets[id] = createHash("sha256").update(fs.readFileSync(staged)).digest("hex");
      copies.push([staged, path.join(root, capturePath(slug, id))]);
    }
    const icon = iconSource(slug);
    const stagedIcon = path.join(staging, `${slug}-icon.webp`);
    execFileSync("cwebp", ["-quiet", "-lossless", "-resize", "128", "0", path.join(root, icon.file), "-o", stagedIcon]);
    copies.push([stagedIcon, path.join(root, "site/icons", `${slug}.webp`)]);
    provenance[slug] = {
      renderer,
      captureHarness: actual["tools/shoot.mjs"],
      contribution: captureContribution(slug),
      inputs,
      assets,
      icon: { source: icon.sha256, asset: createHash("sha256").update(fs.readFileSync(stagedIcon)).digest("hex") },
    };
  }
  for (const [staged, destination] of copies) {
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.copyFileSync(staged, destination);
  }
  fs.writeFileSync(provenanceFile, JSON.stringify(provenance, null, 2) + "\n");
  console.log(`Imported ${selected.length * scenes.length} lossless WebP screenshots and ${selected.length} gallery icons.`);
} finally {
  fs.rmSync(staging, { force: true, recursive: true });
}
