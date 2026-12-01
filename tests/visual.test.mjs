import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { PNG } from "pngjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const baseline = path.join(root, "docs/visual-baselines");

test("the visual gate detects a changed token and a single altered pixel", t => {
  const run = fs.mkdtempSync(path.join(os.tmpdir(), "theme-visual-test-"));
  t.after(() => fs.rmSync(run, { recursive: true, force: true }));
  const themes = fs.readdirSync(baseline).filter(file => file.endsWith(".png")).map(file => path.basename(file, ".png"));
  for (const theme of themes) {
    const dir = path.join(run, theme);
    fs.mkdirSync(dir);
    fs.copyFileSync(path.join(baseline, theme + ".json"), path.join(dir, "resolved.json"));
    fs.copyFileSync(path.join(baseline, theme + ".png"), path.join(dir, "editor-crop.png"));
    fs.copyFileSync(path.join(baseline, "renderer.json"), path.join(dir, "renderer.json"));
  }

  const verify = () => spawnSync(process.execPath, [path.join(root, "tools/visual.mjs"), "--from", run, "--require-pixels"], { encoding: "utf8" });
  assert.equal(verify().status, 0);
  const theme = themes[0];
  const result = path.join(run, theme, "resolved.json");
  const json = JSON.parse(fs.readFileSync(result));
  json.parameter = "rgb(1, 2, 3)";
  fs.writeFileSync(result, JSON.stringify(json));
  const colorFailure = verify();
  assert.notEqual(colorFailure.status, 0);
  assert.match(colorFailure.stderr, /resolved VS Code colors/);

  fs.copyFileSync(path.join(baseline, theme + ".json"), result);
  const file = path.join(run, theme, "editor-crop.png");
  const crop = PNG.sync.read(fs.readFileSync(file));
  crop.data[0] ^= 1;
  fs.writeFileSync(file, PNG.sync.write(crop));
  const imageFailure = verify();
  assert.notEqual(imageFailure.status, 0);
  assert(imageFailure.stderr.includes(`1/${crop.width * crop.height} changed pixels`));
  assert(fs.existsSync(path.join(run, theme, "pixel-diff.png")));
});
