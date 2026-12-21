"use client";
/**
 * afghanistan-svg-map/react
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
import { buildMapModel } from "./model.js";
import type { MapOptions } from "./types.js";

export type { MapOptions } from "./types.js";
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
}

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
  const { onProvinceClick, onProvinceHover, onProvinceLeave, onCapitalClick, style, ...options } = props;
  const id = useStableId().replace(/[^a-zA-Z0-9_-]/g, "");
  const m = buildMapModel(options, id, { interactiveCapitals: Boolean(onCapitalClick) });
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
    },
    h("title", { id: m.titleId }, m.title),
    h("desc", { id: m.descId }, m.description),
    h("style", null, m.css),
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
  );
};

export default AfghanistanMap;
