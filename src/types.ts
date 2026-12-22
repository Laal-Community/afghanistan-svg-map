import type { Lang, Province, ProvinceCode } from "./data/provinces.js";

/**
 * Represents the possible size values for map rendering.
 *
 * Can be a predefined string preset (`'xs'` through `'4xl'`) or a custom numeric scale factor.
 * - A value of `1` = original size (100%, 1000 px wide)
 * - Values `< 1` = smaller (e.g., `0.5` = half size)
 * - Values `> 1` = larger (e.g., `2` = double size)
 * - `"responsive"` = `width="100%"` with no fixed height (scales to its container)
 */
export type MapSize = "xs" | "sm" | "md" | "lg" | "xl" | "2xl" | "3xl" | "4xl" | "responsive" | number;

/**
 * Visual style for capital markers.
 *
 * @remarks
 * Every field is optional. When omitted, the value falls back to
 * `DEFAULT_CAPITALS_STYLE`, so `capitals: {}` renders with full defaults.
 */
export interface CapitalsConfig {
  /** Fill color of the capital marker. @default "#2563eb" */
  color?: string;
  /** Marker radius in viewBox units. @default 4 */
  radius?: number;
  /** Also print the capital's name next to the marker. @default false */
  showNames?: boolean;
}

/**
 * Public option for the capitals feature.
 *
 * - `false` / omitted → no capitals rendered
 * - `true`            → render with default style
 * - `CapitalsConfig`  → render with overrides
 */
export type CapitalsOption = boolean | CapitalsConfig;

/**
 * A linear colour scale for choropleth maps.
 * Values are mapped from `min`…`max` onto `from`…`to` (hex colours).
 */
export interface ColorScale {
  /** Colour for the lowest value (hex, `#rgb` or `#rrggbb`). @default "#dbeafe" */
  from?: string;
  /** Colour for the highest value (hex, `#rgb` or `#rrggbb`). @default "#1e3a8a" */
  to?: string;
  /** Value mapped to `from`. @default the smallest value in `values` */
  min?: number;
  /** Value mapped to `to`. @default the largest value in `values` */
  max?: number;
}

/** A custom marker placed by longitude / latitude. */
export interface MapMarker {
  /** WGS84 longitude in degrees. */
  lon: number;
  /** WGS84 latitude in degrees. */
  lat: number;
  /** Tooltip / label text. */
  label?: string;
  /** Fill colour. @default "#dc2626" */
  color?: string;
  /** Radius in viewBox units. @default 5 */
  radius?: number;
  /** Optional id, exposed as `data-marker-id`. */
  id?: string;
}

/** Where the legend sits inside the map. */
export type LegendPosition = "top-left" | "top-right" | "bottom-left" | "bottom-right";

/** One row of a categorical legend. */
export interface LegendItem {
  /** Swatch colour (any CSS colour). */
  color: string;
  /** Text next to the swatch. */
  label: string;
}

/**
 * Legend for a choropleth map.
 *
 * - With `values` and a linear `colorScale`, the legend is a gradient bar
 *   from the lowest to the highest value (or `steps` equal-width classes).
 * - With your own `items`, it lists those swatches (for `fills` or a function
 *   `colorScale`).
 */
export interface LegendOptions {
  /** Heading above the legend, e.g. "Population (millions)". */
  title?: string;
  /** Corner of the map the legend sits in. @default "bottom-right" */
  position?: LegendPosition;
  /**
   * Split the value range into this many equal classes shown as swatches
   * instead of a continuous gradient (2–10).
   */
  steps?: number;
  /** Categorical rows; replaces the automatic gradient / steps. */
  items?: readonly LegendItem[];
  /** Formats the numbers printed on the legend. @default up to 2 decimals */
  format?: (value: number) => string;
  /** Add a swatch for provinces without a value. @default true when some are missing */
  noData?: boolean | string;
}

/** Zoom and pan behaviour (browser only: `mountMap` and the React component). */
export interface ZoomOptions {
  /** Smallest zoom factor. @default 1 */
  min?: number;
  /** Largest zoom factor. @default 8 */
  max?: number;
  /** Zoom with the mouse wheel / trackpad. @default true */
  wheel?: boolean;
  /** Show the +, − and reset buttons. @default true */
  controls?: boolean;
  /** Corner of the zoom buttons. @default "top-left" */
  controlsPosition?: LegendPosition;
  /** Zoom factor of one button press or wheel notch. @default 1.5 */
  step?: number;
}

/**
 * Configuration options for map styling and behaviour.
 * The first block mirrors `svg-world-maps`; the rest is specific to this map.
 */
export interface MapOptions {
  /** Fill colour for provinces (supports any valid CSS color). @default "#f0f0f0" */
  background?: string;

  /** Border colour for province boundaries. @default "#333333" */
  borders?: string;

  /** Border width in viewBox units. @default 0.8 */
  borderWidth?: number;

  /**
   * Controls the rendered size of the map: a preset (`'xs'` 0.25x … `'4xl'` 3x,
   * default `'lg'` = 1000 px wide), a numeric scale factor, or `'responsive'`.
   * @default "lg"
   */
  size?: MapSize;

  /** Fill colour applied to a province while hovered. @default "#d0e0ff" */
  hoverColor?: string;

  /** Whether to show static text labels (province names). @default false */
  showLabels?: boolean;

  /**
   * Whether to show a native tooltip (`<title>`) when hovering a province.
   * @default true
   */
  showTooltip?: boolean;

  /** Renders capital-city markers. @default false */
  capitals?: CapitalsOption;

  // ── Afghanistan-specific ──────────────────────────────────────────────────

  /**
   * Language for labels, tooltips and `data-name`:
   * `"en"` English, `"fa"` Dari, `"ps"` Pashto. Dari and Pashto set
   * `direction="rtl"` on the text so it shapes correctly.
   * @default "en"
   */
  lang?: Lang;

  /** Fixed fill colours per province, e.g. `{ "AF-KAB": "#f97316" }`. Wins over `values`. */
  fills?: Partial<Record<ProvinceCode, string>>;

  /** Numeric values per province for a choropleth map. Exposed as `data-value`. */
  values?: Partial<Record<ProvinceCode, number>>;

  /**
   * How `values` become colours: a linear `ColorScale`, or a function that
   * returns any CSS colour.
   * @default { from: "#dbeafe", to: "#1e3a8a" }
   */
  colorScale?: ColorScale | ((value: number, province: Province) => string);

  /** Fill for provinces without a value when `values` is set. @default `background` */
  noDataColor?: string;

  /**
   * Province(s) drawn as selected (with `selectedColor` and the `afg-selected`
   * class; `aria-pressed="true"` when `keyboard` is on).
   */
  selected?: ProvinceCode | readonly ProvinceCode[];

  /** Fill colour of selected provinces. @default "#3b82f6" */
  selectedColor?: string;

  /** Label text colour. @default "#333333" */
  labelColor?: string;

  /** Label font size in viewBox units. @default 11 */
  labelSize?: number;

  /** Font family for labels; set a font with Arabic-script support for `fa` / `ps`. */
  fontFamily?: string;

  /** Custom tooltip text. Return an empty string to hide the tooltip for that province. */
  tooltip?: (province: Province, value: number | undefined, lang: Lang) => string;

  /** Extra markers placed by longitude / latitude. */
  markers?: readonly MapMarker[];

  /**
   * Prefix for province element ids. Ids are the ISO codes (`AF-KAB`) by
   * default; set a prefix when rendering several maps on one page.
   * @default ""
   */
  idPrefix?: string;

  /**
   * Accessible title of the whole map (`<title>`, referenced by `aria-labelledby`).
   * @default "Map of Afghanistan" in `lang`
   */
  title?: string;

  /**
   * Accessible description of the map (`<desc>`, referenced by `aria-describedby`).
   * @default "Interactive map of the 34 provinces of Afghanistan." in `lang`
   */
  description?: string;

  /**
   * Keyboard access. When `true`, every province is focusable
   * (`tabindex="0"`, `role="button"`, `aria-label` with its name in `lang`,
   * `aria-pressed` for the selection), shows a focus ring, and Enter / Space
   * run the click handler of `mountMap` / `<AfghanistanMap />`. The `<svg>`
   * gets `role="group"`. Set `false` for a static, non-interactive map: no
   * tab stops and the `<svg>` is a single `role="img"`.
   * @default true
   */
  keyboard?: boolean;

  /** Colour of the keyboard focus ring. @default "#f59e0b" */
  focusColor?: string;

  /** Extra class name(s) on the `<svg>` element. */
  className?: string;

  /**
   * Draws a legend: `true` for the automatic legend of `values`, or a
   * `LegendOptions` object. Rendered into the SVG, so it also works on the server.
   * @default false
   */
  legend?: boolean | LegendOptions;

  /**
   * Zoom and pan with the mouse wheel, drag, pinch, keyboard (+ / − / 0 on a
   * focused map) and on-map buttons. The buttons are part of the SVG; the
   * behaviour is attached by `mountMap` and `<AfghanistanMap />` (or by
   * `attachZoom` for an SVG you inserted yourself).
   * @default false
   */
  zoom?: boolean | ZoomOptions;
}
