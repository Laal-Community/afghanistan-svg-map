/**
 * @laal/afghanistan-svg-map
 *
 * Interactive SVG map of Afghanistan's 34 provinces.
 *
 * Map data: Natural Earth 1:10m admin-1 boundaries (public domain,
 * https://www.naturalearthdata.com/), simplified and projected by
 * scripts/build-data.mjs. Province names and capitals: Wikidata (CC0).
 * Boundaries are approximate and for visualisation only.
 */
import { buildMapModel, zoomIconPath } from "./model.js";
import type { MapModel } from "./model.js";
import type { MapOptions } from "./types.js";
import type { Province, ProvinceCode } from "./data/provinces.js";
import { getProvince } from "./data/index.js";
import { attachZoom } from "./zoom.js";
import type { ZoomController } from "./zoom.js";

export * from "./data/index.js";
export { buildMapModel } from "./model.js";
export type {
  BuildModelContext,
  CapitalModel,
  LabelModel,
  LegendModel,
  LegendSwatchModel,
  MapModel,
  MarkerModel,
  ProvinceModel,
  ZoomButtonModel,
  ZoomModel,
} from "./model.js";
export {
  BASE_VIEWPORT_CONFIG,
  calculateViewportDimensions,
  DEFAULT_CAPITALS_STYLE,
  DEFAULT_COLOR_SCALE,
  DEFAULT_MAP_OPTIONS,
  MAP_DESCRIPTIONS,
  MAP_TITLES,
  SIZE_PRESETS,
} from "./config.js";
export { interpolateColor, parseHex } from "./color.js";
export { getProvinceBBox, pathBBox } from "./bbox.js";
export type { BBox } from "./bbox.js";
export { attachZoom } from "./zoom.js";
export type { AttachZoomOptions, ZoomController, ZoomView } from "./zoom.js";
export { downloadMap, exportPNG, exportSVG } from "./export.js";
export type { DownloadOptions, ExportPNGOptions, ExportSVGOptions } from "./export.js";
export type {
  CapitalsConfig,
  CapitalsOption,
  ColorScale,
  LegendItem,
  LegendOptions,
  LegendPosition,
  MapMarker,
  MapOptions,
  MapSize,
  ZoomOptions,
} from "./types.js";

// Counter to ensure every map instance gets a unique CSS class
let mapInstanceCounter = 0;

/** Escapes special characters for safe inclusion in XML/SVG. */
export const escapeXml = (unsafe: string): string =>
  String(unsafe)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

const renderLegend = (m: MapModel): string => {
  const l = m.legend!;
  const dir = l.rtl ? ` direction="rtl"` : "";
  const out: string[] = [`<g class="afg-legend">`];
  out.push(
    `<rect class="afg-legend-bg" x="${l.x}" y="${l.y}" width="${l.width}" height="${l.height}" rx="6" fill="#ffffff" fill-opacity="0.9" stroke="#e2e8f0"/>`,
  );
  if (l.title) {
    out.push(`<text class="afg-legend-title" x="${l.titleX}" y="${l.titleY}"${dir}>${escapeXml(l.title)}</text>`);
  }
  const g = l.gradient;
  if (g) {
    out.push(
      `<rect class="afg-legend-bar" x="${g.x}" y="${g.y}" width="${g.width}" height="${g.height}" rx="2" fill="url(#${g.id})"/>`,
      `<text x="${g.x}" y="${g.labelY}" text-anchor="start">${escapeXml(g.leftLabel)}</text>`,
      `<text x="${g.x + g.width}" y="${g.labelY}" text-anchor="end">${escapeXml(g.rightLabel)}</text>`,
    );
  }
  for (const s of l.swatches) {
    out.push(
      `<rect class="afg-legend-swatch" x="${s.x}" y="${s.y}" width="${s.size}" height="${s.size}" rx="3" fill="${escapeXml(s.color)}" stroke="#94a3b8" stroke-width="0.5"/>`,
      `<text x="${s.labelX}" y="${s.labelY}"${dir}>${escapeXml(s.label)}</text>`,
    );
  }
  out.push(`</g>`);
  return out.join("");
};

/** Serialises a render model to an SVG string. */
export const renderModel = (m: MapModel): string => {
  const dir = m.rtl ? ` direction="rtl"` : "";
  const xmlLang = m.lang === "en" ? "en" : `${m.lang}-AF`;
  const out: string[] = [];
  out.push(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${m.viewBox}" width="${m.width}"` +
      (m.height ? ` height="${m.height}"` : "") +
      ` preserveAspectRatio="xMidYMid meet" class="${escapeXml(m.className)}" role="${m.keyboard ? "group" : "img"}"` +
      ` aria-labelledby="${m.titleId}" aria-describedby="${m.descId}" lang="${xmlLang}">`,
  );
  out.push(`<title id="${m.titleId}">${escapeXml(m.title)}</title>`);
  out.push(`<desc id="${m.descId}">${escapeXml(m.description)}</desc>`);
  out.push(`<style>${m.css}</style>`);
  if (m.legend?.gradient) {
    const g = m.legend.gradient;
    out.push(
      `<defs><linearGradient id="${g.id}" x1="0" y1="0" x2="1" y2="0">` +
        `<stop offset="0" stop-color="${escapeXml(g.left)}"/><stop offset="1" stop-color="${escapeXml(g.right)}"/>` +
        `</linearGradient></defs>`,
    );
  }
  out.push(`<g class="afg-viewport">`);
  out.push(
    `<g class="afg-provinces" stroke="${escapeXml(m.borders)}" stroke-width="${m.borderWidth}" stroke-linejoin="round">`,
  );
  for (const p of m.provinces) {
    out.push(
      `<path id="${escapeXml(p.id)}" class="afg-province${p.selected ? " afg-selected" : ""}" d="${p.d}" fill="${escapeXml(p.fill)}"` +
        ` data-code="${p.code}" data-name="${escapeXml(p.name)}" data-name-en="${escapeXml(p.nameEn)}" data-region="${p.region}"` +
        (p.value === undefined ? "" : ` data-value="${p.value}"`) +
        ` aria-label="${escapeXml(p.label)}"` +
        (m.keyboard ? ` tabindex="0" role="button" aria-pressed="${p.selected}"` : "") +
        `>` +
        (p.tooltip ? `<title>${escapeXml(p.tooltip)}</title>` : "") +
        `</path>`,
    );
  }
  out.push(`</g>`);
  if (m.labels.length) {
    out.push(`<g class="afg-labels">`);
    for (const l of m.labels) {
      out.push(`<text class="afg-label" x="${l.x}" y="${l.y}" data-code="${l.code}"${dir}>${escapeXml(l.text)}</text>`);
    }
    out.push(`</g>`);
  }
  if (m.capitals.length) {
    out.push(`<g class="afg-capitals">`);
    for (const c of m.capitals) {
      const name = escapeXml(c.name);
      out.push(
        `<g class="afg-capital map-capital" data-code="${c.code}" data-name="${name}" data-capital="true"` +
          (c.focusable ? ` tabindex="0" role="button" aria-label="${name}"` : "") +
          `><title>${name}</title>` +
          `<circle cx="${c.x}" cy="${c.y}" r="${c.r}" fill="${escapeXml(c.color)}" stroke="#ffffff" stroke-width="1.5"/></g>`,
      );
      if (m.capitalNames) {
        out.push(
          `<text class="afg-capital-name" x="${c.labelX}" y="${c.y}" data-code="${c.code}"${dir}>${name}</text>`,
        );
      }
    }
    out.push(`</g>`);
  }
  if (m.markers.length) {
    out.push(`<g class="afg-markers">`);
    for (const mk of m.markers) {
      const label = mk.label === undefined ? "" : escapeXml(mk.label);
      out.push(
        `<circle class="afg-marker" cx="${mk.x}" cy="${mk.y}" r="${mk.r}" fill="${escapeXml(mk.color)}" stroke="#ffffff" stroke-width="1.5"` +
          (mk.id === undefined ? "" : ` data-marker-id="${escapeXml(mk.id)}"`) +
          (label ? ` data-name="${label}"><title>${label}</title></circle>` : `/>`),
      );
    }
    out.push(`</g>`);
  }
  out.push(`</g>`); // .afg-viewport
  if (m.legend) out.push(renderLegend(m));
  if (m.zoom?.buttons.length) {
    out.push(`<g class="afg-zoom-controls">`);
    for (const b of m.zoom.buttons) {
      const label = escapeXml(b.label);
      out.push(
        `<g class="afg-zoom-btn" data-zoom="${b.action}" role="button" tabindex="0" aria-label="${label}"><title>${label}</title>` +
          `<rect x="${b.x}" y="${b.y}" width="${b.size}" height="${b.size}" rx="6"/><path d="${zoomIconPath(b)}"/></g>`,
      );
    }
    out.push(`</g>`);
  }
  out.push(`</svg>`);
  return out.join("");
};

/**
 * Generates a fully-formed SVG string of Afghanistan's 34 provinces.
 *
 * @remarks
 * - The returned string is safe to inject with `innerHTML` /
 *   `dangerouslySetInnerHTML`. Every province `<path>` has `id` and
 *   `data-code` (ISO 3166-2:AF, e.g. `AF-KAB`), `data-name` (in `lang`),
 *   `data-name-en`, `data-region` and, when `values` is set, `data-value`,
 *   so click handlers can read the selected province without extra wiring.
 * - Capital markers expose `data-capital="true"` alongside `data-code` / `data-name`.
 *
 * @example
 * // Basic map with tooltips
 * const svg = createMap({ background: "#e6f3ff", borders: "#2c3e50" });
 *
 * @example
 * // Choropleth with Dari labels
 * const svg = createMap({
 *   lang: "fa",
 *   showLabels: true,
 *   values: { "AF-KAB": 5.2, "AF-HER": 2.1, "AF-KAN": 1.4 },
 *   colorScale: { from: "#fef3c7", to: "#b45309" },
 * });
 */
export const createMap = (options: MapOptions = {}): string =>
  renderModel(buildMapModel(options, String(++mapInstanceCounter)));

/** Event handler signature used by `mountMap`. */
export type ProvinceEventHandler = (province: Province, event: Event, element: SVGPathElement) => void;

/**
 * Options for `mountMap`: everything `createMap` takes, plus event handlers.
 * With `keyboard` on (the default), Enter / Space on a focused province call
 * `onClick` (the event is then a `KeyboardEvent`), and capital markers become
 * focusable when `onCapitalClick` is set.
 */
export interface MountOptions extends MapOptions {
  /** Called when a province is clicked, or activated with Enter / Space. */
  onClick?: ProvinceEventHandler;
  onHover?: ProvinceEventHandler;
  onLeave?: ProvinceEventHandler;
  /** Called when a capital marker is clicked, or activated with Enter / Space. */
  onCapitalClick?: (province: Province, event: Event) => void;
  /** Called whenever the zoom / pan changes (with `zoom` on). */
  onZoom?: (view: { k: number; x: number; y: number }) => void;
}

/** A map mounted into the DOM by `mountMap`. */
export interface MountedMap {
  /** The `<svg>` element. */
  readonly svg: SVGSVGElement | null;
  /** Re-renders with new options merged over the current ones. */
  update(options: MountOptions): void;
  /** Returns the `<path>` element of a province. */
  getElement(code: ProvinceCode): SVGPathElement | null;
  /** Zoom controls (`zoomIn`, `zoomOut`, `reset`, `zoomTo`…), or `null` when `zoom` is off. */
  readonly zoom: ZoomController | null;
  /** Removes the map and its listeners. */
  destroy(): void;
}

/**
 * Renders the map into a container element and wires click / hover / keyboard
 * handlers with a single delegated listener per event type. Keyboard focus
 * stays on the same province across `update()`. Browser only.
 *
 * @example
 * const map = mountMap(document.getElementById("map")!, {
 *   showLabels: true,
 *   onClick: (p) => map.update({ selected: p.code }),
 * });
 */
export const mountMap = (container: Element, options: MountOptions = {}): MountedMap => {
  let current: MountOptions = { ...options };
  let lastHovered: SVGPathElement | null = null;
  let zoomCtl: ZoomController | null = null;

  const provinceFrom = (target: EventTarget | null) => {
    const el = (target as Element | null)?.closest?.("path[data-code]") as SVGPathElement | null;
    const province = el ? getProvince(el.getAttribute("data-code") ?? "") : undefined;
    return el && province && container.contains(el) ? { el, province } : undefined;
  };

  const onClick = (e: Event) => {
    const cap = (e.target as Element | null)?.closest?.("[data-capital]");
    if (cap && current.onCapitalClick) {
      const p = getProvince(cap.getAttribute("data-code") ?? "");
      if (p) current.onCapitalClick(p, e);
      return;
    }
    const hit = provinceFrom(e.target);
    if (hit) current.onClick?.(hit.province, e, hit.el);
  };
  const onKeyDown = (e: Event) => {
    if (current.keyboard === false) return;
    const ke = e as KeyboardEvent;
    if ((ke.key !== "Enter" && ke.key !== " " && ke.key !== "Spacebar") || ke.repeat) return;
    const target = e.target as Element | null;
    if (!target || !container.contains(target)) return;
    if (target.hasAttribute("data-capital")) {
      const p = getProvince(target.getAttribute("data-code") ?? "");
      if (p && current.onCapitalClick) {
        e.preventDefault();
        current.onCapitalClick(p, e);
      }
      return;
    }
    const hit = provinceFrom(target);
    if (hit && hit.el === target) {
      e.preventDefault(); // keep Space from scrolling the page
      current.onClick?.(hit.province, e, hit.el);
    }
  };
  const onOver = (e: Event) => {
    const hit = provinceFrom(e.target);
    if (!hit || hit.el === lastHovered) return;
    if (lastHovered) {
      const prev = getProvince(lastHovered.getAttribute("data-code") ?? "");
      if (prev) current.onLeave?.(prev, e, lastHovered);
    }
    lastHovered = hit.el;
    current.onHover?.(hit.province, e, hit.el);
  };
  const onOut = (e: Event) => {
    const related = (e as MouseEvent).relatedTarget as Node | null;
    if (!lastHovered || (related && lastHovered.contains(related))) return;
    if (related && provinceFrom(related)) return; // onOver handles the switch
    const prev = getProvince(lastHovered.getAttribute("data-code") ?? "");
    const el = lastHovered;
    lastHovered = null;
    if (prev) current.onLeave?.(prev, e, el);
  };

  const render = () => {
    // Remember which province / capital had focus so keyboard users keep
    // their place when a handler re-renders the map (e.g. to select it).
    const active = container.ownerDocument?.activeElement ?? null;
    let refocus: string | null = null;
    if (active && active !== container && container.contains(active)) {
      const code = active.getAttribute("data-code");
      if (code) refocus = `${active.hasAttribute("data-capital") ? "[data-capital]" : "path"}[data-code="${code}"]`;
    }
    container.innerHTML = renderModel(
      buildMapModel(current, String(++mapInstanceCounter), { interactiveCapitals: Boolean(current.onCapitalClick) }),
    );
    lastHovered = null;
    // Keep the zoom / pan across re-renders.
    const view = zoomCtl?.getView();
    zoomCtl?.destroy();
    zoomCtl = null;
    const svg = container.querySelector("svg");
    if (current.zoom && svg) {
      zoomCtl = attachZoom(
        svg,
        { ...(current.zoom === true ? {} : current.zoom), ...(current.onZoom ? { onZoom: current.onZoom } : {}) },
        view,
      );
    }
    if (refocus) (container.querySelector(refocus) as SVGElement | null)?.focus?.();
  };
  render();
  container.addEventListener("click", onClick);
  container.addEventListener("mouseover", onOver);
  container.addEventListener("mouseout", onOut);
  container.addEventListener("keydown", onKeyDown);

  return {
    get svg() {
      return container.querySelector("svg");
    },
    update(next) {
      current = { ...current, ...next };
      render();
    },
    get zoom() {
      return zoomCtl;
    },
    getElement(code) {
      return container.querySelector(`path[data-code="${code}"]`) as SVGPathElement | null;
    },
    destroy() {
      zoomCtl?.destroy();
      zoomCtl = null;
      container.removeEventListener("click", onClick);
      container.removeEventListener("mouseover", onOver);
      container.removeEventListener("mouseout", onOut);
      container.removeEventListener("keydown", onKeyDown);
      container.innerHTML = "";
    },
  };
};

export default createMap;
