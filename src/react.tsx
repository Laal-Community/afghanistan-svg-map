/**
 * afghanistan-svg-map/react
 *
 * A React component that renders the map as real SVG elements (no
 * `dangerouslySetInnerHTML`), with typed click / hover callbacks.
 * React is an optional peer dependency (>= 16.8); hooks only.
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
  /** Called when a province is clicked. */
  onProvinceClick?: (province: Province, event: React.MouseEvent<SVGPathElement>) => void;
  /** Called when the pointer enters a province. */
  onProvinceHover?: (province: Province, event: React.MouseEvent<SVGPathElement>) => void;
  /** Called when the pointer leaves a province. */
  onProvinceLeave?: (province: Province, event: React.MouseEvent<SVGPathElement>) => void;
  /** Called when a capital marker is clicked. */
  onCapitalClick?: (province: Province, event: React.MouseEvent<SVGGElement>) => void;
  /** Inline style for the `<svg>` element. */
  style?: React.CSSProperties;
}

let fallbackCounter = 0;
const useStableId = (): string => {
  const useId = (React as unknown as { useId?: () => string }).useId;
  if (useId) return useId();
  // React < 18: fall back to a per-instance counter.
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const ref = React.useRef<string | null>(null);
  if (ref.current === null) ref.current = `r${++fallbackCounter}`;
  return ref.current;
};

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
  const m = buildMapModel(options, id);
  const h = React.createElement;
  const dir = m.rtl ? "rtl" : undefined;

  const handler =
    (cb: AfghanistanMapProps["onProvinceClick"]) =>
    (e: React.MouseEvent<SVGPathElement>) => {
      if (!cb) return;
      const p = getProvince(e.currentTarget.getAttribute("data-code") ?? "");
      if (p) cb(p, e);
    };

  return h(
    "svg",
    {
      xmlns: "http://www.w3.org/2000/svg",
      viewBox: m.viewBox,
      width: m.width,
      height: m.height,
      preserveAspectRatio: "xMidYMid meet",
      className: m.className,
      role: "img",
      "aria-label": m.title,
      lang: m.lang === "en" ? "en" : `${m.lang}-AF`,
      style,
    },
    h("title", null, m.title),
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
            "aria-selected": p.selected ? true : undefined,
            onClick: onProvinceClick ? handler(onProvinceClick) : undefined,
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
          m.labels.map((l) => h("text", { key: l.code, className: "afg-label", x: l.x, y: l.y, "data-code": l.code, direction: dir }, l.text)),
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
                  onClick: onCapitalClick
                    ? (e: React.MouseEvent<SVGGElement>) => {
                        const p = getProvince(c.code);
                        if (p) onCapitalClick(p, e);
                      }
                    : undefined,
                },
                h("title", null, c.name),
                h("circle", { cx: c.x, cy: c.y, r: c.r, fill: c.color, stroke: "#ffffff", strokeWidth: 1.5 }),
              ),
              m.capitalNames
                ? h("text", { className: "afg-capital-name", x: c.labelX, y: c.y, "data-code": c.code, direction: dir }, c.name)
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
