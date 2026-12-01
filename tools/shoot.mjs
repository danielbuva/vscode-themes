// Renders every theme in a real VS Code window and saves screenshots.
//
//   node tools/shoot.mjs [--root <dir with themes/>] [--out <dir>] [--themes a,b] [--scenes x,y]
//
// Each theme gets a fresh user-data dir, an empty extensions dir and the same
// settings, fonts, window size and workspace, so runs are comparable.
import { _electron as electron } from "playwright-core";
import { parse } from "jsonc-parser";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { values: args } = parseArgs({ options: {
  root: { type: "string" }, out: { type: "string" },
  themes: { type: "string" }, scenes: { type: "string" },
} });
const root = path.resolve(args.root ?? repo);
const out = path.resolve(args.out ?? path.join(repo, "shots", "current"));
const code = process.env.VSCODE_BIN ?? "/Applications/vscode.app/Contents/MacOS/Code";
const resources = path.resolve(path.dirname(fs.realpathSync(code)), process.platform === "darwin"
  ? "../Resources/app" : "resources/app");
const product = JSON.parse(fs.readFileSync(path.join(resources, "product.json")));
const editor = { version: JSON.parse(fs.readFileSync(path.join(resources, "package.json"))).version, commit: product.commit };
const font = process.platform === "darwin" ? "Menlo" : "DejaVu Sans Mono";
const W = 1440,
  H = 900;

const themesDir = path.join(root, "themes");
const themes = new Map();
for (const entry of fs.readdirSync(themesDir, { withFileTypes: true })) {
  const manifest = path.join(themesDir, entry.name, "package.json");
  if (entry.isDirectory() && fs.existsSync(manifest)) {
    themes.set(entry.name, JSON.parse(fs.readFileSync(manifest)));
  }
}

const settings = (label, tmp) => ({
  "workbench.colorTheme": label,
  "workbench.iconTheme": "vs-seti",
  "workbench.startupEditor": "none",
  "workbench.tips.enabled": false,
  "workbench.enableExperiments": false,
  "workbench.secondarySideBar.defaultVisibility": "hidden",
  "workbench.layoutControl.enabled": false,
  "workbench.editor.empty.hint": "hidden",
  "chat.disableAIFeatures": true,
  "chat.commandCenter.enabled": false,
  "window.titleBarStyle": "custom",
  "window.commandCenter": true,
  "window.zoomLevel": 0,
  "window.restoreWindows": "none",
  "window.newWindowDimensions": "default",
  "editor.fontFamily": font,
  "editor.fontSize": 14,
  "editor.lineHeight": 21,
  "editor.fontLigatures": false,
  "editor.smoothScrolling": false,
  "editor.cursorSmoothCaretAnimation": "off",
  "editor.cursorBlinking": "solid",
  "editor.minimap.enabled": true,
  "editor.semanticHighlighting.enabled": true,
  "editor.guides.bracketPairs": "active",
  "editor.inlayHints.enabled": "on",
  "editor.stickyScroll.enabled": false,
  "editor.hover.delay": 100,
  "terminal.integrated.fontFamily": font,
  "terminal.integrated.fontSize": 13,
  "terminal.integrated.defaultProfile.linux": "plain",
  "terminal.integrated.profiles.linux": { plain: { path: "/bin/sh", env: { PS1: "$ ", HOME: tmp } } },
  "terminal.integrated.defaultProfile.osx": "plain",
  "terminal.integrated.profiles.osx": { plain: { path: "/bin/sh", env: { PS1: "$ ", HOME: tmp } } },
  "terminal.integrated.shellIntegration.enabled": false,
  "terminal.integrated.enablePersistentSessions": false,
  "typescript.inlayHints.parameterNames.enabled": "all",
  "typescript.inlayHints.variableTypes.enabled": true,
  "telemetry.telemetryLevel": "off",
  "update.mode": "none",
  "extensions.autoCheckUpdates": false,
  "extensions.autoUpdate": false,
  "extensions.ignoreRecommendations": true,
  "security.workspace.trust.enabled": false,
  "git.blame.editorDecoration.enabled": false,
  "git.blame.statusBarItem.enabled": false,
  "git.openRepositoryInParentFolders": "never",
  "git.autoRepositoryDetection": true,
  "scm.diffDecorations": "all",
  "diffEditor.renderSideBySide": true,
  "markdown.preview.fontSize": 14,
  "github.copilot.enable": { "*": false },
});

// Every command the scenes need gets its own chord, so nothing depends on
// fuzzy matching in the command palette.
const COMMANDS = [
  "workbench.action.closePanel",
  "workbench.action.closeAuxiliaryBar",
  "workbench.action.closeSidebar",
  "workbench.action.closeAllEditors",
  "workbench.action.files.revert",
  "workbench.action.focusActiveEditorGroup",
  "workbench.actions.view.problems",
  "workbench.view.explorer",
  "workbench.view.scm",
  "workbench.action.terminal.new",
  "git.openChange",
  "editor.action.showHover",
  "editor.action.referenceSearch.trigger",
  "workbench.action.openSettings2",
  "markdown.showPreviewToSide",
  "workbench.action.gotoLine",
  "workbench.action.showCommands",
  "workbench.action.quickOpen",
  "workbench.view.search",
  "actions.find",
  "editor.action.triggerSuggest",
  "editor.action.inspectTMScopes",
];
const KEYS = "abcdefghijklmnopqrstuvwxyz";
const chord = (id) => `Control+Alt+Shift+Key${KEYS[COMMANDS.indexOf(id)].toUpperCase()}`;
const keybindings = COMMANDS.map((command, i) => ({ key: `ctrl+alt+shift+${KEYS[i]}`, command }));

// Parent worktrees, injected auth helpers and commit hooks do not belong in a fixture.
const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith("GIT_")));
Object.assign(env, { GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1", VSCODE_SKIP_PRELAUNCH: "1" });
const git = (args, cwd) => execFileSync("git", args, { cwd, env, stdio: "pipe" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function makeWorkspace(tmp) {
  const ws = path.join(tmp, "palette");
  fs.cpSync(path.join(repo, "fixtures"), ws, { recursive: true });
  fs.writeFileSync(path.join(ws, "src", "legacy.txt"), "deleted in the working tree\n");
  fs.copyFileSync(path.join(repo, "tools", "ansi.sh"), path.join(ws, "ansi.sh"));
  git(["init", "-q", "-b", "main"], ws);
  git(["add", "-A"], ws);
  git(["-c", "user.name=Palette", "-c", "user.email=palette@example.invalid", "commit", "-qm", "Initial palette"], ws);
  // Working-tree changes for git decorations and the diff editor.
  const ts = path.join(ws, "src", "palette.ts");
  fs.writeFileSync(
    ts,
    fs
      .readFileSync(ts, "utf8")
      .replace("const MAX_SWATCHES = 12;", "const MAX_SWATCHES = 16;\nconst MIN_SWATCHES = 1;")
      .replace('  { name: "lavender", hex: "#a95eff", weight: 0.5 },\n', ""),
  );
  fs.writeFileSync(path.join(ws, "src", "notes.txt"), "untracked file\n");
  fs.rmSync(path.join(ws, "src", "legacy.txt"));
  return ws;
}

async function run(page, id, wait = 600) {
  await page.keyboard.press(chord(id));
  await sleep(wait);
}

async function open(page, file, wait = 900) {
  await run(page, "workbench.action.quickOpen", 250);
  await sleep(250);
  const picker = page.locator(".quick-input-widget:visible");
  await picker.locator("input").fill(file);
  await picker.locator(".monaco-list-row").filter({ hasText: path.basename(file) }).first().waitFor();
  await page.keyboard.press("Enter");
  await page.locator(".tabs-container .tab.active:visible").filter({ hasText: path.basename(file) }).first().waitFor();
  await sleep(wait);
}

async function goto(page, where) {
  await run(page, "workbench.action.focusActiveEditorGroup", 200);
  await run(page, "workbench.action.gotoLine", 200);
  await page.locator(".quick-input-widget:visible input").fill(":" + where);
  await page.keyboard.press("Enter");
  await sleep(300);
}

async function reset(page) {
  for (let i = 0; i < 3; i++) await page.keyboard.press("Escape");
  await run(page, "workbench.action.focusActiveEditorGroup", 200);
  await run(page, "workbench.action.files.revert", 300);
  await run(page, "workbench.action.closeAllEditors", 400);
  await run(page, "workbench.action.closePanel", 200);
  await run(page, "workbench.action.closeAuxiliaryBar", 200);
  await run(page, "workbench.action.closeSidebar", 200);
}

const hashFile = file => createHash("sha256").update(fs.readFileSync(file)).digest("hex");
const commonInputs = Object.fromEntries(["tools/shoot.mjs", "tools/ansi.sh", "fixtures/tsconfig.json",
  ...fs.readdirSync(path.join(repo, "fixtures/src")).sort().map(name => "fixtures/src/" + name)
].map(name => [name, hashFile(path.join(repo, name))]));

const LANGS = [
  "src/component.tsx",
  "src/palette.ts",
  "src/script.js",
  "src/index.html",
  "src/styles.css",
  "src/palette.py",
  "src/blend.c",
  "src/canvas.cpp",
  "src/Palette.java",
  "src/palette.rs", "src/palette.go",
  "src/package.json",
  "src/config.yaml",
  "src/queries.sql",
  "src/README.md",
  "src/build.sh",
];

const SCENES = {
  async semantic(page, dir, ws) {
    await open(page, "src/palette.ts", 1800);
    const lines = fs.readFileSync(path.join(ws, "src/palette.ts"), "utf8").split("\n");
    const lineIndex = lines.findIndex(line => line.includes("add(swatch:"));
    const column = lines[lineIndex].indexOf("swatch:") + 2;
    await goto(page, `${lineIndex + 1}:${column}`);
    await run(page, "editor.action.inspectTMScopes", 150);
    const inspector = page.locator(".token-inspect-widget:visible");
    // The built-in TypeScript service must have supplied a semantic token.
    // Merely forcing semantic highlighting in settings would not prove this.
    await inspector.getByText("parameter", { exact: true }).first().waitFor({timeout: 20_000});
    const inspected = await inspector.innerText();
    if (!/semantic token type\s+parameter/i.test(inspected)) throw Error("Expected a semantic parameter: " + inspected);
    const tokenLine = page.locator(".view-line").filter({ hasText: "add(swatch:" }).first();
    const parameter = tokenLine.getByText("swatch", { exact: true }).first();
    const foreground = await parameter.evaluate(el => getComputedStyle(el).color);
    const css = await page.locator(".monaco-workbench").first().evaluate(workbench => {
      const properties = ["editor.background", "editor.foreground", "sideBar.background", "statusBar.background",
        "editorError.foreground", "diffEditor.insertedTextBackground", "terminal.ansiRed", "tab.activeBackground"];
      const style = getComputedStyle(workbench);
      return Object.fromEntries(properties.map(id => [id, style.getPropertyValue("--vscode-" + id.replaceAll(".", "-")).trim().toLowerCase()]));
    });
    assert(Object.values(css).every(Boolean), "Expected all workbench color variables to resolve");
    await page.screenshot({ path: path.join(dir, "semantic.png"), scale: "css" });
    await page.keyboard.press("Escape");
    await goto(page, "1:1");
    const enumLine = page.locator(".view-line").filter({ hasText: "enum Mood {" }).first();
    await enumLine.waitFor();
    const syntax = await enumLine.locator("span[class]").evaluateAll(spans => spans.map(span => {
      const style = getComputedStyle(span);
      return { text: span.textContent, color: style.color, weight: style.fontWeight, style: style.fontStyle };
    }));
    assert(syntax.some(span => span.text.includes("Mood")), "Expected painted TypeScript tokens");
    const { x, y } = await enumLine.boundingBox();
    await page.screenshot({ path: path.join(dir, "editor-crop.png"), scale: "css",
      clip: { x: Math.ceil(x), y: Math.ceil(y), width: 590, height: 6 * 21 } });
    fs.writeFileSync(path.join(dir, "resolved.json"), JSON.stringify({ css, parameter: foreground, syntax }, null, 2) + "\n");
  },
  // Whole workbench: explorer with git decorations, diagnostics, problems panel.
  async overview(page) {
    await open(page, "src/palette.ts", 3500);
    await run(page, "workbench.view.explorer", 400);
    await run(page, "workbench.actions.view.problems", 1200);
    await page.getByText(/not assignable to type/).first().waitFor({ timeout: 20_000 });
    await goto(page, "18");
  },
  async terminal(page) {
    await open(page, "src/build.sh");
    await run(page, "workbench.action.terminal.new", 1300);
    await page.locator(".xterm:visible").first().waitFor();
    await page.keyboard.type("clear; sh ansi.sh");
    await page.keyboard.press("Enter");
    await sleep(1500);
  },
  async palette(page) {
    await open(page, "src/component.tsx");
    await run(page, "workbench.action.showCommands", 300);
    await page.keyboard.type("color th");
    await page.locator(".quick-input-widget:visible .monaco-list-row").filter({ hasText: /Color Theme/ }).first().waitFor();
  },
  async search(page) {
    await open(page, "src/palette.ts", 1500);
    await run(page, "workbench.view.search", 400);
    await page.keyboard.type("swatch");
    await sleep(1500);
    await page.locator(".search-view .monaco-list-row:visible").first().waitFor();
    await run(page, "workbench.action.focusActiveEditorGroup", 200);
    await run(page, "actions.find", 300);
    await page.keyboard.type("swatch");
    await sleep(600);
  },
  async diff(page) {
    await open(page, "src/palette.ts", 1500);
    await run(page, "git.openChange", 2500);
    await page.locator(".monaco-diff-editor:visible .editor.modified:visible").first().waitFor();
    await run(page, "workbench.view.scm", 500);
    await page.locator(".sidebar:visible").getByText("legacy.txt", { exact: true }).waitFor();
  },
  async hover(page) {
    await open(page, "src/palette.ts", 4000);
    await goto(page, "29:12");
    await run(page, "editor.action.showHover", 1500);
  },
  async suggest(page) {
    await open(page, "src/palette.ts", 4000);
    await goto(page, "21:10");
    await page.keyboard.press("End");
    await page.keyboard.press("Enter");
    await page.keyboard.type("this.it");
    await sleep(300);
    await run(page, "editor.action.triggerSuggest", 300);
    await sleep(1500);
  },
  async peek(page) {
    await open(page, "src/palette.ts", 4000);
    await goto(page, "1:14");
    await run(page, "editor.action.referenceSearch.trigger", 2500);
  },
  async selection(page) {
    await open(page, "src/script.js", 1200);
    await goto(page, "13:10");
    await page.keyboard.press(process.platform === "darwin" ? "Meta+D" : "Control+D");
    await sleep(200);
    for (let i = 0; i < 6; i++) await page.keyboard.press("Shift+ArrowDown");
    await sleep(800);
  },
  async settings(page) {
    await run(page, "workbench.action.openSettings2", 2500);
    await page.keyboard.type("editor font");
    await page.getByText("Font Size", { exact: true }).first().waitFor();
  },
  async markdown(page) {
    await open(page, "src/README.md", 800);
    await run(page, "markdown.showPreviewToSide", 2500);
  },
};
for (const f of LANGS) SCENES["lang-" + path.basename(f).replace(/\W/g, "_")] = (page) => open(page, f, 3500);

const pickedThemes = args.themes ? args.themes.split(",") : [...themes.keys()];
const pickedScenes = args.scenes ? args.scenes.split(",") : Object.keys(SCENES);

for (const theme of pickedThemes) if (!themes.has(theme)) throw Error("Unknown theme " + theme);
for (const scene of pickedScenes) if (!Object.hasOwn(SCENES, scene)) throw Error("Unknown scene " + scene);

for (const theme of pickedThemes) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), `shoot-${theme}-`));
  let app;
  try {
    const manifest = themes.get(theme);
    const ws = makeWorkspace(tmp);
    const user = path.join(tmp, "user", "User");
    fs.mkdirSync(user, { recursive: true });
    fs.writeFileSync(path.join(user, "keybindings.json"), JSON.stringify(keybindings, null, 2));
    fs.writeFileSync(path.join(user, "settings.json"), JSON.stringify(settings(manifest.contributes.themes[0].label, tmp), null, 2));
    fs.mkdirSync(path.join(tmp, "ext"));
    app = await electron.launch({
      executablePath: code,
      args: [
        ws,
        `--user-data-dir=${path.join(tmp, "user")}`,
        `--extensions-dir=${path.join(tmp, "ext")}`,
        `--extensionDevelopmentPath=${path.join(root, "themes", theme)}`,
        "--disable-workspace-trust",
        "--locale=en",
        "--force-device-scale-factor=1",
        "--disable-gpu",
        "--skip-welcome",
        "--skip-release-notes",
        "--disable-telemetry",
        "--disable-updates",
        "--new-window",
      ],
      env,
      timeout: 60_000,
    });
    const page = await app.firstWindow();
    await page.waitForSelector(".monaco-workbench", { timeout: 60_000 });
    await app.evaluate(
      ({ BrowserWindow }, [w, h]) => {
        const win = BrowserWindow.getAllWindows()[0];
        win.setBounds({ x: 40, y: 40, width: w, height: h });
      },
      [W, H],
    );
    await sleep(4000);
    const ext = path.join(root, "themes", theme);
    const themeFile = parse(fs.readFileSync(path.join(ext, manifest.contributes.themes[0].path), "utf8"));
    await page.waitForFunction(bg => getComputedStyle(document.querySelector(".monaco-workbench"))
      .getPropertyValue("--vscode-editor-background").trim().toLowerCase() === bg, themeFile.colors["editor.background"].toLowerCase());
    const dir = path.join(out, theme);
    fs.mkdirSync(dir, { recursive: true });
    const renderer = {
      ...editor, os: process.platform, arch: process.arch, osRelease: os.release(), font,
      ...(process.platform === "darwin" && { fontSHA256: createHash("sha256").update(fs.readFileSync("/System/Library/Fonts/Menlo.ttc")).digest("hex") }),
      ...await page.evaluate(() => ({ width: innerWidth, height: innerHeight, pixelRatio: devicePixelRatio })),
    };
    const themePath = path.join(ext, manifest.contributes.themes[0].path);
    const inputs = { sha256: { ...commonInputs, [path.relative(root, themePath)]: hashFile(themePath) } };
    for (const [name, data] of Object.entries({ inputs, renderer })) {
      const file = path.join(dir, name + ".json");
      const json = JSON.stringify(data, null, 2) + "\n";
      if (fs.existsSync(file) && fs.readFileSync(file, "utf8") !== json) {
        throw Error("Capture inputs changed. Choose a fresh --out directory: " + dir);
      }
    }
    for (const [name, data] of Object.entries({ inputs, renderer })) {
      fs.writeFileSync(path.join(dir, name + ".json"), JSON.stringify(data, null, 2) + "\n");
    }
    for (const scene of pickedScenes) {
      await reset(page);
      await SCENES[scene](page, dir, ws);
      await page.mouse.move(W - 5, H / 2);
      await sleep(300);
      if (scene !== "semantic") await page.screenshot({ path: path.join(dir, `${scene}.png`), scale: "css" });
      process.stdout.write(`${theme}/${scene} `);
    }
  } finally {
    await app?.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  console.log();
}
