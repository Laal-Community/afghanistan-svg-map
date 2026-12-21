# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-12-21

### 🎉 First preview release

### 🌍 Added

- **All 34 provinces of Afghanistan** as SVG paths, identified by their ISO 3166-2:AF codes (`AF-KAB`, `AF-HER`, …). Geometry from Natural Earth 1:10m admin-1 (public domain), simplified with topology preserved and projected with a Lambert Conformal Conic projection.
- **`createMap(options)`**: returns an SVG string; options mirror [`svg-world-maps`](https://github.com/homayounmmdy/svg-world-maps) (`background`, `borders`, `hoverColor`, `size`, `showLabels`, `showTooltip`, `capitals`).
- **Choropleth colouring** with `values` + `colorScale` (linear hex scale or a function), `fills`, `noDataColor`, and `selected` / `selectedColor`.
- **Dari and Pashto** names for provinces, capitals and regions; `lang: "en" | "fa" | "ps"` for labels, tooltips and `data-name`, with RTL text direction.
- **Capital markers** (with optional names) and **custom markers** by longitude / latitude; `projectLonLat()` to place your own.
- **`mountMap()`** vanilla helper with delegated click / hover / leave handlers.
- **`<AfghanistanMap />`** React component in `afghanistan-svg-map/react`.
- **`afghanistan-svg-map/data`** entry: `PROVINCES`, `REGIONS`, `GEOMETRY`, lookups (`getProvince`, `findProvince`), and `AFGHANISTAN` in svg-world-maps' `MapData` shape.
- **Keyboard accessibility** (`keyboard`, default `true`): every province is a focusable `role="button"` with a localized `aria-label` and `aria-pressed` for the selection; a `:focus-visible` ring (`focusColor`); Enter / Space trigger `mountMap`'s `onClick` and the React `onProvinceClick` (capital markers too, when a capital handler is set). The `<svg>` is a labelled `role="group"` with `<title>` + `<desc>` (`title`, `description`); `keyboard: false` gives a static `role="img"` map. `mountMap` keeps focus across `update()`.
- React entry is SSR-safe (no `window` / `document` during render) and ships with a `"use client"` directive for React Server Components / the Next.js App Router.
- ESM + CommonJS builds with TypeScript types; Jest tests with coverage thresholds; pack smoke test; size-limit budgets per entry point; a Next.js App Router SSR check (`examples/nextjs`, `npm run ssr:next`); ESLint + Prettier; CI on Node 18 / 20 / 22.
