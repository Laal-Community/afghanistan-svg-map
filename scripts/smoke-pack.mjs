#!/usr/bin/env node
// Packs the library, installs the tarball into a throw-away project and checks
// that it really works the way consumers use it:
//   - require() and import of every entry point (CJS + ESM)
//   - TypeScript types resolve for both module systems (node16 resolution)
//   - the tarball holds the builds and docs, not sources or tests
//
// Run after `npm run build`:  npm run smoke
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const npm = process.platform === "win32" ? "npm.cmd" : "npm";
const work = mkdtempSync(join(tmpdir(), "afghanistan-svg-map-smoke-"));
let failures = 0;

function step(name, fn) {
  try {
    fn();
    console.log("  ✓ " + name);
  } catch (e) {
    failures++;
    console.error("  ✗ " + name + "\n" + String((e && (e.stderr || e.stdout || e.message)) || e));
  }
}
const run = (cmd, args) => execFileSync(cmd, args, { cwd: work, encoding: "utf8", stdio: ["pipe", "pipe", "pipe"] });

console.log(`Smoke-testing ${pkg.name}@${pkg.version} in ${work}`);

const packInfo = JSON.parse(
  execFileSync(npm, ["pack", "--json", "--ignore-scripts", "--pack-destination", work], {
    cwd: root,
    encoding: "utf8",
  }),
)[0];
const files = packInfo.files.map((f) => f.path);
console.log(
  `  tarball: ${packInfo.filename}, ${(packInfo.size / 1024).toFixed(1)} KB packed, ${(packInfo.unpackedSize / 1024).toFixed(1)} KB unpacked`,
);

step("tarball contains both builds and no sources/tests", () => {
  for (const f of [
    "dist/esm/index.js",
    "dist/cjs/index.js",
    "dist/esm/data/index.js",
    "dist/cjs/react.js",
    "dist/esm/package.json",
    "dist/cjs/package.json",
    "README.md",
    "LICENSE",
  ]) {
    if (!files.includes(f)) throw new Error("missing " + f);
  }
  const bad = files.filter((f) => /^(src|__tests__|scripts|data|docs)\//.test(f));
  if (bad.length) throw new Error("unexpected files: " + bad.join(", "));
});

writeFileSync(join(work, "package.json"), JSON.stringify({ name: "smoke", private: true, version: "0.0.0" }));
run(npm, [
  "install",
  join(work, packInfo.filename),
  "react@19",
  "react-dom@19",
  "@types/react@19",
  "typescript@5",
  "--no-audit",
  "--no-fund",
  "--loglevel=error",
]);

step("CommonJS require()", () => {
  writeFileSync(
    join(work, "test.cjs"),
    `
const assert = require("node:assert");
const lib = require("@laal/afghanistan-svg-map");
assert.strictEqual(typeof lib.createMap, "function");
assert.strictEqual(lib.default, lib.createMap);
assert.strictEqual((lib.createMap().match(/<path /g) || []).length, 34);
const data = require("@laal/afghanistan-svg-map/data");
assert.strictEqual(data.PROVINCES.length, 34);
const { AfghanistanMap } = require("@laal/afghanistan-svg-map/react");
const { renderToStaticMarkup } = require("react-dom/server");
const { createElement } = require("react");
assert.ok(renderToStaticMarkup(createElement(AfghanistanMap, { lang: "ps" })).includes("کندهار"));
`,
  );
  run("node", ["test.cjs"]);
});

step("ESM import", () => {
  writeFileSync(
    join(work, "test.mjs"),
    `
import assert from "node:assert";
import createMap, { findProvince } from "@laal/afghanistan-svg-map";
import { GEOMETRY } from "@laal/afghanistan-svg-map/data";
import { AfghanistanMap } from "@laal/afghanistan-svg-map/react";
assert.strictEqual(typeof createMap, "function");
assert.strictEqual(findProvince("Hilmand").code, "AF-HEL");
assert.strictEqual(Object.keys(GEOMETRY).length, 34);
assert.strictEqual(typeof AfghanistanMap, "function");
`,
  );
  run("node", ["test.mjs"]);
});

for (const [module, ext] of [
  ["node16", "mts"],
  ["node16", "cts"],
]) {
  step(`TypeScript types (${module}, .${ext})`, () => {
    writeFileSync(
      join(work, `types.${ext}`),
      `
import { createMap, type MapOptions, type ProvinceCode } from "@laal/afghanistan-svg-map";
import { PROVINCES } from "@laal/afghanistan-svg-map/data";
import { AfghanistanMap, type AfghanistanMapProps } from "@laal/afghanistan-svg-map/react";
const code: ProvinceCode = PROVINCES[0]!.code;
const opts: MapOptions = { lang: "fa", values: { [code]: 1 } };
const props: AfghanistanMapProps = { ...opts, onProvinceClick: (p) => p.name.ps };
export const out = [createMap(opts), AfghanistanMap, props] as const;
`,
    );
    run("npx", [
      "tsc",
      "--noEmit",
      "--strict",
      "--skipLibCheck",
      "--module",
      module,
      "--moduleResolution",
      module,
      `types.${ext}`,
    ]);
  });
}

rmSync(work, { recursive: true, force: true });
if (failures) {
  console.error(`\n${failures} smoke check(s) failed`);
  process.exit(1);
}
console.log("\nAll smoke checks passed");
