// Builds shots/compare.html: before/after screenshots side by side.
//
//   node tools/compare.mjs [--before shots/before] [--after shots/after]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = (n, d) => (process.argv.includes(`--${n}`) ? process.argv[process.argv.indexOf(`--${n}`) + 1] : d);
const shots = path.join(repo, "shots");
const before = path.resolve(arg("before", path.join(shots, "before")));
const after = path.resolve(arg("after", path.join(shots, "after")));
const rel = (p) => path.relative(shots, p);

let html = `<!doctype html><meta charset="utf-8"><title>theme comparison</title>
<style>body{font:14px system-ui;margin:16px;background:#111;color:#ddd}h2{margin:32px 0 8px}h3{margin:16px 0 4px;font-weight:500;color:#aaa}
.row{display:grid;grid-template-columns:1fr 1fr;gap:8px}img{width:100%;display:block}figcaption{color:#888;font-size:12px}</style>`;
for (const theme of fs.readdirSync(after).filter((d) => !d.startsWith("_"))) {
  html += `<h2>${theme}</h2>`;
  for (const f of fs.readdirSync(path.join(after, theme)).sort()) {
    html += `<h3>${f.replace(".png", "")}</h3><div class="row">`;
    for (const [label, dir] of [["before", before], ["after", after]]) {
      const p = path.join(dir, theme, f);
      html += fs.existsSync(p) ? `<figure><img loading="lazy" src="${rel(p)}"><figcaption>${label}</figcaption></figure>` : "<div></div>";
    }
    html += "</div>";
  }
}
fs.writeFileSync(path.join(shots, "compare.html"), html);
console.log(path.join(shots, "compare.html"));
