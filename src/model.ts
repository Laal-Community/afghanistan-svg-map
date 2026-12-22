import {
  calculateViewportDimensions,
  DEFAULT_CAPITALS_STYLE,
  DEFAULT_COLOR_SCALE,
  DEFAULT_MAP_OPTIONS,
  MAP_DESCRIPTIONS,
  MAP_TITLES,
} from "./config.js";
import { interpolateColor, safeCss } from "./color.js";
import { GEOMETRY, VIEWBOX, VIEWBOX_HEIGHT, VIEWBOX_WIDTH } from "./data/geometry.js";
import { projectLonLat } from "./data/projection.js";
import { PROVINCES } from "./data/provinces.js";
import type { Lang, Province, ProvinceCode } from "./data/provinces.js";
import type { CapitalsOption, LegendOptions, LegendPosition, MapOptions, ZoomOptions } from "./types.js";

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

/** A swatch row of the legend. */
export interface LegendSwatchModel {
  x: number;
  y: number;
  size: number;
  color: string;
  label: string;
  labelX: number;
  labelY: number;
}

/** The legend, laid out in viewBox space. */
export interface LegendModel {
  x: number;
  y: number;
  width: number;
  height: number;
  /** Heading, or "" for none. */
  title: string;
  titleX: number;
  titleY: number;
  rtl: boolean;
  /** Continuous colour bar, when the legend is a gradient. */
  gradient?: {
    id: string;
    x: number;
    y: number;
    width: number;
    height: number;
    /** Colour at the left end and at the right end of the bar. */
    left: string;
    right: string;
    leftLabel: string;
    rightLabel: string;
    labelY: number;
  };
  swatches: LegendSwatchModel[];
}

/** One on-map zoom button. */
export interface ZoomButtonModel {
  action: "in" | "out" | "reset";
  x: number;
  y: number;
  size: number;
  label: string;
}

/** Resolved zoom settings. */
export interface ZoomModel {
  min: number;
  max: number;
  wheel: boolean;
  step: number;
  buttons: ZoomButtonModel[];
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
  /** The legend, when `legend` is set and there is something to explain. */
  legend?: LegendModel;
  /** Zoom settings and buttons, when `zoom` is set. */
  zoom?: ZoomModel;
}

const NO_DATA_LABELS: Record<Lang, string> = { en: "No data", fa: "بدون داده", ps: "معلومات نشته" };
const ZOOM_LABELS: Record<Lang, Record<ZoomButtonModel["action"], string>> = {
  en: { in: "Zoom in", out: "Zoom out", reset: "Reset zoom" },
  fa: { in: "بزرگ‌نمایی", out: "کوچک‌نمایی", reset: "بازنشانی نما" },
  ps: { in: "لوی کول", out: "کوچني کول", reset: "لومړنی حالت" },
};
const MARGIN = 12;

const corner = (position: LegendPosition | undefined, fallback: LegendPosition, w: number, h: number) => {
  const pos: LegendPosition =
    position === "top-left" || position === "top-right" || position === "bottom-left" || position === "bottom-right"
      ? position
      : fallback;
  return {
    x: pos.endsWith("left") ? MARGIN : VIEWBOX_WIDTH - MARGIN - w,
    y: pos.startsWith("top") ? MARGIN : VIEWBOX_HEIGHT - MARGIN - h,
  };
};

/** Rough text width for layout (no DOM measuring, so it works on the server). */
const textWidth = (text: string, size: number) => text.length * size * 0.58;

const r1 = (v: number) => Math.round(v * 10) / 10;

const buildLegend = (
  options: MapOptions,
  lang: Lang,
  cls: string,
  scale: { from: string; to: string; min: number; max: number } | undefined,
  missing: boolean,
  noDataColor: string,
): LegendModel | undefined => {
  if (!options.legend) return undefined;
  const lo: LegendOptions = options.legend === true ? {} : options.legend;
  const rtl = lang !== "en";
  const format = lo.format ?? fmt;
  const title = lo.title ?? "";
  const FONT = 11;
  const PAD = 10;
  const SW = 14;
  const ROW = 20;
  const titleH = title ? 18 : 0;

  type Row = { color: string; label: string };
  const rows: Row[] = [];
  let bar: { left: string; right: string; leftLabel: string; rightLabel: string } | undefined;

  if (lo.items && lo.items.length) {
    for (const it of lo.items) rows.push({ color: safeCss(String(it.color)), label: String(it.label) });
  } else if (scale) {
    const steps = Number.isFinite(lo.steps) ? Math.min(10, Math.max(2, Math.round(lo.steps!))) : 0;
    if (steps) {
      for (let i = 0; i < steps; i++) {
        const a = scale.min + ((scale.max - scale.min) * i) / steps;
        const b = scale.min + ((scale.max - scale.min) * (i + 1)) / steps;
        rows.push({
          color: interpolateColor(scale.from, scale.to, (i + 0.5) / steps),
          label: `${format(a)} – ${format(b)}`,
        });
      }
    } else {
      const lowColor = interpolateColor(scale.from, scale.to, 0);
      const highColor = interpolateColor(scale.from, scale.to, 1);
      // Right-to-left readers expect the low end on the right.
      bar = rtl
        ? { left: highColor, right: lowColor, leftLabel: format(scale.max), rightLabel: format(scale.min) }
        : { left: lowColor, right: highColor, leftLabel: format(scale.min), rightLabel: format(scale.max) };
    }
  } else {
    return undefined;
  }
  const showNoData = lo.noData === undefined ? missing && !(lo.items && lo.items.length) : lo.noData !== false;
  if (showNoData) {
    rows.push({ color: noDataColor, label: typeof lo.noData === "string" ? lo.noData : NO_DATA_LABELS[lang] });
  }

  const BAR_W = 180;
  const BAR_H = 12;
  const barBlock = bar ? BAR_H + 6 + FONT + 6 : 0;
  const rowsW = rows.reduce((w, r) => Math.max(w, SW + 6 + textWidth(r.label, FONT)), 0);
  const width = r1(Math.max(bar ? BAR_W : 0, rowsW, textWidth(title, 12), 90) + PAD * 2);
  const height = r1(PAD * 2 + titleH + barBlock + rows.length * ROW - (rows.length ? ROW - SW : 0));
  const { x, y } = corner(lo.position, "bottom-right", width, height);
  const innerLeft = x + PAD;
  const innerRight = x + width - PAD;
  let cy = y + PAD + titleH;

  const legend: LegendModel = {
    x: r1(x),
    y: r1(y),
    width,
    height,
    title,
    titleX: r1(rtl ? innerRight : innerLeft),
    titleY: r1(y + PAD + 6),
    rtl,
    swatches: [],
  };
  if (bar) {
    const bx = rtl ? innerRight - BAR_W : innerLeft;
    legend.gradient = {
      id: `${cls}-legend-gradient`,
      x: r1(bx),
      y: r1(cy),
      width: BAR_W,
      height: BAR_H,
      ...bar,
      labelY: r1(cy + BAR_H + 6 + FONT / 2),
    };
    cy += barBlock;
  }
  for (const row of rows) {
    const sx = rtl ? innerRight - SW : innerLeft;
    legend.swatches.push({
      x: r1(sx),
      y: r1(cy),
      size: SW,
      color: row.color,
      label: row.label,
      labelX: r1(rtl ? sx - 6 : sx + SW + 6),
      labelY: r1(cy + SW / 2),
    });
    cy += ROW;
  }
  return legend;
};

/** Icon path for a zoom button whose top-left corner is at (x, y). */
export const zoomIconPath = (b: ZoomButtonModel): string => {
  const c = b.size / 2;
  const x = b.x;
  const y = b.y;
  const a = 6; // half the icon size
  if (b.action === "in") return `M${x + c - a} ${y + c}h${a * 2}M${x + c} ${y + c - a}v${a * 2}`;
  if (b.action === "out") return `M${x + c - a} ${y + c}h${a * 2}`;
  // reset: four corner brackets
  const l = x + c - a;
  const t = y + c - a;
  const k = 4;
  const s2 = a * 2;
  return (
    `M${l} ${t + k}v${-k}h${k}M${l + s2 - k} ${t}h${k}v${k}` +
    `M${l + s2} ${t + s2 - k}v${k}h${-k}M${l + k} ${t + s2}h${-k}v${-k}`
  );
};

const buildZoom = (option: MapOptions["zoom"], lang: Lang): ZoomModel | undefined => {
  if (!option) return undefined;
  const z: ZoomOptions = option === true ? {} : option;
  const min = Number.isFinite(z.min) && z.min! > 0 ? z.min! : 1;
  const max = Number.isFinite(z.max) && z.max! >= min ? z.max! : Math.max(8, min);
  const step = Number.isFinite(z.step) && z.step! > 1 ? z.step! : 1.5;
  const SIZE = 28;
  const GAP = 6;
  const buttons: ZoomButtonModel[] = [];
  if (z.controls !== false) {
    const actions: ZoomButtonModel["action"][] = ["in", "out", "reset"];
    const { x, y } = corner(z.controlsPosition, "top-left", SIZE, SIZE * 3 + GAP * 2);
    actions.forEach((action, i) =>
      buttons.push({ action, x, y: y + i * (SIZE + GAP), size: SIZE, label: ZOOM_LABELS[lang][action] }),
    );
  }
  return { min, max, wheel: z.wheel !== false, step, buttons };
};

const resolveCapitals = (option: CapitalsOption | undefined) => {
  if (!option) return { enabled: false, ...DEFAULT_CAPITALS_STYLE };
  if (option === true) return { enabled: true, ...DEFAULT_CAPITALS_STYLE };
  return { enabled: true, ...DEFAULT_CAPITALS_STYLE, ...option };
};

const fmt = (v: number) => (Number.isInteger(v) ? String(v) : String(Math.round(v * 100) / 100));

/** The resolved linear scale of `values`, or `undefined` for a function scale / no values. */
const linearScale = (options: MapOptions) => {
  const values = options.values;
  const scale = options.colorScale;
  if (!values || typeof scale === "function") return undefined;
  const nums = Object.values(values).filter((v): v is number => typeof v === "number" && Number.isFinite(v));
  return {
    from: scale?.from ?? DEFAULT_COLOR_SCALE.from,
    to: scale?.to ?? DEFAULT_COLOR_SCALE.to,
    min: scale?.min ?? (nums.length ? Math.min(...nums) : 0),
    max: scale?.max ?? (nums.length ? Math.max(...nums) : 1),
  };
};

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

  const zoom = buildZoom(options.zoom, lang);
  const zoomCss = zoom
    ? // Keep borders and text the same size on screen while zoomed: the
      // zoom code sets --afg-k (the zoom factor) on the <svg>.
      `.${cls}{touch-action:none}` +
      `.${cls} .afg-provinces{stroke-width:calc(${bw}px / var(--afg-k, 1))}` +
      `.${cls} .afg-label{font-size:calc(${labelSize}px / var(--afg-k, 1));stroke-width:calc(2.5px / var(--afg-k, 1))}` +
      `.${cls} .afg-capital-name{font-size:calc(${Math.round(labelSize * 0.85 * 10) / 10}px / var(--afg-k, 1));stroke-width:calc(2.5px / var(--afg-k, 1))}` +
      (keyboard ? `.${cls} .afg-province:focus-visible{stroke-width:calc(${focusWidth}px / var(--afg-k, 1))}` : "") +
      `.${cls} .afg-zoom-btn{cursor:pointer}` +
      `.${cls} .afg-zoom-btn rect{fill:#ffffff;stroke:#cbd5e1;stroke-width:1px}` +
      `.${cls} .afg-zoom-btn:hover rect{fill:#f1f5f9}` +
      `.${cls} .afg-zoom-btn:focus{outline:none}` +
      `.${cls} .afg-zoom-btn:focus-visible rect{stroke:${focus};stroke-width:2.5px}` +
      `.${cls} .afg-zoom-btn path{fill:none;stroke:#334155;stroke-width:2px;stroke-linecap:round;stroke-linejoin:round;pointer-events:none}`
    : "";
  const scaleInfo = linearScale(options);
  const legend = buildLegend(
    options,
    lang,
    cls,
    scaleInfo,
    provinces.some((p) => p.value === undefined),
    noData,
  );
  const legendCss = legend
    ? `.${cls} .afg-legend text{font-family:${font};fill:${safeCss(o.labelColor)};font-size:11px;dominant-baseline:central}` +
      `.${cls} .afg-legend .afg-legend-title{font-size:12px;font-weight:600}`
    : "";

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
    css: css + legendCss + zoomCss,
    borders: safeCss(o.borders),
    borderWidth: bw,
    provinces,
    labels,
    capitals,
    capitalNames: cap.enabled && cap.showNames,
    markers,
    ...(legend ? { legend } : {}),
    ...(zoom ? { zoom } : {}),
  };
};
