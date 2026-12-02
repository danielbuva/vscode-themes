// Check actual VS Code output. The portable gate compares theme colors. Only
// the recorded renderer is eligible for the pixel gate or baseline acceptance.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { PNG } from "pngjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const baseline = path.join(root, "docs/visual-baselines");
const { values } = parseArgs({ options: {
  accept: { type: "boolean" }, from: { type: "string" }, "require-pixels": { type: "boolean" },
} });
const themes = fs.readdirSync(path.join(root, "themes")).filter(name =>
  fs.existsSync(path.join(root, "themes", name, "package.json"))).sort();
const read = file => JSON.parse(fs.readFileSync(file));
const reference = read(path.join(baseline, "renderer.json"));
let output;
if (values.from) {
  output = path.resolve(values.from);
} else {
  const parent = path.join(root, "shots/runtime");
  fs.mkdirSync(parent, { recursive: true });
  output = fs.mkdtempSync(path.join(parent, "run-"));
  console.log("Visual evidence:", output);
  execFileSync(process.execPath, [path.join(root, "tools/shoot.mjs"), "--scenes", "semantic", "--out", output], { stdio: "inherit" });
}

function comparePixels(actualPath, expectedPath, diffPath) {
  const actual = PNG.sync.read(fs.readFileSync(actualPath));
  const expected = PNG.sync.read(fs.readFileSync(expectedPath));
  assert.deepEqual([actual.width, actual.height], [expected.width, expected.height], "Editor crop dimensions changed");
  const diff = new PNG({ width: actual.width, height: actual.height });
  let changed = 0;
  for (let i = 0; i < actual.data.length; i += 4) {
    const same = expected.data.readUInt32BE(i) === actual.data.readUInt32BE(i);
    if (!same) changed++;
    diff.data[i] = same ? actual.data[i] / 3 : 255;
    diff.data[i + 1] = same ? actual.data[i + 1] / 3 : 60;
    diff.data[i + 2] = same ? actual.data[i + 2] / 3 : 180;
    diff.data[i + 3] = 255;
  }
  if (changed) {
    fs.writeFileSync(diffPath, PNG.sync.write(diff));
    throw Error(`${changed}/${actual.width * actual.height} changed pixels. Inspect ${diffPath}`);
  }
}

for (const theme of themes) {
  const dir = path.join(output, theme);
  const renderer = read(path.join(dir, "renderer.json"));
  assert.equal(renderer.commit, reference.commit, "Use the pinned VS Code build documented in docs/VISUAL.md");
  assert.equal(renderer.version, reference.version);
  const sameRenderer = Object.keys(reference).every(key => renderer[key] === reference[key]);
  if (values["require-pixels"] || values.accept) {
    assert(sameRenderer, "Pixel gating and baseline acceptance require the reference renderer (docs/visual-baselines/renderer.json)");
  }
  const actual = read(path.join(dir, "resolved.json"));
  const image = path.join(dir, "editor-crop.png");
  assert(fs.statSync(image).size > 0);
  if (values.accept) {
    const manifest = read(path.join(root, "themes", theme, "package.json"));
    const source = path.join("themes", theme, manifest.contributes.themes[0].path);
    const { sha256 } = read(path.join(dir, "inputs.json"));
    const required = [source, "tools/shoot.mjs", "tools/ansi.sh", "fixtures/tsconfig.json",
      ...fs.readdirSync(path.join(root, "fixtures/src")).map(name => "fixtures/src/" + name)];
    for (const file of required) {
      const digest = createHash("sha256").update(fs.readFileSync(path.join(root, file))).digest("hex");
      assert.equal(sha256[file], digest, "Capture is stale. Render the current " + file + " before acceptance.");
    }
    continue;
  }
  assert.deepEqual(actual, read(path.join(baseline, theme + ".json")), theme + ": resolved VS Code colors or syntax styles changed");
  if (sameRenderer) {
    comparePixels(image, path.join(baseline, theme + ".png"), path.join(dir, "pixel-diff.png"));
    console.log(theme + ": resolved colors and editor pixels match");
  } else {
    console.log(theme + ": resolved colors match (different renderer, pixel comparison skipped)");
  }
}
if (values.accept) {
  for (const theme of themes) {
    fs.copyFileSync(path.join(output, theme, "resolved.json"), path.join(baseline, theme + ".json"));
    fs.copyFileSync(path.join(output, theme, "editor-crop.png"), path.join(baseline, theme + ".png"));
  }
  console.log("Updated visual baselines. Inspect their diffs before committing.");
}
