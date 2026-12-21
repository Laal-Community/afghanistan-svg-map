// Marks each build folder with its module format so Node and TypeScript
// interpret the `.js` / `.d.ts` files inside it correctly.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const dist = fileURLToPath(new URL("../dist/", import.meta.url));

writeFileSync(join(dist, "esm", "package.json"), JSON.stringify({ type: "module", sideEffects: false }, null, 2) + "\n");
writeFileSync(join(dist, "cjs", "package.json"), JSON.stringify({ type: "commonjs", sideEffects: false }, null, 2) + "\n");
