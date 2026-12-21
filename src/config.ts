import { VIEWBOX_HEIGHT, VIEWBOX_WIDTH } from "./data/geometry.js";
import type { CapitalsConfig, ColorScale, MapSize } from "./types.js";

/** Base viewport of the map (same shape as svg-world-maps' `ViewportConfig`). */
export const BASE_VIEWPORT_CONFIG = {
  width: VIEWBOX_WIDTH,
  height: VIEWBOX_HEIGHT,
  viewBox: `0 0 ${VIEWBOX_WIDTH} ${VIEWBOX_HEIGHT}`,
  aspectRatio: VIEWBOX_WIDTH / VIEWBOX_HEIGHT,
} as const;

/**
 * Predefined scaling factors for map rendering.
 * Ranges from 25% ('xs') to 300% ('4xl') of the original dimensions.
 */
export const SIZE_PRESETS = {
  xs: { scale: 0.25, description: "Extra small - 25% of original size" },
  sm: { scale: 0.5, description: "Small - 50% of original size" },
  md: { scale: 0.75, description: "Medium - 75% of original size" },
  lg: { scale: 1, description: "Large - 100% of original size (default)" },
  xl: { scale: 1.5, description: "Extra large - 150% of original size" },
  "2xl": { scale: 2, description: "2X Large - 200% of original size" },
  "3xl": { scale: 2.5, description: "3X Large - 250% of original size" },
  "4xl": { scale: 3, description: "4X Large - 300% of original size" },
} as const;

/**
 * Calculates the `width` / `height` attributes for a size.
 * `"responsive"` returns `width: "100%"` and no height.
 */
export const calculateViewportDimensions = (
  size: MapSize = "lg",
): { width: string; height?: string } => {
  if (size === "responsive") return { width: "100%" };
  const scale =
    typeof size === "number" && Number.isFinite(size) && size > 0
      ? size
      : (SIZE_PRESETS[size as keyof typeof SIZE_PRESETS]?.scale ?? 1);
  const r = (v: number) => String(Math.round(v * 100) / 100);
  return { width: r(BASE_VIEWPORT_CONFIG.width * scale), height: r(BASE_VIEWPORT_CONFIG.height * scale) };
};

/** Fallback style for capital markers. */
export const DEFAULT_CAPITALS_STYLE: Required<CapitalsConfig> = {
  color: "#2563eb",
  radius: 4,
  showNames: false,
};

/** Default colour scale for `values`. */
export const DEFAULT_COLOR_SCALE: Required<Pick<ColorScale, "from" | "to">> = {
  from: "#dbeafe",
  to: "#1e3a8a",
};

/** Default styling and behavioural options applied unless overridden. */
export const DEFAULT_MAP_OPTIONS = {
  background: "#f0f0f0",
  borders: "#333333",
  borderWidth: 0.8,
  hoverColor: "#d0e0ff",
  size: "lg" as MapSize,
  showLabels: false,
  showTooltip: true,
  capitals: false,
  lang: "en",
  selectedColor: "#3b82f6",
  labelColor: "#333333",
  labelSize: 11,
  idPrefix: "",
  keyboard: true,
  focusColor: "#f59e0b",
} as const;

/** Default map titles per language. */
export const MAP_TITLES = {
  en: "Map of Afghanistan",
  fa: "نقشهٔ افغانستان",
  ps: "د افغانستان نقشه",
} as const;

/** Default map descriptions per language. */
export const MAP_DESCRIPTIONS = {
  en: "Interactive map of the 34 provinces of Afghanistan.",
  fa: "نقشهٔ تعاملی ۳۴ ولایت افغانستان.",
  ps: "د افغانستان د ۳۴ ولایتونو تعاملي نقشه.",
} as const;
