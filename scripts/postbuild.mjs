// Marks each build folder with its module format so Node and TypeScript
// interpret the `.js` / `.d.ts` files inside it correctly.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const dist = fileURLToPath(new URL("../dist/", import.meta.url));

writeFileSync(
  join(dist, "esm", "package.json"),
  JSON.stringify({ type: "module", sideEffects: false }, null, 2) + "\n",
);
writeFileSync(
  join(dist, "cjs", "package.json"),
  JSON.stringify({ type: "commonjs", sideEffects: false }, null, 2) + "\n",
);

// The React entry must start with the "use client" directive so React Server
// Components (e.g. the Next.js App Router) treat it as a client component.
// tsc keeps it from src/react.tsx; this re-adds it if a toolchain ever drops it.
for (const format of ["esm", "cjs"]) {
  const file = join(dist, format, "react.js");
  const code = readFileSync(file, "utf8");
  const prologue = code.split("\n").slice(0, 3).join("\n");
  if (!/^\s*["']use client["'];?\s*$/m.test(prologue)) {
    writeFileSync(file, `"use client";\n${code}`);
  }
}
