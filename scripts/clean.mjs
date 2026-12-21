// Removes the previous build (cross-platform, no dependencies).
import { rmSync } from "node:fs";
rmSync(new URL("../dist/", import.meta.url), { recursive: true, force: true });
