// Point VSCODE_CLI at the downloaded editor's bin/code to select an exact runtime.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { selectedThemes } from "./package.mjs";

function defaultCli() {
  const macCli = [
    "/Applications/Visual Studio Code.app/Contents/Resources/app/bin/code",
    "/Applications/vscode.app/Contents/Resources/app/bin/code",
  ].find(existsSync);
  return process.env.VSCODE_CLI ?? macCli ?? "code";
}

export function installPackages(themes, { cli = defaultCli(), profile, extensions }) {
  // On Windows, run the same CLI entry as bin/code.cmd without invoking a command shell.
  let executable = cli;
  let prefix = [];
  const env = { ...process.env, VSCODE_IPC_HOOK_CLI: "" };
  if (process.platform === "win32") {
    const launcher = cli === "code"
      ? execFileSync("where.exe", ["code.cmd"], { encoding: "utf8" }).trim().split(/\r?\n/)[0] : cli;
    const app = launcher.toLowerCase().endsWith(".cmd") ? path.resolve(path.dirname(launcher), "..") : path.dirname(launcher);
    executable = launcher.toLowerCase().endsWith(".exe") ? launcher : path.join(app, "Code.exe");
    prefix = [path.join(app, "resources", "app", "out", "cli.js")];
    env.ELECTRON_RUN_AS_NODE = "1";
  }
  const run = args => execFileSync(executable, [...prefix,
    "--user-data-dir", profile, "--extensions-dir", extensions, ...args,
  ], { encoding: "utf8", timeout: 120_000, env }).trim();
  for (const { vsix } of themes) run(["--install-extension", vsix]);
  const installed = run(["--list-extensions", "--show-versions"]).split(/\r?\n/);
  for (const { id, manifest } of themes) {
    const expected = `${id}@${manifest.version}`;
    assert.deepEqual(installed.filter(entry => entry.startsWith(id + "@")), [expected],
      `VS Code did not register a single ${expected}: ${installed.join(", ")}`);
    console.log(`Installed ${expected}`);
  }
}

// Install the public build first, verify its picker entry, then upgrade the same profile.
export async function verifyUpgrade(theme, latestVersion) {
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), "themes-upgrade-"));
  const paths = { profile: path.join(temp, "profile"), extensions: path.join(temp, "extensions") };
  try {
    const { publisher, name } = theme.manifest;
    const url = `https://marketplace.visualstudio.com/_apis/public/gallery/publishers/${publisher}/vsextensions/${name}/${latestVersion}/vspackage`;
    const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
    assert(response.ok, `Could not download ${theme.id}@${latestVersion}: HTTP ${response.status}`);
    const previous = path.join(temp, `${name}-${latestVersion}.vsix`);
    await fs.writeFile(previous, Buffer.from(await response.arrayBuffer()));
    installPackages([{ id: theme.id, manifest: { version: latestVersion }, vsix: previous }], paths);

    const oldPackage = path.join(paths.extensions, `${theme.id}-${latestVersion}`, "package.json");
    const installed = JSON.parse(await fs.readFile(oldPackage, "utf8"));
    for (const { label, uiTheme } of installed.contributes.themes) {
      assert(theme.manifest.contributes.themes.some(entry => entry.label === label && entry.uiTheme === uiTheme),
        `Existing theme picker entry lost: ${label} (${uiTheme})`);
    }
    installPackages([theme], paths);
  } finally {
    await fs.rm(temp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const themes = await selectedThemes(process.argv.slice(2));
  for (const { vsix } of themes) {
    await fs.access(vsix).catch(() => { throw Error(`Missing ${vsix}. Run npm run package first.`); });
  }
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "themes-install-"));
  try {
    installPackages(themes, { profile: path.join(tmp, "profile"), extensions: path.join(tmp, "extensions") });
  } finally {
    await fs.rm(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}
