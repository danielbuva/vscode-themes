// Install each VSIX at its declared minimum and read the colors applied by that editor.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "jsonc-parser";
import { _electron as electron } from "playwright-core";
import { packageTheme, selectedThemes } from "./package.mjs";
import { installPackages } from "./package-install.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const version = process.argv[2];
const cli = process.env.VSCODE_CLI;
const executablePath = process.env.VSCODE_BIN;
if (!version || !cli || !executablePath) {
  throw new Error("Set VSCODE_CLI and VSCODE_BIN to the matching editor, then run node tools/floor-smoke.mjs <version>.");
}
const reported = execFileSync(cli, ["--version"], { encoding: "utf8" }).trim().split(/\s+/);
assert.ok(reported.includes(version), `Expected editor ${version}, got ${reported.join(" ")}`);
const themes = (await selectedThemes()).filter(({ manifest }) => manifest.engines.vscode === `^${version}`);
assert.ok(themes.length, `No extension declares ^${version}`);

const temporary = await mkdtemp(path.join(os.tmpdir(), "theme-compatibility-"));
try {
  const extensions = path.join(temporary, "extensions");
  if (process.argv.includes("--package")) {
    for (const theme of themes) await packageTheme(theme);
  }
  installPackages(themes, { cli, profile: path.join(temporary, "install"), extensions });
  const fixture = path.join(temporary, "palette.ts");
  await writeFile(fixture, await readFile(path.join(root, "fixtures/src/palette.ts")));
  for (const { directory, manifest, id } of themes) {
    const profile = path.join(temporary, manifest.name);
    const contribution = manifest.contributes.themes[0];
    const source = parse(await readFile(path.resolve(directory, contribution.path), "utf8"));
    const colors = Object.fromEntries(["editor.background", "editor.foreground", "statusBar.background"]
      .map(key => [key, source.colors[key]]));
    await mkdir(path.join(profile, "User"), { recursive: true });
    await writeFile(path.join(profile, "User/settings.json"), JSON.stringify({
      "workbench.colorTheme": contribution.label,
      "workbench.startupEditor": "none",
      "window.restoreWindows": "none",
      "telemetry.telemetryLevel": "off",
      "extensions.autoUpdate": false,
      "update.mode": "none",
    }));
    const app = await electron.launch({
      executablePath,
      args: [`--user-data-dir=${profile}`, `--extensions-dir=${extensions}`, "--new-window",
        "--disable-workspace-trust", "--skip-welcome", "--skip-release-notes", "--disable-gpu", fixture],
      timeout: 60_000,
    });
    try {
      const page = await app.firstWindow();
      // Wait for both the theme and the fixture, preventing a fallback theme or empty window from passing.
      await page.waitForFunction((expected) => {
        const workbench = document.querySelector(".monaco-workbench");
        const lines = document.querySelectorAll(".monaco-editor .view-line");
        if (!workbench || ![...lines].some(line => line.textContent.includes("Swatch"))) return false;
        const style = getComputedStyle(workbench);
        return Object.entries(expected).every(([key, color]) =>
          style.getPropertyValue("--vscode-" + key.replaceAll(".", "-")).trim().toLowerCase() === color.toLowerCase()
        ) && new Set([...document.querySelectorAll(".view-line [class^=mtk]")].map(span => getComputedStyle(span).color)).size >= 3;
      }, colors, { timeout: 45_000 });
      console.log(`${id}@${manifest.version} rendered the TypeScript fixture in VS Code ${version} (${contribution.label}).`);
    } finally {
      await app.close();
    }
  }
} finally {
  await rm(temporary, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
