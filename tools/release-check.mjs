// A read-only preflight for exactly one proposed public release. No credentials.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { getMarketplaceExtension } from "./marketplace.mjs";
import { packageTheme, root, selectedThemes } from "./package.mjs";
import { verifyUpgrade } from "./package-install.mjs";

const names = process.argv.slice(2);
assert.equal(names.length, 1, "Pass one theme, e.g. npm run release:check -- nya");
const [theme] = await selectedThemes(names);
const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
assert(!git("status", "--porcelain"), "Commit or set aside working-tree changes before release preflight.");

const { latestVersion } = await getMarketplaceExtension(theme.id);
const candidate = theme.manifest.version;
const versionComponents = version => {
  assert(/^\d+\.\d+\.\d+$/.test(version), `Expected stable major.minor.patch: ${version}`);
  return version.split(".").map(Number);
};
const proposed = versionComponents(candidate);
const published = versionComponents(latestVersion);
const difference = proposed.findIndex((part, index) => part !== published[index]);
assert(difference !== -1 && proposed[difference] > published[difference],
  `${theme.id}@${candidate} must be newer than the published ${latestVersion}`);

const changelog = await fs.readFile(path.join(theme.directory, "CHANGELOG.md"), "utf8");
const heading = changelog.split(/\r?\n/).find(line => line.startsWith("## "));
assert(heading?.split(/\s+/)[1] === candidate, `First changelog entry must name ${candidate}`);
const digest = await packageTheme(theme);
await verifyUpgrade(theme, latestVersion);
console.log(`Preflight passed: ${theme.id} ${latestVersion} → ${candidate}, git ${git("rev-parse", "HEAD")}.\nSHA-256 ${digest}`);
