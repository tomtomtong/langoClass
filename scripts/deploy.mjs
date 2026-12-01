#!/usr/bin/env node
// Deploys the Worker the safe way: `npm run cf:deploy` (or `npm run cf:check` for a dry run).
//
// 1. Stops if another `wrangler deploy` is running, or if tracked files have changes that are not
//    committed (a deploy would ship work nobody has reviewed; pass --allow-dirty to go anyway).
// 2. Builds the React Native web apps (`npm run build:web` in rn/) into public/host-next and
//    public/join-next. They are not in git, so a deploy without this step drops /host-next and
//    sends /join.html back to the old page (worker/join-page.js).
// 3. Runs `wrangler deploy` with any other arguments (e.g. --dry-run).
//
// Deploys are done only on the user's explicit yes, and a lesson render waits at least 4 minutes
// after a deploy (CLAUDE.md).
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const allowDirty = args.includes("--allow-dirty");
const skipBuild = args.includes("--skip-rn-build");
const wranglerArgs = args.filter((arg) => arg !== "--allow-dirty" && arg !== "--skip-rn-build");
const dryRun = wranglerArgs.includes("--dry-run");
const env = { CLOUDFLARE_ACCOUNT_ID: "ee3f12054fd4aff92582d187eb1fb320", ...process.env };

function fail(message) {
  console.error(`\ndeploy: ${message}`);
  process.exit(1);
}
const git = (...gitArgs) => execFileSync("git", gitArgs, { cwd: root, encoding: "utf8" }).trim();

// 1. Checks.
if (!dryRun) {
  const others = spawnSync("pgrep", ["-f", "wrangler deploy"], { encoding: "utf8" }).stdout.trim();
  if (others) fail(`another wrangler deploy is running (pid ${others.split("\n").join(", ")}). Wait for it to finish.`);
}
const changed = git("status", "--porcelain", "--untracked-files=no");
if (changed && !allowDirty) {
  fail(`these tracked files have changes that are not committed:\n${changed}\nCommit them first, or pass --allow-dirty.`);
}
console.log(`deploy: ${git("rev-parse", "--abbrev-ref", "HEAD")} at ${git("log", "-1", "--format=%h %s")}${dryRun ? " (dry run)" : ""}`);

// 2. The React Native web builds.
if (skipBuild) {
  console.log("deploy: skipping the React Native web build (--skip-rn-build).");
} else {
  if (!fs.existsSync(path.join(root, "rn", "node_modules"))) fail("rn/node_modules is missing: run `npm install` in rn/ first.");
  const build = spawnSync("npm", ["run", "build:web"], { cwd: path.join(root, "rn"), stdio: "inherit", env: process.env });
  if (build.status !== 0) fail("the React Native web build failed; nothing was deployed.");
}
for (const page of ["public/host-next/index.html", "public/join-next/index.html"]) {
  if (!fs.existsSync(path.join(root, page))) fail(`${page} is missing; nothing was deployed.`);
}

// 3. Deploy.
const deploy = spawnSync("npx", ["wrangler", "deploy", ...wranglerArgs], { cwd: root, stdio: "inherit", env });
if (deploy.status !== 0) fail("wrangler deploy failed.");
if (!dryRun) console.log("\ndeploy: done. Wait at least 4 minutes before starting a lesson render (the container restarts).");
