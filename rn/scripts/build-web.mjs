// Builds the host and guest join web apps and copies them into public/,
// where the Worker serves them at /host-next/ and /join-next/.
// The page talks to the room socket on its own origin, so no server URL is baked in.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rn = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const publicDir = path.resolve(rn, "../public");
const env = { ...process.env };
delete env.EXPO_PUBLIC_LANGO_ORIGIN;

// `node scripts/build-web.mjs host` builds only the host (or `join-web` only the join page).
const only = process.argv[2];
for (const [app, prefix] of [["host", "host-next"], ["join-web", "join-next"]]) {
  if (only && only !== app) continue;
  const dir = path.join(rn, "apps", app);
  const out = path.join(dir, "dist");
  fs.rmSync(out, { recursive: true, force: true });
  // --clear: Metro's cache keeps EXPO_PUBLIC_* values from an earlier (local test) build otherwise.
  execFileSync("npx", ["expo", "export", "-p", "web", "--output-dir", "dist", "--clear"], { cwd: dir, env, stdio: "inherit" });
  const target = path.join(publicDir, prefix);
  fs.rmSync(target, { recursive: true, force: true });
  fs.cpSync(out, target, { recursive: true });
  console.log(`copied ${app} -> public/${prefix}/`);
}
