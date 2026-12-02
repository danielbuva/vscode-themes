// A read-only preflight for exactly one proposed public release. No credentials.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { getMarketplaceExtension } from "./marketplace.mjs";
import { packageTheme, root, selectedThemes } from "./package.mjs";
import { verifyUpgrade } from "./package-install.mjs";
import { checkReleaseChangelog } from "./release-changelog.mjs";

const names = process.argv.slice(2);
assert.equal(names.length, 1, "Pass one theme, e.g. npm run release:check -- nya");
const [theme] = await selectedThemes(names);
const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
assert(!git("status", "--porcelain"), "Commit or set aside working-tree changes before release preflight.");

const candidate = theme.manifest.version;
const changelog = await fs.readFile(path.join(theme.directory, "CHANGELOG.md"), "utf8");
checkReleaseChangelog(changelog, candidate);

const { latestVersion } = await getMarketplaceExtension(theme.id);
const versionComponents = version => {
  assert(/^\d+\.\d+\.\d+$/.test(version), `Expected stable major.minor.patch: ${version}`);
  return version.split(".").map(Number);
};
const proposed = versionComponents(candidate);
const published = versionComponents(latestVersion);
const difference = proposed.findIndex((part, index) => part !== published[index]);
assert(difference !== -1 && proposed[difference] > published[difference],
  `${theme.id}@${candidate} must be newer than the published ${latestVersion}`);

const digest = await packageTheme(theme);
await verifyUpgrade(theme, latestVersion);
console.log(`Preflight passed: ${theme.id} ${latestVersion} → ${candidate}, git ${git("rev-parse", "HEAD")}.\nSHA-256 ${digest}`);
