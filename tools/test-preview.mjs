// Exercise the built gallery under a project URL with a real Chromium browser.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { chromium } from "playwright-core";
import { scenes, themes } from "../site/catalog.mjs";
import { root } from "./build-preview.mjs";

const output = resolve(root, "dist/preview");
const prefix = "/vscode-themes/";
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".ttf": "font/ttf" };
const server = createServer(async (req, res) => {
  const { pathname } = new URL(req.url, "http://localhost");
  const file = resolve(output, pathname.slice(prefix.length) || "index.html");
  if (!pathname.startsWith(prefix) || !file.startsWith(output + sep)) return res.writeHead(404).end();
  try {
    const content = await readFile(file);
    res.writeHead(200, { "Content-Type": types[extname(file)] ?? "application/octet-stream" }).end(content);
  } catch {
    res.writeHead(404).end();
  }
});
let browser;
try {
  await readFile(resolve(output, "index.html"));
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const base = origin + prefix;
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_BIN, headless: true });
  const page = await browser.newPage({ viewport: { width: 1366, height: 920 } });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("response", (response) => { if (!response.ok()) errors.push(`${response.status()} ${response.url()}`); });
  page.on("request", (request) => { if (new URL(request.url()).origin !== origin) errors.push(`External runtime request: ${request.url()}`); });
  await page.goto(base);
  const selectScene = page.getByRole("combobox", { name: "View", exact: true });
  const selectCompare = page.getByRole("combobox", { name: "Compare", exact: true });
  for (const slug of Object.keys(themes)) {
    const choice = page.locator(`button[data-theme="${slug}"]`);
    await choice.focus();
    await page.keyboard.press("Enter");
    assert.equal(await choice.getAttribute("aria-pressed"), "true");
    for (const scene of scenes) {
      await selectScene.selectOption(scene.id);
      const image = page.locator(".capture");
      assert.match(await image.getAttribute("src"), new RegExp(`/captures/${slug}/${scene.id}\\.webp$`));
      await image.evaluate((el) => el.decode());
      assert.ok(await image.evaluate((el) => el.naturalWidth >= 1440), "Expected a full-size editor screenshot");
    }
    const manifest = JSON.parse(await readFile(resolve(root, "themes", slug, "package.json")));
    assert.equal(await page.locator(".install").getAttribute("href"), `https://marketplace.visualstudio.com/items?itemName=${manifest.publisher}.${manifest.name}`);
    assert.equal(await page.locator(".swatch").count(), 6);
  }
  await page.goto(`${base}?theme=danica&compare=nya&scene=diff`);
  assert.deepEqual(await page.locator(".theme-heading h3").allTextContents(), ["danica", "nya"]);
  await page.locator('button[data-theme="nya"]').click();
  assert.equal(await selectCompare.inputValue(), "danica");
  await page.goBack();
  assert.deepEqual(await page.locator(".theme-heading h3").allTextContents(), ["danica", "nya"]);
  await page.reload();
  assert.equal(await selectScene.inputValue(), "diff");
  for (const width of [320, 390, 768, 1366]) {
    await page.setViewportSize({ width, height: 800 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `Overflow at ${width}px`);
  }
  await page.goto(`${base}?theme=constructor&compare=nya&scene=missing`);
  assert.equal(await page.locator(".capture").count(), 1);
  assert.equal(await selectScene.inputValue(), scenes[0].id);
  assert.deepEqual(errors, []);
  console.log(`Verified ${scenes.length * Object.keys(themes).length} captures, install links, comparison, history, keyboard selection and responsive layout.`);
} finally {
  await browser?.close();
  server.close();
}
