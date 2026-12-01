import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { updateReadmePalette } from "../tools/readme-palette.mjs";

test("changing a named color requires fresh README and design notes", t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "readme-palette-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const theme = path.join(root, "themes", "test");
  fs.mkdirSync(theme, { recursive: true });
  fs.writeFileSync(path.join(theme, "package.json"), JSON.stringify({ contributes: {
    themes: [{ label: "test", path: "./with comments.json" }],
  } }));
  const source = path.join(theme, "with comments.json");
  fs.writeFileSync(source, '{ // swatch\n "colors": { "editor.background": "#abc8" }, }');
  const notes = path.join(theme, "DESIGN.md");
  fs.writeFileSync(notes, "## palette\n\n| a shade | `#aabbcc` |\n");
  const readme = path.join(root, "README.md");
  const original = "Intro\n<!-- palette:start -->\n<!-- palette:end -->\nAfter\n";
  fs.writeFileSync(readme, original);

  assert.throws(() => updateReadmePalette(root, true), /stale/);
  assert.equal(fs.readFileSync(readme, "utf8"), original);
  updateReadmePalette(root);
  updateReadmePalette(root, true);
  assert.match(fs.readFileSync(readme, "utf8"), /\| `#abc8` \| VS Code default/);
  assert.ok(fs.readFileSync(readme, "utf8").endsWith("\nAfter\n"));

  fs.writeFileSync(source, '{"colors": {"editor.background": "#def"}}');
  assert.throws(() => updateReadmePalette(root, true), /DESIGN.md lists #aabbcc/);
});
