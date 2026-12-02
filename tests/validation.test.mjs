import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { checkReadability, contrast, validateCollection, validateTheme } from "../tools/check.mjs";
import { format } from "../tools/format.mjs";
import { readJson } from "../tools/theme-file.mjs";

function findings(check, value) {
  const results = [];
  check(value, (level, where, message) => results.push({ level, where, message }));
  return results;
}

test("theme JSONC permits comments and trailing commas; manifests require JSON", () => {
  const source = '{\n// cool gray\n"colors": {"editor.background": "#ccc",},\n}';
  assert.deepEqual(readJson(source).errors, []);
  assert.ok(readJson(source, { strict: true }).errors.length > 0);
  assert.match(readJson('{"rules":[{"name": 1,"name":2}]}').errors[0], /duplicate property "name"/);
  assert.ok(readJson('{"colors": [').errors.length);
});

test("known workbench and Error Lens IDs are exact and workbench colors support alpha and default", () => {
  const colors = {
    "terminal.ansiBrightBlue": "#aaff", "errorLens.errorForeground": "#abc8",
    "editor.background": "default", "editor.foreground": "#112233ff",
  };
  assert.deepEqual(findings(validateTheme, { colors }), []);
  const invalid = findings(validateTheme, { colors: {
    "terminal.ansiTypo": "#000", "errorLens.typo": "#fff", "editor.background": "#fff12",
  } });
  assert.equal(invalid.filter((f) => f.level === "error").length, 3);
  assert.equal(findings(validateTheme, { colors: { "editor.foldBackground": "#888" } })[0].level, "advice");
});

test("broken rule shapes produce diagnostics, including numeric or null styles", () => {
  for (const value of [null, { colors: [] }, { tokenColors: [null] }, { tokenColors: false },
    { tokenColors: [{ scope: [false], settings: { foreground: 8 } }] },
    { tokenColors: [{ scope: "variable", settings: { fontStyle: "bolditalic" } }] },
    { semanticTokenColors: { parameter: null } }, { semanticHighlighting: "true" }]) {
    assert.ok(findings(validateTheme, value).some((item) => item.level === "error"));
  }
});

test("semantic selectors allow custom types, modifiers, wildcards and language qualifiers", () => {
  const valid = {
    semanticHighlighting: true,
    semanticTokenColors: { "*.readonly:typescript": "#ffaaee", "c++Type.custom-mod:cpp": { bold: true, foreground: "#000" } },
  };
  assert.deepEqual(findings(validateTheme, valid), []);
  const rules = { "bad..name": "#fff", property: { underline: "yes" }, invalid: { foreground: "green" } };
  assert.equal(findings(validateTheme, { semanticHighlighting: true, semanticTokenColors: rules }).length, 3);
  assert.equal(findings(validateTheme, { semanticTokenColors: { parameter: "#fff" } })[0].level, "advice");
});

test("different scopes and additive styles are allowed; exact shadowing is advisory", () => {
  const rules = [
    { scope: "string, comment", settings: { foreground: "#f00" } },
    { scope: "string.quoted", settings: { foreground: "#0f0" } },
    { scope: ["comment"], settings: { fontStyle: "italic" } },
  ];
  assert.deepEqual(findings(validateTheme, { tokenColors: rules }), []);
  rules.push({ scope: "comment", settings: { foreground: "#def" } });
  const [item] = findings(validateTheme, { tokenColors: rules });
  assert.equal(item.level, "advice");
  assert.match(item.message, /overrides tokenColors\[0\] for "comment"/);
});

test("alpha is composited before luminance, with explicit text and background requirements", () => {
  assert.equal(contrast("#fff", "#000"), 21);
  assert.equal(contrast("#0000", "#fff"), 1);
  assert.ok(Math.abs(contrast("#0008", "#fff") - 4.478) < 0.01);
  assert.equal(contrast("#333", "#fff3"), undefined);
  assert.equal(contrast("default", "#fff"), undefined);
  const results = findings(checkReadability, {
    "editor.foreground": "#ffffff00", "editor.background": "#fff",
    "input.foreground": "#888", "input.background": "#fff",
  });
  assert.deepEqual(results.map((item) => item.level), ["error", "advice"]);
});

test("formatting is idempotent and preserves includes, array scope types, handwritten comments and rule order", () => {
  const source = '{"include":"base.json","colors":{},"tokenColors":[{"scope":["string"],"settings":{"foreground":"#FFF"}},{"scope":"text","settings":{"fontStyle":""}}],}';
  const formatted = format(source);
  const value = readJson(formatted).value;
  assert.equal(value.include, "base.json");
  assert.deepEqual(value.tokenColors.map((rule) => rule.scope), [["string"], "text"]);
  assert.equal(format(formatted), formatted);
  const commented = source.replace('"include"', '// look here\n"include"');
  assert.match(format(commented), /\/\/ look here/);
  assert.equal(format(format(commented)), format(commented));
  assert.throws(() => format('{"name":"one","name":"two"}'), /duplicate/);
  assert.equal(readJson(format('{"tokenColors":"palette.tmTheme"}')).value.tokenColors, "palette.tmTheme");
});

test("collection validation traces asset paths, checks extension boundaries and preserves published identity", (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "theme-check-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const dir = path.join(root, "themes/nya");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "package.json"), JSON.stringify({
    name: "renamed", publisher: "dani", displayName: "nya", description: "Pink", version: "0.4.0",
    engines: { vscode: "^1.148.0" }, categories: ["Themes"], icon: "missing.png",
    contributes: { themes: [{ label: "nya", uiTheme: "vs-dark", path: "./theme.json" }] },
    files: ["theme.json"],
  }));
  fs.writeFileSync(path.join(dir, "theme.json"), '{"include":"base.json","tokenColors":"../outside.tmTheme"}');
  fs.writeFileSync(path.join(dir, "base.json"), '{"include":"theme.json"}');
  const errors = validateCollection(root).map((item) => item.message).join("\n");
  for (const pattern of [/published extension ID dani.nya/, /compatibility contract/, /cyclic theme include/,
    /missing icon/, /invalid extension-relative path for tokenColors/, /include is missing from package.json files/]) {
    assert.match(errors, pattern);
  }
});
