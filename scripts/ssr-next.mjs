#!/usr/bin/env node
// Server-side rendering check with Next.js (App Router).
//
// Packs the library, installs the tarball into a temporary copy of
// examples/nextjs, runs `next build` and `next start`, then fetches the pages
// and checks the server-rendered HTML holds the <svg> and every province id.
//
// Run after `npm run build`:  npm run ssr:next   (Node >= 20.9)
import { execFileSync, spawn } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const npm = process.platform === "win32" ? "npm.cmd" : "npm";
const work = mkdtempSync(join(tmpdir(), "afghanistan-svg-map-next-"));
const app = join(work, "app");
const port = Number(process.env.PORT || 3456);
const env = { ...process.env, NEXT_TELEMETRY_DISABLED: "1" };
const run = (cmd, args, cwd = app) => execFileSync(cmd, args, { cwd, env, stdio: "inherit" });

let server;
let failures = 0;
const check = (name, ok, detail = "") => {
  if (ok) console.log("  ✓ " + name);
  else {
    failures++;
    console.error("  ✗ " + name + (detail ? `\n    ${detail}` : ""));
  }
};
const cleanup = () => {
  if (server && server.exitCode === null) {
    try {
      if (process.platform === "win32") server.kill("SIGTERM");
      else process.kill(-server.pid, "SIGTERM");
    } catch {
      // already gone
    }
  }
  if (!process.env.KEEP_SSR_APP) rmSync(work, { recursive: true, force: true });
};
process.on("exit", cleanup);

const pack = JSON.parse(
  execFileSync(npm, ["pack", "--json", "--ignore-scripts", "--pack-destination", work], {
    cwd: root,
    encoding: "utf8",
  }),
)[0];
cpSync(join(root, "examples", "nextjs"), app, {
  recursive: true,
  filter: (src) => !/[\\/](node_modules|\.next)([\\/]|$)/.test(src),
});
const pkg = JSON.parse(readFileSync(join(app, "package.json"), "utf8"));
pkg.dependencies["@laal/afghanistan-svg-map"] = `file:${join(work, pack.filename)}`;
writeFileSync(join(app, "package.json"), JSON.stringify(pkg, null, 2));

console.log(`Next.js SSR check for ${pack.filename} in ${app}`);
run(npm, ["install", "--no-audit", "--no-fund", "--loglevel=error"]);
const nextBin = join(app, "node_modules", "next", "dist", "bin", "next");
run(process.execPath, [nextBin, "build"]);

const nextVersion = JSON.parse(readFileSync(join(app, "node_modules", "next", "package.json"), "utf8")).version;
console.log(`\nnext@${nextVersion} build OK; starting server on :${port}`);

const prerendered = join(app, ".next", "server", "app", "index.html");
if (existsSync(prerendered)) {
  const html = readFileSync(prerendered, "utf8");
  check("prerendered index.html contains the map", html.includes('id="AF-KAB"') && html.includes("<svg"));
}

// Own process group, so cleanup stops next-server and any workers it forked.
server = spawn(process.execPath, [nextBin, "start", "-p", String(port)], {
  cwd: app,
  env,
  stdio: "inherit",
  detached: process.platform !== "win32",
});

const fetchPage = async (path) => {
  const deadline = Date.now() + 60_000;
  for (;;) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}${path}`);
      return { status: res.status, html: await res.text() };
    } catch (e) {
      if (Date.now() > deadline || server.exitCode !== null) throw e;
      await new Promise((r) => setTimeout(r, 500));
    }
  }
};

const ids = (html, prefix = "") => (html.match(new RegExp(`<path[^>]* id="${prefix}AF-[A-Z]{3}"`, "g")) || []).length;

try {
  const home = await fetchPage("/");
  check("GET / → 200", home.status === 200, `status ${home.status}`);
  check("server component map: <svg> with 34 province ids", ids(home.html) === 34, `found ${ids(home.html)}`);
  check("server component map: Dari labels", home.html.includes("کابل") && home.html.includes('lang="fa-AF"'));
  check("server component map: keyboard attributes", /<path[^>]* tabindex="0"[^>]* role="button"/.test(home.html));
  check(
    "client component map: 34 prefixed province ids",
    ids(home.html, "client-") === 34,
    `found ${ids(home.html, "client-")}`,
  );
  check(
    "client component map: selected province is pressed",
    /<path[^>]* id="client-AF-KAN"[^>]* aria-pressed="true"/.test(home.html),
  );

  const str = await fetchPage("/string");
  check("GET /string → 200", str.status === 200, `status ${str.status}`);
  check("createMap string: 34 province ids", ids(str.html) === 34, `found ${ids(str.html)}`);
} catch (e) {
  failures++;
  console.error("  ✗ could not fetch pages: " + String(e));
}

if (failures) {
  console.error(`\n${failures} Next.js SSR check(s) failed`);
  process.exit(1);
}
console.log("\nAll Next.js SSR checks passed");
process.exit(0);
