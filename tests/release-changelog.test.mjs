import assert from "node:assert/strict";
import test from "node:test";
import { checkReleaseChangelog } from "../tools/release-changelog.mjs";

test("release preflight requires the top entry to name and date the candidate", () => {
  assert.doesNotThrow(() => checkReleaseChangelog("# Changelog\r\n\r\n## 0.4.1 · 2024-02-29", "0.4.1"));

  for (const heading of ["", "## 0.4.1", "## 0.4.1 (unreleased)", "## 0.4.0 · 2026-12-01"]) {
    const changelog = `# Changelog\n\n${heading}\n\n## 0.3.0 · 2026-11-30`;
    assert.throws(() => checkReleaseChangelog(changelog, "0.4.1"), /0\.4\.1 · YYYY-MM-DD/);
  }

  assert.throws(() => checkReleaseChangelog("## 0.4.1 · 2026-02-29", "0.4.1"), /Invalid release date/);
});
