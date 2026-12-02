import assert from "node:assert/strict";

export function checkReleaseChangelog(changelog, version) {
  const heading = changelog.split(/\r?\n/).find(line => line.startsWith("## "));
  const match = /^## (\S+) · (\d{4}-\d{2}-\d{2})$/.exec(heading?.trimEnd() ?? "");
  assert(match?.[1] === version,
    `Date the first changelog entry before releasing. Expected "## ${version} · YYYY-MM-DD".`);

  const date = new Date(match[2]);
  assert(Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === match[2],
    `Invalid release date in the first changelog entry: ${match[2]}.`);
}
