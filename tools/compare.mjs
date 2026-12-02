// Build a side-by-side review sheet of the PNGs from two capture runs.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const shots = fileURLToPath(new URL("../shots/", import.meta.url));
const { values } = parseArgs({ options: { before: { type: "string" }, after: { type: "string" } } });
const before = path.resolve(values.before ?? path.join(shots, "before"));
const after = path.resolve(values.after ?? path.join(shots, "after"));
const escape = text => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const dirs = dir => fs.readdirSync(dir, { withFileTypes: true }).filter(entry => entry.isDirectory()).map(entry => entry.name);
const pngs = (dir, theme) => fs.existsSync(path.join(dir, theme))
  ? fs.readdirSync(path.join(dir, theme)).filter(file => file.endsWith(".png")) : [];

let html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Theme comparison</title>
<style>body{font:16px system-ui;margin:1rem;background:#111;color:#eee}h2{margin:2rem 0 .5rem}h3{font-weight:500}.row{display:grid;grid-template-columns:1fr 1fr;gap:.75rem}figure{margin:0}img{width:100%;display:block}figcaption{color:#bbb}</style>
<h1>Before &amp; after</h1>`;
for (const theme of [...new Set([...dirs(before), ...dirs(after)])].sort()) {
  html += `<h2>${escape(theme)}</h2>`;
  for (const file of [...new Set([...pngs(before, theme), ...pngs(after, theme)])].sort()) {
    html += `<h3>${escape(file.slice(0, -4))}</h3><div class="row">`;
    for (const [label, dir] of [["Before", before], ["After", after]]) {
      const capture = path.join(dir, theme, file);
      const url = path.relative(shots, capture).split(path.sep).map(encodeURIComponent).join("/");
      html += fs.existsSync(capture)
        ? `<figure><a href="${url}"><img loading="lazy" alt="${escape(theme)} ${escape(file)}" src="${url}"></a><figcaption>${label}</figcaption></figure>`
        : `<p>${label} capture missing</p>`;
    }
    html += "</div>";
  }
}
fs.mkdirSync(shots, { recursive: true });
fs.writeFileSync(path.join(shots, "compare.html"), html + "</html>\n");
console.log(path.join(shots, "compare.html"));
