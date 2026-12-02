// Build one independent extension, or all themes when no directory is supplied.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { buffer } from "node:stream/consumers";
import { fileURLToPath } from "node:url";
import { createVSIX } from "@vscode/vsce";
import yauzl from "yauzl";

export const root = path.resolve(import.meta.dirname, "..");
const dist = path.join(root, "dist");
const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();

export async function selectedThemes(names = []) {
  const directories = (await fs.readdir(path.join(root, "themes"), { withFileTypes: true }))
    .filter(entry => entry.isDirectory()).map(entry => entry.name).sort();
  if (names.length > 1 || (names.length && !directories.includes(names[0]))) {
    throw Error(`Choose one theme directory (${directories.join(", ")}), or omit it for all.`);
  }
  return Promise.all((names.length ? names : directories).map(async name => {
    const directory = path.join(root, "themes", name);
    const manifest = JSON.parse(await fs.readFile(path.join(directory, "package.json"), "utf8"));
    const id = `${manifest.publisher}.${manifest.name}`;
    const vsix = path.join(dist, `${id}-${manifest.version}.vsix`);
    return { name, directory, manifest, id, vsix };
  }));
}

const normalized = new Map([
  ["README.md", "readme.md"], ["CHANGELOG.md", "changelog.md"], ["LICENSE", "LICENSE.txt"],
]);

async function verifyArchive(theme, archive, contentBase, imageBase) {
  const files = new Map();
  const zip = await yauzl.openPromise(archive);
  try {
    for await (const entry of zip.eachEntry()) {
      assert(!files.has(entry.fileName), `Duplicate ZIP entry: ${entry.fileName}`);
      files.set(entry.fileName, await buffer(await zip.openReadStreamPromise(entry)));
    }
  } finally {
    zip.close();
  }
  const expected = ["extension.vsixmanifest", "[Content_Types].xml"];
  for (const source of theme.manifest.files) {
    const entry = `extension/${normalized.get(source) ?? source}`;
    expected.push(entry);
    assert(files.has(entry), `Missing ${entry} in ${theme.id}`);
    const original = await fs.readFile(path.join(theme.directory, source));
    if (source === "README.md" || source === "CHANGELOG.md") {
      const packaged = files.get(entry).toString();
      for (const [, image, target] of original.toString().matchAll(/(!?)\[[^\]]*\]\(([^)]+)\)/g)) {
        if (/^(?:[a-z]+:|#)/i.test(target)) continue;
        const canonical = new URL(target, (image ? imageBase : contentBase) + "/").href;
        assert(packaged.includes(canonical), `${source} has an unresolved package link: ${target}`);
        await fs.access(path.resolve(theme.directory, decodeURIComponent(target.split(/[#?]/)[0])));
      }
    } else if (source === "package.json") {
      assert.deepEqual(JSON.parse(files.get(entry)), theme.manifest, "Packaged extension metadata changed");
    } else {
      assert(original.equals(files.get(entry)), `Incorrect contents for ${entry}`);
    }
  }
  assert.deepEqual([...files.keys()].sort(), expected.sort(), `Unexpected contents in ${theme.id}`);
  const xml = files.get("extension.vsixmanifest").toString();
  for (const [, asset] of xml.matchAll(/<Asset\b[^>]*?\bPath="([^"]+)"/g)) {
    assert(files.has(asset), `Broken VSIX asset: ${asset}`);
  }
}

export async function packageTheme(theme) {
  const revision = git("rev-parse", "HEAD");
  // vsce uses SOURCE_DATE_EPOCH to sort ZIP entries and normalize timestamps.
  process.env.SOURCE_DATE_EPOCH = git("show", "-s", "--format=%ct", revision);
  process.env.TZ = "UTC";
  const { url, directory } = theme.manifest.repository;
  const baseContentUrl = `${url}/blob/${revision}/${directory}`;
  const baseImagesUrl = `${url.replace("github.com", "raw.githubusercontent.com")}/${revision}/${directory}`;
  await fs.mkdir(dist, { recursive: true });
  const staging = await fs.mkdtemp(path.join(dist, ".pack-"));
  const candidate = path.join(staging, path.basename(theme.vsix));
  try {
    await createVSIX({
      cwd: theme.directory, packagePath: candidate, dependencies: false,
      baseContentUrl, baseImagesUrl,
    });
    await verifyArchive(theme, candidate, baseContentUrl, baseImagesUrl);
    const digest = createHash("sha256").update(await fs.readFile(candidate)).digest("hex");
    await fs.rename(candidate, theme.vsix);
    console.log(`${digest}  ${path.relative(root, theme.vsix)}`);
    return digest;
  } finally {
    await fs.rm(staging, { recursive: true, force: true });
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const theme of await selectedThemes(process.argv.slice(2))) await packageTheme(theme);
}
