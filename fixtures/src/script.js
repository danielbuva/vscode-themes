"use strict";
const fs = require("node:fs/promises");
const path = require("node:path");

const DEFAULTS = { retries: 3, delay: 250, verbose: false };
const pattern = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

/**
 * Read every theme file and report the colors it uses.
 * @param {string} dir
 * @param {typeof DEFAULTS} [options]
 */
async function collect(dir, options = {}) {
  const { retries, verbose } = { ...DEFAULTS, ...options };
  const found = new Set();
  for (const file of await fs.readdir(dir)) {
    if (!file.endsWith(".json")) continue;
    const text = await fs.readFile(path.join(dir, file), "utf8");
    for (const match of text.matchAll(/#[0-9a-f]{6}/gi)) {
      if (pattern.test(match[0])) found.add(match[0].toLowerCase());
    }
    verbose && console.log(`read ${file} (${retries} retries left)`);
  }
  return [...found].sort((a, b) => a.localeCompare(b));
}

class Counter extends Map {
  bump(key, by = 1) {
    this.set(key, (this.get(key) ?? 0) + by);
    return this;
  }
}

collect(process.argv[2] ?? ".", { verbose: true })
  .then((colors) => console.log(colors.length, new Counter().bump("ok")))
  .catch((err) => process.exit(err instanceof Error ? 1 : 2));
