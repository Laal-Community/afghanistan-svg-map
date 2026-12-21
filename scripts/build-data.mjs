#!/usr/bin/env node
// Generates src/data/geometry.ts from the Natural Earth admin-1 source file.
//
//   npm run build:data
//
// Pipeline:
//   1. Read data/source/ne_10m_admin_1_afghanistan.geojson (Natural Earth
//      10m admin-1, public domain; the 34 Afghan features only).
//   2. Assign ISO 3166-2:AF codes by Natural Earth `adm1_code`. Natural Earth
//      still labels Panjshir as "Parwan" and Daykundi as "Uruzgan", and swaps
//      the Paktia / Paktika codes, so codes are NOT taken from its
//      `iso_3166_2` field.
//   3. Simplify with mapshaper (Visvalingam, topology-preserving, so shared
//      borders stay shared and no slivers or gaps appear).
//   4. Project with a Lambert Conformal Conic projection fitted to
//      Afghanistan and scale into a 1000-unit-wide viewBox (y axis points
//      down, north is up).
//   5. Compute a label point inside each province (mapshaper "inner" points).
//
// The projection constants are written into the generated file so that
// `projectLonLat()` at runtime uses exactly the same transform.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import mapshaper from "mapshaper";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE = join(root, "data/source/ne_10m_admin_1_afghanistan.geojson");
const OUT = join(root, "src/data/geometry.ts");
const SIMPLIFY = process.env.SIMPLIFY || "20%";

// Natural Earth adm1_code -> [ISO 3166-2:AF, name Natural Earth uses].
// The name is a guard against this table drifting out of sync with the source.
const CODES = {
  "AFG-1741": ["AF-BDG", "Badghis"],
  "AFG-1742": ["AF-HER", "Hirat"],
  "AFG-1743": ["AF-BAM", "Bamyan"],
  "AFG-1744": ["AF-BAL", "Balkh"],
  "AFG-1745": ["AF-FYB", "Faryab"],
  "AFG-1746": ["AF-JOW", "Jawzjan"],
  "AFG-1747": ["AF-GHO", "Ghor"],
  "AFG-1748": ["AF-SAR", "Sari Pul"],
  "AFG-1749": ["AF-FRA", "Farah"],
  "AFG-1750": ["AF-HEL", "Hilmand"],
  "AFG-1751": ["AF-NIM", "Nimroz"],
  "AFG-1752": ["AF-URU", "Uruzgan"],
  "AFG-1753": ["AF-DAY", "Uruzgan"], // Daykundi, still labelled Uruzgan in Natural Earth
  "AFG-1754": ["AF-KAN", "Kandahar"],
  "AFG-1755": ["AF-ZAB", "Zabul"],
  "AFG-1757": ["AF-GHA", "Ghazni"],
  "AFG-1758": ["AF-KHO", "Khost"],
  "AFG-1759": ["AF-PKA", "Paktika"], // Natural Earth has AF-PIA here (swapped)
  "AFG-1760": ["AF-BDS", "Badakhshan"],
  "AFG-1761": ["AF-NUR", "Nuristan"],
  "AFG-1762": ["AF-KNR", "Kunar"],
  "AFG-1763": ["AF-KDZ", "Kunduz"],
  "AFG-1764": ["AF-NAN", "Nangarhar"],
  "AFG-1765": ["AF-TAK", "Takhar"],
  "AFG-1766": ["AF-BGL", "Baghlan"],
  "AFG-1767": ["AF-KAB", "Kabul"],
  "AFG-1768": ["AF-KAP", "Kapisa"],
  "AFG-1769": ["AF-PAN", "Parwan"], // Panjshir, still labelled Parwan in Natural Earth
  "AFG-1770": ["AF-LAG", "Laghman"],
  "AFG-1771": ["AF-LOG", "Logar"],
  "AFG-1772": ["AF-PAR", "Parwan"],
  "AFG-1773": ["AF-SAM", "Samangan"],
  "AFG-1774": ["AF-WAR", "Wardak"],
  "AFG-3413": ["AF-PIA", "Paktya"], // Natural Earth has AF-PKA here (swapped)
};

// ── Projection: Lambert Conformal Conic (spherical) ─────────────────────────
const LCC = { lat1: 31, lat2: 37, lat0: 34, lon0: 66 };
const rad = Math.PI / 180;
const n =
  Math.log(Math.cos(LCC.lat1 * rad) / Math.cos(LCC.lat2 * rad)) /
  Math.log(Math.tan(Math.PI / 4 + (LCC.lat2 * rad) / 2) / Math.tan(Math.PI / 4 + (LCC.lat1 * rad) / 2));
const F = (Math.cos(LCC.lat1 * rad) * Math.pow(Math.tan(Math.PI / 4 + (LCC.lat1 * rad) / 2), n)) / n;
const rho0 = F / Math.pow(Math.tan(Math.PI / 4 + (LCC.lat0 * rad) / 2), n);
const lcc = (lon, lat) => {
  const rho = F / Math.pow(Math.tan(Math.PI / 4 + (lat * rad) / 2), n);
  const t = n * (lon - LCC.lon0) * rad;
  return [rho * Math.sin(t), rho0 - rho * Math.cos(t)];
};

// ── 1-3. Read, tag and simplify ─────────────────────────────────────────────
const src = JSON.parse(readFileSync(SOURCE, "utf8"));
if (src.features.length !== 34) throw new Error(`expected 34 features, got ${src.features.length}`);
const seen = new Set();
for (const f of src.features) {
  const entry = CODES[f.properties.adm1_code];
  if (!entry) throw new Error("unmapped adm1_code " + f.properties.adm1_code);
  const [code, neName] = entry;
  if (neName !== f.properties.name) {
    throw new Error(`unexpected Natural Earth name for ${f.properties.adm1_code}: ${f.properties.name}`);
  }
  if (seen.has(code)) throw new Error("duplicate code " + code);
  seen.add(code);
  f.properties = { code };
}

const run = async (cmd, input) => {
  const out = await mapshaper.applyCommands(cmd, { "in.json": JSON.stringify(input) });
  return JSON.parse(out["out.json"]);
};
const simplified = await run(
  `-i in.json -simplify ${SIMPLIFY} visvalingam weighted keep-shapes -clean -o out.json format=geojson precision=0.00001`,
  src,
);
const inner = await run(`-i in.json -points inner -o out.json format=geojson`, simplified);

// ── 4. Project & fit ────────────────────────────────────────────────────────
const rings = (g) => (g.type === "Polygon" ? [g.coordinates] : g.coordinates);
let minX = Infinity,
  minY = Infinity,
  maxX = -Infinity,
  maxY = -Infinity;
for (const f of simplified.features) {
  for (const poly of rings(f.geometry))
    for (const ring of poly)
      for (const [lon, lat] of ring) {
        const [x, y] = lcc(lon, lat);
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
      }
}
const WIDTH = 1000;
const PAD = 10;
const scale = (WIDTH - 2 * PAD) / (maxX - minX);
const HEIGHT = Math.ceil((maxY - minY) * scale + 2 * PAD);
const toSvg = (lon, lat) => {
  const [x, y] = lcc(lon, lat);
  return [(x - minX) * scale + PAD, (maxY - y) * scale + PAD];
};
const r1 = (v) => Math.round(v * 10) / 10;

const pathFor = (geometry) =>
  rings(geometry)
    .map((poly) =>
      poly
        .map((ring) => {
          const pts = ring.slice(0, -1).map(([lon, lat]) => toSvg(lon, lat).map(r1));
          let d = `M${pts[0][0]} ${pts[0][1]}`;
          let [px, py] = pts[0];
          for (const [x, y] of pts.slice(1)) {
            if (x === px && y === py) continue;
            d += `l${r1(x - px)} ${r1(y - py)}`;
            px = x;
            py = y;
          }
          return d.replace(/ -/g, "-") + "z";
        })
        .join(""),
    )
    .join("");

const byCode = (fc) => Object.fromEntries(fc.features.map((f) => [f.properties.code, f]));
const shapes = byCode(simplified);
const labels = byCode(inner);
const codes = Object.keys(shapes).sort();
let vertices = 0;
for (const c of codes)
  for (const poly of rings(shapes[c].geometry)) for (const ring of poly) vertices += ring.length - 1;

const body = codes
  .map((c) => {
    const [lx, ly] = toSvg(...labels[c].geometry.coordinates).map(r1);
    return `  "${c}": {\n    d: "${pathFor(shapes[c].geometry)}",\n    label: [${lx}, ${ly}],\n  },`;
  })
  .join("\n");

const file = `/* eslint-disable */
// ⚠️  DO NOT EDIT — generated by scripts/build-data.mjs (npm run build:data).
//
// Geometry: Natural Earth 1:10m admin-1 states/provinces (public domain),
// https://www.naturalearthdata.com/ — simplified (${SIMPLIFY}, topology-preserving)
// and projected with Lambert Conformal Conic (standard parallels ${LCC.lat1}°N / ${LCC.lat2}°N,
// origin ${LCC.lat0}°N ${LCC.lon0}°E). ${codes.length} provinces, ${vertices} vertices.

import type { ProvinceCode } from "./provinces.js";

/** SVG geometry for one province. */
export interface ProvinceGeometry {
  /** SVG path data in the map's viewBox space. */
  d: string;
  /** A point inside the province, suitable for a text label. */
  label: readonly [number, number];
}

export const VIEWBOX_WIDTH = ${WIDTH};
export const VIEWBOX_HEIGHT = ${HEIGHT};
export const VIEWBOX = "0 0 ${WIDTH} ${HEIGHT}";

/** Constants of the projection used to draw the map (see \`projectLonLat\`). */
export const PROJECTION = {
  type: "lcc",
  lat1: ${LCC.lat1},
  lat2: ${LCC.lat2},
  lat0: ${LCC.lat0},
  lon0: ${LCC.lon0},
  minX: ${minX},
  maxY: ${maxY},
  scale: ${scale},
  pad: ${PAD},
} as const;

export const GEOMETRY: Readonly<Record<ProvinceCode, ProvinceGeometry>> = {
${body}
};
`;
writeFileSync(OUT, file);
console.log(
  `wrote ${OUT}: ${codes.length} provinces, ${vertices} vertices, viewBox 0 0 ${WIDTH} ${HEIGHT}, ${(file.length / 1024).toFixed(1)} KB`,
);
