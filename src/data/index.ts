/**
 * @laal/afghanistan-svg-map/data
 *
 * The raw data behind the map, with no rendering code: province metadata
 * (ISO codes, English / Dari / Pashto names, capitals, regions), the SVG
 * geometry, and the projection used to draw it.
 *
 * Geometry: Natural Earth 1:10m admin-1 (public domain).
 * Names and capitals: Wikidata (CC0), reviewed by hand.
 */
import { GEOMETRY, VIEWBOX, VIEWBOX_HEIGHT, VIEWBOX_WIDTH } from "./geometry.js";
import { projectLonLat } from "./projection.js";
import { PROVINCES } from "./provinces.js";
import type { Lang, Province, ProvinceCode, RegionId } from "./provinces.js";

export { GEOMETRY, PROJECTION, VIEWBOX, VIEWBOX_HEIGHT, VIEWBOX_WIDTH } from "./geometry.js";
export type { ProvinceGeometry } from "./geometry.js";
export { projectLonLat } from "./projection.js";
export type { Point } from "./projection.js";
export { PROVINCES, PROVINCE_CODES, REGIONS } from "./provinces.js";
export type { Lang, LocalizedName, Province, ProvinceCode, Region, RegionId } from "./provinces.js";

const BY_CODE = new Map<string, Province>(PROVINCES.map((p) => [p.code, p]));

/** Type guard: is `code` one of the 34 ISO 3166-2:AF province codes? */
export const isProvinceCode = (code: unknown): code is ProvinceCode => typeof code === "string" && BY_CODE.has(code);

/**
 * Returns a province by its ISO 3166-2:AF code (case-insensitive; the `AF-`
 * prefix is optional), or `undefined`.
 *
 * @example getProvince("AF-KAB")?.name.fa // "کابل"
 * @example getProvince("her")?.name.en    // "Herat"
 */
export const getProvince = (code: string): Province | undefined => {
  const c = code.trim().toUpperCase();
  return BY_CODE.get(c.startsWith("AF-") ? c : `AF-${c}`);
};

/**
 * Normalizes a name for matching: lower-case, no diacritics or punctuation,
 * Arabic ي/ك → Persian ی/ک, Pashto letters folded to their Dari forms, and
 * words such as "province" / «ولایت» removed.
 */
export const normalizeName = (name: string): string =>
  name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f\u064b-\u065f\u0670]/g, "")
    .toLowerCase()
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/ګ/g, "گ")
    .replace(/ټ/g, "ت")
    .replace(/ړ/g, "ر")
    .replace(/ښ/g, "ش")
    .replace(/[ېۍ]/g, "ی")
    .replace(/[أإآ]/g, "ا")
    .replace(/\b(province|wilayat|velayat)\b/g, "")
    .replace(/(ولایت|ولسوالی)/g, "")
    .replace(/[\s\-_'’.(),]|\u200c|\u200d/g, ""); // spaces, punctuation, ZWNJ, ZWJ

const NAME_INDEX = new Map<string, Province>();
for (const p of PROVINCES) {
  for (const n of [p.name.en, p.name.fa, p.name.ps, ...p.aliases]) {
    NAME_INDEX.set(normalizeName(n), p);
  }
}

/**
 * Finds a province by code or by any of its names (English, Dari, Pashto,
 * or a common alternative spelling). Matching ignores case, spaces, hyphens,
 * ZWNJ, Arabic/Persian letter variants and words like "Province" / «ولایت».
 *
 * @example findProvince("Hilmand")?.code   // "AF-HEL"
 * @example findProvince("ولایت هرات")?.code // "AF-HER"
 * @example findProvince("کندهار")?.code     // "AF-KAN"
 */
export const findProvince = (query: string): Province | undefined =>
  getProvince(query) ?? NAME_INDEX.get(normalizeName(query));

/** Returns a province's name in the requested language. */
export const getProvinceName = (code: ProvinceCode, lang: Lang = "en"): string => BY_CODE.get(code)?.name[lang] ?? code;

/** Returns the provinces of one region. */
export const getProvincesByRegion = (region: RegionId): Province[] => PROVINCES.filter((p) => p.region === region);

/**
 * The whole map in the `MapData` shape used by
 * [svg-world-maps](https://github.com/homayounmmdy/svg-world-maps), so it can
 * also be registered there:
 *
 * @example
 * import { registerMapData, createMap } from "svg-world-maps";
 * import { AFGHANISTAN } from "@laal/afghanistan-svg-map/data";
 * registerMapData("afghanistan", AFGHANISTAN);
 */
export const AFGHANISTAN = {
  name: "Afghanistan",
  code: "AF",
  viewBox: VIEWBOX,
  width: VIEWBOX_WIDTH,
  height: VIEWBOX_HEIGHT,
  states: PROVINCES.map((p) => ({ code: p.code, name: p.name.en, path: GEOMETRY[p.code].d })),
  labels: PROVINCES.map((p) => ({
    code: p.code,
    name: p.name.en,
    x: GEOMETRY[p.code].label[0],
    y: GEOMETRY[p.code].label[1],
  })),
  capitals: PROVINCES.map((p) => ({
    code: p.code,
    name: p.capital.name.en,
    ...projectLonLat(p.capital.lon, p.capital.lat),
  })),
};
