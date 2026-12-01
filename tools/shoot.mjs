// Renders every theme in a real VS Code window and saves screenshots.
//
//   node tools/shoot.mjs [--root <dir with themes/>] [--out <dir>] [--themes a,b] [--scenes x,y]
//
// Each theme gets a fresh user-data dir, an empty extensions dir and the same
// settings, fonts, window size and workspace, so runs are comparable.
import { _electron as electron } from "playwright-core";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, all) => (a.startsWith("--") ? [...acc, [a.slice(2), all[i + 1]]] : acc), []),
);
const root = path.resolve(args.root ?? repo);
const out = path.resolve(args.out ?? path.join(repo, "shots", "current"));
const code = process.env.VSCODE_BIN ?? "/Applications/vscode.app/Contents/MacOS/Code";
const W = 1440,
  H = 900;

const THEMES = {
  nya: "nya",
  danica: "danica",
  laurent: "laurent",
  "cute-theme": "cute theme",
};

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
  "editor.fontFamily": "Menlo, monospace",
  "editor.fontSize": 14,
  "editor.lineHeight": 21,
  "editor.cursorBlinking": "solid",
  "editor.minimap.enabled": true,
  "editor.semanticHighlighting.enabled": true,
  "editor.guides.bracketPairs": "active",
  "editor.inlayHints.enabled": "on",
  "editor.stickyScroll.enabled": false,
  "editor.hover.delay": 100,
  "terminal.integrated.fontFamily": "Menlo, monospace",
  "terminal.integrated.fontSize": 13,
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
  "git.openRepositoryInParentFolders": "always",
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
];
const KEYS = "abcdefghijklmnopqrstuvwxyz";
const chord = (id) => `Control+Alt+Shift+Key${KEYS[COMMANDS.indexOf(id)].toUpperCase()}`;
const keybindings = COMMANDS.map((command, i) => ({ key: `ctrl+alt+shift+${KEYS[i]}`, command }));

const sh = (cmd, cwd) => execFileSync("/bin/sh", ["-c", cmd], { cwd, stdio: "pipe" }).toString();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function makeWorkspace(tmp) {
  const ws = path.join(tmp, "palette");
  fs.cpSync(path.join(repo, "fixtures"), ws, { recursive: true });
  fs.writeFileSync(path.join(ws, "src", "legacy.txt"), "deleted in the working tree\n");
  fs.copyFileSync(path.join(repo, "tools", "ansi.sh"), path.join(ws, "ansi.sh"));
  sh(
    "git init -q -b main && git -c user.name=x -c user.email=x@x add -A && git -c user.name=x -c user.email=x@x commit -qm init",
    ws,
  );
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
  await page.keyboard.type(file);
  await sleep(500);
  await page.keyboard.press("Enter");
  await sleep(wait);
}

async function goto(page, where) {
  await run(page, "workbench.action.focusActiveEditorGroup", 200);
  await run(page, "workbench.action.gotoLine", 200);
  await page.keyboard.type(where);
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
  // Whole workbench: explorer with git decorations, diagnostics, problems panel.
  async overview(page) {
    await open(page, "src/palette.ts", 3500);
    await run(page, "workbench.view.explorer", 400);
    await run(page, "workbench.actions.view.problems", 1200);
    await goto(page, "18");
  },
  async terminal(page) {
    await open(page, "src/build.sh");
    await run(page, "workbench.action.terminal.new", 2500);
    await page.keyboard.type("clear; sh ansi.sh; ls -la src | head -6");
    await page.keyboard.press("Enter");
    await sleep(1500);
  },
  async palette(page) {
    await open(page, "src/component.tsx");
    await run(page, "workbench.action.showCommands", 300);
    await page.keyboard.type("color th");
    await sleep(900);
  },
  async search(page) {
    await open(page, "src/palette.ts", 1500);
    await run(page, "workbench.view.search", 400);
    await page.keyboard.type("swatch");
    await sleep(1500);
    await run(page, "workbench.action.focusActiveEditorGroup", 200);
    await run(page, "actions.find", 300);
    await page.keyboard.type("swatch");
    await sleep(600);
  },
  async diff(page) {
    await open(page, "src/palette.ts", 1500);
    await run(page, "git.openChange", 2500);
    await run(page, "workbench.view.scm", 1500);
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
    await page.keyboard.press("Meta+D");
    await sleep(200);
    for (let i = 0; i < 6; i++) await page.keyboard.press("Shift+ArrowDown");
    await sleep(800);
  },
  async settings(page) {
    await run(page, "workbench.action.openSettings2", 2500);
    await page.keyboard.type("editor font");
    await sleep(1200);
  },
  async markdown(page) {
    await open(page, "src/README.md", 800);
    await run(page, "markdown.showPreviewToSide", 2500);
  },
};
for (const f of LANGS) SCENES["lang-" + path.basename(f).replace(/\W/g, "_")] = (page) => open(page, f, 3500);

const pickedThemes = args.themes ? args.themes.split(",") : Object.keys(THEMES);
const pickedScenes = args.scenes ? args.scenes.split(",") : Object.keys(SCENES);

for (const theme of pickedThemes) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), `shoot-${theme}-`));
  const ws = makeWorkspace(tmp);
  const user = path.join(tmp, "user", "User");
  fs.mkdirSync(user, { recursive: true });
  fs.writeFileSync(path.join(user, "keybindings.json"), JSON.stringify(keybindings, null, 2));
  fs.writeFileSync(path.join(user, "settings.json"), JSON.stringify(settings(THEMES[theme], tmp), null, 2));
  fs.mkdirSync(path.join(tmp, "ext"));
  const app = await electron.launch({
    executablePath: code,
    args: [
      ws,
      `--user-data-dir=${path.join(tmp, "user")}`,
      `--extensions-dir=${path.join(tmp, "ext")}`,
      `--extensionDevelopmentPath=${path.join(root, "themes", theme)}`,
      "--disable-workspace-trust",
      "--skip-welcome",
      "--skip-release-notes",
      "--disable-telemetry",
      "--disable-updates",
      "--new-window",
    ],
    env: { ...process.env, VSCODE_SKIP_PRELAUNCH: "1" },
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
  fs.mkdirSync(path.join(out, theme), { recursive: true });
  for (const scene of pickedScenes) {
    await reset(page);
    await SCENES[scene](page);
    await page.mouse.move(W - 5, H / 2);
    await sleep(300);
    await page.screenshot({ path: path.join(out, theme, `${scene}.png`), scale: "css" });
    process.stdout.write(`${theme}/${scene} `);
  }
  await app.close();
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log();
}
