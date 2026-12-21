// Writes docs/preview.svg (and docs/preview-fa.svg) from the built package.
//   npm run build && npm run preview
import { writeFileSync, mkdirSync } from "node:fs";
import { createMap, PROVINCES } from "../dist/esm/index.js";

mkdirSync(new URL("../docs/", import.meta.url), { recursive: true });

// Colour by region so neighbouring regions are easy to tell apart.
const palette = {
  central: "#fde68a",
  "central-highlands": "#fbcfe8",
  eastern: "#bbf7d0",
  northern: "#bfdbfe",
  "north-eastern": "#c7d2fe",
  western: "#fed7aa",
  southern: "#fecaca",
  "south-eastern": "#ddd6fe",
};
const fills = Object.fromEntries(PROVINCES.map((p) => [p.code, palette[p.region]]));
const base = { fills, borders: "#475569", showLabels: true, capitals: true, background: "#ffffff", keyboard: false };

const wrap = (svg) => svg.replace("<svg ", '<svg style="background:#ffffff" ');
writeFileSync(new URL("../docs/preview.svg", import.meta.url), wrap(createMap(base)));
writeFileSync(new URL("../docs/preview-fa.svg", import.meta.url), wrap(createMap({ ...base, lang: "fa" })));
console.log("wrote docs/preview.svg, docs/preview-fa.svg");
