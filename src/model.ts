import {
  calculateViewportDimensions,
  DEFAULT_CAPITALS_STYLE,
  DEFAULT_COLOR_SCALE,
  DEFAULT_MAP_OPTIONS,
  MAP_DESCRIPTIONS,
  MAP_TITLES,
} from "./config.js";
import { interpolateColor, safeCss } from "./color.js";
import { GEOMETRY, VIEWBOX } from "./data/geometry.js";
import { projectLonLat } from "./data/projection.js";
import { PROVINCES } from "./data/provinces.js";
import type { Lang, Province, ProvinceCode } from "./data/provinces.js";
import type { CapitalsOption, MapOptions } from "./types.js";

/** One province as it will be drawn. */
export interface ProvinceModel {
  code: ProvinceCode;
  /** Element id (`idPrefix` + code). */
  id: string;
  d: string;
  fill: string;
  /** Name in the chosen language. */
  name: string;
  /** English name, always available as `data-name-en`. */
  nameEn: string;
  value?: number;
  selected: boolean;
  /** Tooltip text, or "" for none. */
  tooltip: string;
  /** Accessible name (`aria-label`): the name in `lang`, plus the value if any. */
  label: string;
  region: Province["region"];
}

/** A text label in viewBox space. */
export interface LabelModel {
  code: ProvinceCode;
  x: number;
  y: number;
  text: string;
}

/** A capital marker. */
export interface CapitalModel {
  code: ProvinceCode;
  name: string;
  x: number;
  y: number;
  r: number;
  color: string;
  /** Position of the optional name label. */
  labelX: number;
  /** Whether the marker is a keyboard-focusable button. */
  focusable: boolean;
}

/** A custom marker. */
export interface MarkerModel {
  id?: string;
  label?: string;
  x: number;
  y: number;
  r: number;
  color: string;
}

/**
 * Everything needed to draw the map, independent of the output format.
 * `createMap` turns it into an SVG string; the React component into elements.
 */
export interface MapModel {
  className: string;
  viewBox: string;
  width: string;
  height?: string;
  lang: Lang;
  rtl: boolean;
  title: string;
  /** Id of the `<title>` element (for `aria-labelledby`). */
  titleId: string;
  description: string;
  /** Id of the `<desc>` element (for `aria-describedby`). */
  descId: string;
  /** Provinces are focusable buttons operable with Enter / Space. */
  keyboard: boolean;
  css: string;
  borders: string;
  borderWidth: number;
  provinces: ProvinceModel[];
  labels: LabelModel[];
  capitals: CapitalModel[];
  capitalNames: boolean;
  markers: MarkerModel[];
}

const resolveCapitals = (option: CapitalsOption | undefined) => {
  if (!option) return { enabled: false, ...DEFAULT_CAPITALS_STYLE };
  if (option === true) return { enabled: true, ...DEFAULT_CAPITALS_STYLE };
  return { enabled: true, ...DEFAULT_CAPITALS_STYLE, ...option };
};

const fmt = (v: number) => (Number.isInteger(v) ? String(v) : String(Math.round(v * 100) / 100));

/** Builds a colour function for `values`, or `undefined` when there are no values. */
const makeColorer = (options: MapOptions) => {
  const values = options.values;
  if (!values) return undefined;
  const scale = options.colorScale;
  if (typeof scale === "function") return scale;
  const nums = Object.values(values).filter((v): v is number => typeof v === "number" && Number.isFinite(v));
  const from = scale?.from ?? DEFAULT_COLOR_SCALE.from;
  const to = scale?.to ?? DEFAULT_COLOR_SCALE.to;
  const min = scale?.min ?? (nums.length ? Math.min(...nums) : 0);
  const max = scale?.max ?? (nums.length ? Math.max(...nums) : 1);
  // Validate once so a bad colour fails loudly, not per province.
  interpolateColor(from, to, 0);
  return (value: number) => interpolateColor(from, to, max === min ? 1 : (value - min) / (max - min));
};

/** Render-time settings that depend on the renderer, not on `MapOptions`. */
export interface BuildModelContext {
  /**
   * A capital click handler is attached, so capital markers become
   * keyboard-focusable buttons too (when `keyboard` is on).
   */
  interactiveCapitals?: boolean;
}

/**
 * Resolves options into a render model. `instanceId` makes the CSS class
 * (and the title / desc ids) unique per map so several maps can live on one page.
 */
export const buildMapModel = (
  options: MapOptions = {},
  instanceId = "1",
  context: BuildModelContext = {},
): MapModel => {
  const o = { ...DEFAULT_MAP_OPTIONS, ...options };
  const lang: Lang = o.lang === "fa" || o.lang === "ps" ? o.lang : "en";
  const rtl = lang !== "en";
  const cls = `afg-map-${String(instanceId).replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const background = safeCss(o.background);
  const noData = safeCss(options.noDataColor ?? o.background);
  const selected = new Set<string>(
    options.selected === undefined ? [] : typeof options.selected === "string" ? [options.selected] : options.selected,
  );
  const colorer = makeColorer(options);
  const idPrefix = String(o.idPrefix).replace(/[^a-zA-Z0-9_:.-]/g, "");
  const keyboard = o.keyboard !== false;

  const provinces: ProvinceModel[] = PROVINCES.map((p) => {
    const raw = options.values?.[p.code];
    const value = typeof raw === "number" && Number.isFinite(raw) ? raw : undefined;
    const isSelected = selected.has(p.code);
    let fill = background;
    if (colorer) fill = value === undefined ? noData : safeCss(colorer(value, p));
    const fixed = options.fills?.[p.code];
    if (fixed) fill = safeCss(fixed);
    if (isSelected) fill = safeCss(o.selectedColor);
    const name = p.name[lang];
    let tooltip = "";
    if (o.showTooltip) {
      tooltip = options.tooltip
        ? String(options.tooltip(p, value, lang) ?? "")
        : value === undefined
          ? name
          : `${name}: ${fmt(value)}`;
    }
    return {
      code: p.code,
      id: idPrefix + p.code,
      d: GEOMETRY[p.code].d,
      fill,
      name,
      nameEn: p.name.en,
      ...(value === undefined ? {} : { value }),
      selected: isSelected,
      tooltip,
      label: value === undefined ? name : `${name}: ${fmt(value)}`,
      region: p.region,
    };
  });

  const labels: LabelModel[] = o.showLabels
    ? PROVINCES.map((p) => ({
        code: p.code,
        x: GEOMETRY[p.code].label[0],
        y: GEOMETRY[p.code].label[1],
        text: p.name[lang],
      }))
    : [];

  const cap = resolveCapitals(options.capitals);
  const capR = Number.isFinite(cap.radius) && cap.radius > 0 ? cap.radius : DEFAULT_CAPITALS_STYLE.radius;
  const capitals: CapitalModel[] = cap.enabled
    ? PROVINCES.map((p) => {
        const { x, y } = projectLonLat(p.capital.lon, p.capital.lat);
        return {
          code: p.code,
          name: p.capital.name[lang],
          x,
          y,
          r: capR,
          color: safeCss(cap.color),
          labelX: Math.round((rtl ? x - capR - 2 : x + capR + 2) * 10) / 10,
          focusable: keyboard && context.interactiveCapitals === true,
        };
      })
    : [];

  // Keep labels readable when capital markers are drawn: a label that sits
  // on top of its own capital marker is moved just below it.
  if (capitals.length && labels.length) {
    const size = Number.isFinite(o.labelSize) && o.labelSize > 0 ? o.labelSize : DEFAULT_MAP_OPTIONS.labelSize;
    for (const l of labels) {
      const c = capitals.find((x) => x.code === l.code);
      if (!c) continue;
      const halfW = (l.text.length * size * 0.55) / 2 + c.r;
      const halfH = size * 0.6 + c.r;
      if (Math.abs(l.x - c.x) < halfW && Math.abs(l.y - c.y) < halfH) {
        l.y = Math.round((c.y + c.r + size * 0.75) * 10) / 10;
        l.x = c.x;
      }
    }
  }

  const markers: MarkerModel[] = (options.markers ?? [])
    .filter((m) => Number.isFinite(m.lon) && Number.isFinite(m.lat))
    .map((m) => ({
      ...projectLonLat(m.lon, m.lat),
      r: m.radius && m.radius > 0 ? m.radius : 5,
      color: safeCss(m.color ?? "#dc2626"),
      ...(m.id === undefined ? {} : { id: m.id }),
      ...(m.label === undefined ? {} : { label: m.label }),
    }));

  const font = safeCss(
    options.fontFamily ??
      (rtl
        ? "Vazirmatn, 'Noto Naskh Arabic', Tahoma, 'Segoe UI', sans-serif"
        : "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"),
  );
  const focus = safeCss(o.focusColor);
  const bw = Number.isFinite(o.borderWidth) && o.borderWidth >= 0 ? o.borderWidth : DEFAULT_MAP_OPTIONS.borderWidth;
  const focusWidth = Math.round(Math.max(2.5, bw * 3) * 10) / 10;
  const labelSize = Number.isFinite(o.labelSize) && o.labelSize > 0 ? o.labelSize : DEFAULT_MAP_OPTIONS.labelSize;
  const css =
    `.${cls} .afg-province{transition:fill .2s ease;cursor:pointer}` +
    `.${cls} .afg-province:hover{fill:${safeCss(o.hoverColor)}}` +
    `.${cls} .afg-label,.${cls} .afg-capital-name{font-family:${font};fill:${safeCss(o.labelColor)};paint-order:stroke;stroke:#ffffff;stroke-width:2.5px;stroke-linejoin:round;pointer-events:none;user-select:none}` +
    `.${cls} .afg-label{font-size:${labelSize}px;text-anchor:middle;dominant-baseline:central}` +
    `.${cls} .afg-capital-name{font-size:${Math.round(labelSize * 0.85 * 10) / 10}px;text-anchor:start;dominant-baseline:central}` +
    `.${cls} .afg-capital,.${cls} .afg-marker{cursor:pointer}` +
    (keyboard
      ? `.${cls} .afg-province:focus,.${cls} .afg-capital:focus{outline:none}` +
        `.${cls} .afg-province:focus-visible{fill:${safeCss(o.hoverColor)};stroke:${focus};stroke-width:${focusWidth}px}` +
        `.${cls} .afg-capital:focus-visible circle{stroke:${focus};stroke-width:3px}`
      : "");

  const dims = calculateViewportDimensions(o.size);
  return {
    className: [cls, "afghanistan-svg-map", options.className ? safeCss(options.className) : ""]
      .filter(Boolean)
      .join(" "),
    viewBox: VIEWBOX,
    width: dims.width,
    ...(dims.height === undefined ? {} : { height: dims.height }),
    lang,
    rtl,
    title: options.title ?? MAP_TITLES[lang],
    titleId: `${cls}-title`,
    description: options.description ?? MAP_DESCRIPTIONS[lang],
    descId: `${cls}-desc`,
    keyboard,
    css,
    borders: safeCss(o.borders),
    borderWidth: bw,
    provinces,
    labels,
    capitals,
    capitalNames: cap.enabled && cap.showNames,
    markers,
  };
};
