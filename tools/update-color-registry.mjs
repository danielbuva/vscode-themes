// Run with the actual VS Code executable (on macOS, Contents/MacOS/Code).
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const executable = process.argv[2] || process.env.VSCODE_BIN;
if (!executable) throw new Error("Provide the path to the VS Code executable as the first argument or VSCODE_BIN");
const tools = path.dirname(fileURLToPath(import.meta.url));
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "theme-color-registry-"));
try {
  const fixture = path.join(temp, "probe");
  fs.mkdirSync(fixture);
  fs.writeFileSync(path.join(fixture, "package.json"), JSON.stringify({
    name: "theme-registry-probe", version: "0.0.1", publisher: "local", engines: { vscode: "^1.76.0" },
  }));
  const output = path.join(temp, "registry.json");
  const result = spawnSync(executable, [
    "--disable-updates", "--disable-telemetry", "--skip-release-notes", "--skip-welcome",
    "--user-data-dir", path.join(temp, "profile"), "--extensions-dir", path.join(temp, "extensions"),
    "--extensionDevelopmentPath=" + fixture, "--extensionTestsPath=" + path.join(tools, "export-color-registry.cjs"),
  ], { env: { ...process.env, THEME_REGISTRY_EXPORT: output }, stdio: "inherit", timeout: 90000 });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error("Registry export failed: " + (result.signal || result.status));
  fs.copyFileSync(output, path.join(tools, "data/workbench-colors.json"));
} finally {
  fs.rmSync(temp, { force: true, recursive: true });
}
