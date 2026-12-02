// A deliberate, branch-based GitHub Pages update. The source checkout stays in place.
import { execFileSync, spawnSync } from "node:child_process";
import { cp, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const git = (cwd, ...args) => execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
if (git(root, "status", "--porcelain")) throw Error("Commit the gallery inputs before deploying.");
const revision = git(root, "rev-parse", "HEAD");
const remote = git(root, "remote", "get-url", "--push", "origin");
const branches = git(root, "ls-remote", "--heads", "origin").split("\n");
if (!branches.some(line => line.startsWith(revision + "\t") && !line.endsWith("refs/heads/gh-pages"))) {
  throw Error("Push the source commit to a branch on origin before deploying its gallery.");
}
execFileSync(process.execPath, ["tools/build-preview.mjs"], { cwd: root, stdio: "inherit" });

const staging = await mkdtemp(path.join(os.tmpdir(), "theme-pages-"));
try {
  git(staging, "init", "-q", "-b", "gh-pages");
  git(staging, "remote", "add", "origin", remote);
  if (branches.some(line => line.endsWith("\trefs/heads/gh-pages"))) {
    git(staging, "fetch", "-q", "--depth=1", "origin", "refs/heads/gh-pages");
    // Only replace a branch previously created for this gallery.
    const prior = git(staging, "show", "FETCH_HEAD:site-revision.txt");
    if (!/^vscode-themes gallery [a-f0-9]{40}$/.test(prior)) throw Error("Unrecognized Pages branch contents.");
    git(staging, "reset", "--mixed", "--quiet", "FETCH_HEAD");
  }
  await cp(path.join(root, "dist/preview"), staging, { recursive: true });
  await writeFile(path.join(staging, ".nojekyll"), "");
  await writeFile(path.join(staging, "site-revision.txt"), `vscode-themes gallery ${revision}\n`);
  git(staging, "add", "--all", "--force");
  const diff = spawnSync("git", ["diff", "--cached", "--quiet"], { cwd: staging });
  if (diff.status === 0) {
    console.log("The Pages branch already contains this gallery.");
  } else {
    if (diff.status !== 1) throw Error("Could not compare the built gallery with the Pages branch.");
    git(staging, "commit", "-qm", `Build theme gallery from ${revision.slice(0, 12)}`);
    git(staging, "push", "origin", "HEAD:refs/heads/gh-pages");
    console.log(`Pushed gallery for ${revision.slice(0, 12)}. Check the Pages build for deployment status.`);
  }
} finally {
  await rm(staging, { recursive: true, force: true, maxRetries: 3 });
}
