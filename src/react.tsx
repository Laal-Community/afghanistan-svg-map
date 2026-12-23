"use client";
/**
 * @laal/afghanistan-svg-map/react
 *
 * A React component that renders the map as real SVG elements (no
 * `dangerouslySetInnerHTML`), with typed click / hover / keyboard callbacks.
 * React is an optional peer dependency (>= 16.8); hooks only. Rendering never
 * touches `window` / `document`, so it is safe for SSR; the module is marked
 * "use client" so React Server Components treat it as a client component.
 */
import * as React from "react";
import { getProvince } from "./data/index.js";
import type { Province } from "./data/provinces.js";
import { buildMapModel, zoomIconPath } from "./model.js";
import type { MapModel } from "./model.js";
import type { MapOptions } from "./types.js";
import { attachZoom } from "./zoom.js";
import type { ZoomController, ZoomView } from "./zoom.js";

export type { MapOptions, LegendOptions, ZoomOptions } from "./types.js";
export type { ZoomController, ZoomView } from "./zoom.js";
export type { Province, ProvinceCode, Lang } from "./data/provinces.js";

/** Props of `<AfghanistanMap />`: every `createMap` option plus callbacks. */
export interface AfghanistanMapProps extends MapOptions {
  /**
   * Called when a province is clicked, or activated with Enter / Space while
   * focused (when `keyboard` is on, the default).
   */
  onProvinceClick?: (
    province: Province,
    event: React.MouseEvent<SVGPathElement> | React.KeyboardEvent<SVGPathElement>,
  ) => void;
  /** Called when the pointer enters a province. */
  onProvinceHover?: (province: Province, event: React.MouseEvent<SVGPathElement>) => void;
  /** Called when the pointer leaves a province. */
  onProvinceLeave?: (province: Province, event: React.MouseEvent<SVGPathElement>) => void;
  /**
   * Called when a capital marker is clicked. With `keyboard` on, capital
   * markers become focusable and Enter / Space call it too.
   */
  onCapitalClick?: (
    province: Province,
    event: React.MouseEvent<SVGGElement> | React.KeyboardEvent<SVGGElement>,
  ) => void;
  /** Inline style for the `<svg>` element. */
  style?: React.CSSProperties;
  /** Called whenever the zoom / pan changes (with `zoom` on). */
  onZoom?: (view: ZoomView) => void;
  /** Receives the zoom controls (`zoomIn`, `zoomOut`, `reset`, `zoomTo`…) with `zoom` on, and `null` otherwise. */
  zoomRef?: React.MutableRefObject<ZoomController | null> | ((zoom: ZoomController | null) => void);
  /** Receives the `<svg>` element, e.g. for `exportPNG` / `downloadMap`. */
  svgRef?: React.MutableRefObject<SVGSVGElement | null> | ((svg: SVGSVGElement | null) => void);
}

const setRef = <T,>(ref: React.MutableRefObject<T | null> | ((v: T | null) => void) | undefined, value: T | null) => {
  if (typeof ref === "function") ref(value);
  else if (ref) ref.current = value;
};

const legendElements = (m: MapModel, h: typeof React.createElement) => {
  const l = m.legend;
  if (!l) return null;
  const dir = l.rtl ? "rtl" : undefined;
  const g = l.gradient;
  return h(
    "g",
    { className: "afg-legend" },
    h("rect", {
      className: "afg-legend-bg",
      x: l.x,
      y: l.y,
      width: l.width,
      height: l.height,
      rx: 6,
      fill: "#ffffff",
      fillOpacity: 0.9,
      stroke: "#e2e8f0",
    }),
    l.title ? h("text", { className: "afg-legend-title", x: l.titleX, y: l.titleY, direction: dir }, l.title) : null,
    g
      ? h(
          React.Fragment,
          null,
          h("rect", {
            className: "afg-legend-bar",
            x: g.x,
            y: g.y,
            width: g.width,
            height: g.height,
            rx: 2,
            fill: `url(#${g.id})`,
          }),
          h("text", { x: g.x, y: g.labelY, textAnchor: "start" }, g.leftLabel),
          h("text", { x: g.x + g.width, y: g.labelY, textAnchor: "end" }, g.rightLabel),
        )
      : null,
    l.swatches.map((sw, i) =>
      h(
        React.Fragment,
        { key: i },
        h("rect", {
          className: "afg-legend-swatch",
          x: sw.x,
          y: sw.y,
          width: sw.size,
          height: sw.size,
          rx: 3,
          fill: sw.color,
          stroke: "#94a3b8",
          strokeWidth: 0.5,
        }),
        h("text", { x: sw.labelX, y: sw.labelY, direction: dir }, sw.label),
      ),
    ),
  );
};

/** Enter or Space, ignoring auto-repeat. */
const isActivationKey = (e: React.KeyboardEvent): boolean =>
  (e.key === "Enter" || e.key === " " || e.key === "Spacebar") && !e.repeat;

let fallbackCounter = 0;
/** React < 18 has no `useId`: fall back to a per-instance counter. */
const useFallbackId = (): string => React.useState(() => `r${++fallbackCounter}`)[0];
// Picked once per React version, so the hook call order never changes.
const useStableId: () => string = (React as unknown as { useId?: () => string }).useId ?? useFallbackId;

/**
 * Interactive SVG map of Afghanistan's 34 provinces.
 *
 * @example
 * <AfghanistanMap
 *   lang="fa"
 *   showLabels
 *   values={{ "AF-KAB": 10, "AF-HER": 6 }}
 *   onProvinceClick={(p) => setSelected(p.code)}
 *   selected={selected}
 * />
 */
export const AfghanistanMap = (props: AfghanistanMapProps): React.ReactElement => {
  const {
    onProvinceClick,
    onProvinceHover,
    onProvinceLeave,
    onCapitalClick,
    style,
    onZoom,
    zoomRef,
    svgRef,
    ...options
  } = props;
  const id = useStableId().replace(/[^a-zA-Z0-9_-]/g, "");
  const m = buildMapModel(options, id, { interactiveCapitals: Boolean(onCapitalClick) });

  // Zoom is attached after mount (browser only), so server rendering is unaffected.
  const svgEl = React.useRef<SVGSVGElement | null>(null);
  const lastView = React.useRef<ZoomView | undefined>(undefined);
  const onZoomRef = React.useRef(onZoom);
  const zoomRefRef = React.useRef(zoomRef);
  const svgRefRef = React.useRef(svgRef);
  // Keep the latest callbacks without re-attaching zoom on every render.
  React.useEffect(() => {
    onZoomRef.current = onZoom;
    zoomRefRef.current = zoomRef;
    svgRefRef.current = svgRef;
  });
  const zoomKey = options.zoom ? JSON.stringify(options.zoom === true ? {} : options.zoom) : "";
  React.useEffect(() => {
    const svg = svgEl.current;
    if (!zoomKey || !svg) {
      setRef(zoomRefRef.current, null);
      return undefined;
    }
    const ctl = attachZoom(
      svg,
      { ...(JSON.parse(zoomKey) as object), onZoom: (v: ZoomView) => onZoomRef.current?.(v) },
      lastView.current,
    );
    setRef(zoomRefRef.current, ctl);
    return () => {
      lastView.current = ctl.getView();
      ctl.destroy();
      setRef(zoomRefRef.current, null);
    };
  }, [zoomKey]);
  const attachSvg = React.useCallback((el: SVGSVGElement | null) => {
    svgEl.current = el;
    setRef(svgRefRef.current, el);
  }, []);
  const h = React.createElement;
  const dir = m.rtl ? "rtl" : undefined;

  const handler =
    (cb: (province: Province, event: React.MouseEvent<SVGPathElement>) => void) =>
    (e: React.MouseEvent<SVGPathElement>) => {
      const p = getProvince(e.currentTarget.getAttribute("data-code") ?? "");
      if (p) cb(p, e);
    };
  const onProvinceKeyDown =
    m.keyboard && onProvinceClick
      ? (e: React.KeyboardEvent<SVGPathElement>) => {
          if (!isActivationKey(e)) return;
          e.preventDefault(); // keep Space from scrolling the page
          const p = getProvince(e.currentTarget.getAttribute("data-code") ?? "");
          if (p) onProvinceClick(p, e);
        }
      : undefined;

  return h(
    "svg",
    {
      xmlns: "http://www.w3.org/2000/svg",
      viewBox: m.viewBox,
      width: m.width,
      height: m.height,
      preserveAspectRatio: "xMidYMid meet",
      className: m.className,
      role: m.keyboard ? "group" : "img",
      "aria-labelledby": m.titleId,
      "aria-describedby": m.descId,
      lang: m.lang === "en" ? "en" : `${m.lang}-AF`,
      style,
      ref: attachSvg,
    },
    h("title", { id: m.titleId }, m.title),
    h("desc", { id: m.descId }, m.description),
    h("style", null, m.css),
    m.legend?.gradient
      ? h(
          "defs",
          null,
          h(
            "linearGradient",
            { id: m.legend.gradient.id, x1: 0, y1: 0, x2: 1, y2: 0 },
            h("stop", { offset: 0, stopColor: m.legend.gradient.left }),
            h("stop", { offset: 1, stopColor: m.legend.gradient.right }),
          ),
        )
      : null,
    h(
      "g",
      { className: "afg-viewport" },
      h(
        "g",
        { className: "afg-provinces", stroke: m.borders, strokeWidth: m.borderWidth, strokeLinejoin: "round" },
        m.provinces.map((p) =>
          h(
            "path",
            {
              key: p.code,
              id: p.id,
              className: p.selected ? "afg-province afg-selected" : "afg-province",
              d: p.d,
              fill: p.fill,
              "data-code": p.code,
              "data-name": p.name,
              "data-name-en": p.nameEn,
              "data-region": p.region,
              "data-value": p.value,
              "aria-label": p.label,
              tabIndex: m.keyboard ? 0 : undefined,
              role: m.keyboard ? "button" : undefined,
              "aria-pressed": m.keyboard ? p.selected : undefined,
              onClick: onProvinceClick ? handler(onProvinceClick) : undefined,
              onKeyDown: onProvinceKeyDown,
              onMouseEnter: onProvinceHover ? handler(onProvinceHover) : undefined,
              onMouseLeave: onProvinceLeave ? handler(onProvinceLeave) : undefined,
            },
            p.tooltip ? h("title", null, p.tooltip) : null,
          ),
        ),
      ),
      m.labels.length
        ? h(
            "g",
            { className: "afg-labels" },
            m.labels.map((l) =>
              h(
                "text",
                { key: l.code, className: "afg-label", x: l.x, y: l.y, "data-code": l.code, direction: dir },
                l.text,
              ),
            ),
          )
        : null,
      m.capitals.length
        ? h(
            "g",
            { className: "afg-capitals" },
            m.capitals.map((c) =>
              h(
                React.Fragment,
                { key: c.code },
                h(
                  "g",
                  {
                    className: "afg-capital map-capital",
                    "data-code": c.code,
                    "data-name": c.name,
                    "data-capital": "true",
                    tabIndex: c.focusable ? 0 : undefined,
                    role: c.focusable ? "button" : undefined,
                    "aria-label": c.focusable ? c.name : undefined,
                    onClick: onCapitalClick
                      ? (e: React.MouseEvent<SVGGElement>) => {
                          const p = getProvince(c.code);
                          if (p) onCapitalClick(p, e);
                        }
                      : undefined,
                    onKeyDown:
                      c.focusable && onCapitalClick
                        ? (e: React.KeyboardEvent<SVGGElement>) => {
                            if (!isActivationKey(e)) return;
                            e.preventDefault();
                            const p = getProvince(c.code);
                            if (p) onCapitalClick(p, e);
                          }
                        : undefined,
                  },
                  h("title", null, c.name),
                  h("circle", { cx: c.x, cy: c.y, r: c.r, fill: c.color, stroke: "#ffffff", strokeWidth: 1.5 }),
                ),
                m.capitalNames
                  ? h(
                      "text",
                      { className: "afg-capital-name", x: c.labelX, y: c.y, "data-code": c.code, direction: dir },
                      c.name,
                    )
                  : null,
              ),
            ),
          )
        : null,
      m.markers.length
        ? h(
            "g",
            { className: "afg-markers" },
            m.markers.map((mk, i) =>
              h(
                "circle",
                {
                  key: mk.id ?? i,
                  className: "afg-marker",
                  cx: mk.x,
                  cy: mk.y,
                  r: mk.r,
                  fill: mk.color,
                  stroke: "#ffffff",
                  strokeWidth: 1.5,
                  "data-marker-id": mk.id,
                  "data-name": mk.label,
                },
                mk.label ? h("title", null, mk.label) : null,
              ),
            ),
          )
        : null,
    ),
    legendElements(m, h),
    m.zoom?.buttons.length
      ? h(
          "g",
          { className: "afg-zoom-controls" },
          m.zoom.buttons.map((b) =>
            h(
              "g",
              {
                key: b.action,
                className: "afg-zoom-btn",
                "data-zoom": b.action,
                role: "button",
                tabIndex: 0,
                "aria-label": b.label,
              },
              h("title", null, b.label),
              h("rect", { x: b.x, y: b.y, width: b.size, height: b.size, rx: 6 }),
              h("path", { d: zoomIconPath(b) }),
            ),
          ),
        )
      : null,
  );
};

export default AfghanistanMap;
