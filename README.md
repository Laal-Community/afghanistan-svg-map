<p align="center">
  <b>🇬🇧 English</b> · <a href="./README.fa.md">دری</a> · <a href="./README.ps.md">پښتو</a> · <a href="https://laal-community.github.io/afghanistan-svg-map/">📘 Docs</a>
</p>

<p align="center"><a href="https://github.com/Laal-Community"><img src="./site/laal-logo.webp" height="96" alt="Laal Community"></a></p>

# @laal/afghanistan-svg-map

[![npm version](https://img.shields.io/npm/v/@laal/afghanistan-svg-map.svg)](https://www.npmjs.com/package/@laal/afghanistan-svg-map)
[![CI](https://github.com/Laal-Community/afghanistan-svg-map/actions/workflows/ci.yml/badge.svg)](https://github.com/Laal-Community/afghanistan-svg-map/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![npm downloads](https://img.shields.io/npm/dt/@laal/afghanistan-svg-map.svg)](https://www.npmjs.com/package/@laal/afghanistan-svg-map)

Simple, lightweight, and interactive SVG map of **Afghanistan's 34 provinces** for modern JavaScript, TypeScript and React projects.

<img width="1400" alt="@laal/afghanistan-svg-map preview: the 34 provinces of Afghanistan with labels and capital markers" src="https://raw.githubusercontent.com/Laal-Community/afghanistan-svg-map/main/docs/preview.png" />

> 📘 **[Docs & live demo](https://laal-community.github.io/afghanistan-svg-map/)** · 💬 [Issues](https://github.com/Laal-Community/afghanistan-svg-map/issues)
> 🌍 Need other countries too? See [svg-world-maps](https://github.com/homayounmmdy/svg-world-maps), this package's big sibling.

---

## ✨ Features

- 🗺️ **All 34 provinces** as SVG paths with stable ids: their **ISO 3166-2:AF codes** (`AF-KAB`, `AF-HER`, `AF-KAN` …).
- 🌐 **English, Dari and Pashto** names for every province and capital, with **RTL-ready** labels and tooltips.
- ⚡ **Zero dependencies**: one function returns an SVG string. Works with React, Next.js, Vue, Svelte, Angular or vanilla JS.
- ⚛️ **React component** (`@laal/afghanistan-svg-map/react`) rendering real SVG elements with typed click / hover callbacks.
- 🖱️ **Interactive**: hover colour, native tooltips, labels, `data-*` attributes for click handling, and a tiny `mountMap()` helper for vanilla JS.
- ♿ **Keyboard accessible**: every province is a focusable button with its name in your language; Enter / Space select it, with a visible focus ring.
- 📊 **Choropleth colouring**: pass `values` and a colour scale, or fixed `fills` per province.
- 🧭 **Legend**: a gradient bar, equal classes or your own swatches, drawn inside the SVG (works on the server too), RTL-aware.
- 🔍 **Zoom & pan**: mouse wheel, drag, pinch, keyboard and on-map +, − and reset buttons; `zoomTo("AF-KAB")` fits any province. Borders and labels keep their size while zoomed.
- 🖼️ **Export**: download the map as **PNG** or a standalone **SVG** file with one call.
- 🏛️ **Capital markers** and **custom markers by longitude / latitude**.
- 📦 **ESM + CommonJS**, full **TypeScript** types, tree-shakeable, ~21 KB of geometry.
- 🧩 **Data-only entry** (`@laal/afghanistan-svg-map/data`) with province metadata, geometry and the projection, also compatible with `svg-world-maps`' `registerMapData`.
- 🔓 **Openly licensed data**: Natural Earth (public domain) boundaries and Wikidata (CC0) names.

---

## 🚀 Installation

```bash
npm install @laal/afghanistan-svg-map
# or
yarn add @laal/afghanistan-svg-map
# or
pnpm add @laal/afghanistan-svg-map
```

---

## ⚡ Quick Start

### Vanilla JavaScript

```javascript
import { createMap } from "@laal/afghanistan-svg-map";

const container = document.getElementById("map-container");
container.innerHTML = createMap({
  background: "#f8fafc",
  borders: "#94a3b8",
  hoverColor: "#3b82f6",
  showTooltip: true,
  showLabels: true,
});

// Easy click handling via data attributes
const onSelect = (e) => {
  const path = e.target.closest("path[data-code]");
  if (!path) return;
  console.log(`Selected: ${path.dataset.name} (${path.dataset.code})`); // "Herat (AF-HER)"
};
container.addEventListener("click", onSelect);
// Provinces are focusable buttons: let keyboard users select them too
container.addEventListener("keydown", (e) => {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    onSelect(e);
  }
});
```

Or let `mountMap` wire the events and re-render for you:

```javascript
import { mountMap } from "@laal/afghanistan-svg-map";

const map = mountMap(document.getElementById("map-container"), {
  showLabels: true,
  onClick: (province) => map.update({ selected: province.code }),
  onHover: (province) => console.log(province.name.en, province.capital.name.en),
});
// map.update({...}) · map.getElement("AF-KAB") · map.destroy()
```

### React / Next.js

```tsx
import { useState } from "react";
import { AfghanistanMap } from "@laal/afghanistan-svg-map/react";
import type { ProvinceCode } from "@laal/afghanistan-svg-map";

export default function App() {
  const [selected, setSelected] = useState<ProvinceCode>();
  return (
    <AfghanistanMap size="responsive" showLabels selected={selected} onProvinceClick={(p) => setSelected(p.code)} />
  );
}
```

The component renders on the server (it never touches `window` / `document`) and its module starts with `"use client"`, so in the Next.js App Router you can render it from a Server Component; pass event handlers from a Client Component. CI builds a Next.js app with it on every push.

`createMap` also works with React through `dangerouslySetInnerHTML`, exactly like `svg-world-maps`:

```jsx
<div dangerouslySetInnerHTML={{ __html: createMap({ size: "md" }) }} />
```

---

## 📊 Choropleth (colour by value)

```javascript
createMap({
  values: { "AF-KAB": 5.2, "AF-HER": 2.1, "AF-KAN": 1.4, "AF-BAL": 1.5 },
  colorScale: { from: "#fef3c7", to: "#b45309" }, // hex colours; min/max default to your data
  noDataColor: "#e5e7eb",
});
// Tooltips become "Kabul: 5.2" and each path gets data-value="5.2".
```

Need full control? Pass a function: `colorScale: (value, province) => value > 3 ? "crimson" : "steelblue"`.
Fixed colours per province go in `fills: { "AF-PAN": "#22c55e" }` (they win over `values`; `selected` wins over both).

### Legend

```javascript
createMap({
  values: { "AF-KAB": 5.2, "AF-HER": 2.1, "AF-KAN": 1.4 },
  legend: { title: "Population (millions)" }, // or simply legend: true
});
```

- With `values`, the legend is a gradient bar from the lowest to the highest value; `steps: 4` shows four equal classes instead.
- Provinces without a value get a **No data** swatch (`noData: false` hides it, a string renames it). In Dari / Pashto it reads «بدون داده» / «معلومات نشته», and the low end of the bar is on the right.
- For `fills` or a function `colorScale`, list your own rows: `legend: { items: [{ color: "#16a34a", label: "Open" }, { color: "#dc2626", label: "Closed" }] }`.
- `position`: `"bottom-right"` (default, the empty corner of the map), `"bottom-left"`, `"top-left"` or `"top-right"`. `format: (v) => v.toFixed(1)` formats the numbers.

## 🔍 Zoom & pan

```javascript
import { mountMap } from "@laal/afghanistan-svg-map";

const map = mountMap(document.getElementById("map"), {
  zoom: true, // or { min: 1, max: 8, step: 1.5, wheel: true, controls: true, controlsPosition: "top-left" }
  onClick: (p) => map.zoom.zoomTo(p.code), // click a province to fly to it
});
map.zoom.zoomIn(); // zoomOut(), reset(), zoomTo(["AF-KAB", "AF-PAR"]), setView({ k, x, y }), getView()
```

- **Mouse wheel / trackpad** zooms around the pointer (`wheel: false` turns it off, e.g. on long pages), **drag** pans, **two fingers** pinch on touch screens.
- **Keyboard**: with focus inside the map, `+` / `−` zoom, `0` resets and the arrow keys pan. The on-map buttons are focusable and labelled in `lang`.
- A drag never selects the province it ends on. Borders, labels and the focus ring keep their on-screen size while zoomed; the legend and the buttons stay put.
- In React: `<AfghanistanMap zoom zoomRef={zoomRef} onZoom={(v) => …} />`, then `zoomRef.current?.zoomTo("AF-HER")`. Zoom is attached after mount, so SSR output is unchanged.
- For an SVG you inserted yourself with `createMap({ zoom: true })`, call `attachZoom(svgElement, options)`.

## 🖼️ Export to PNG or SVG

```javascript
import { downloadMap, exportPNG, exportSVG } from "@laal/afghanistan-svg-map";

await downloadMap(map.svg, { format: "png", scale: 2, background: "#ffffff", filename: "afghanistan" });
const blob = await exportPNG(map.svg, { width: 1600 }); // a PNG Blob, e.g. for upload
const file = exportSVG(createMap({ values }), { keepZoom: false }); // a standalone .svg string (works in Node too)
```

The zoom buttons are left out of every export; `keepZoom: false` exports the whole country instead of the current view. Fonts are not embedded in a PNG, so load the font you use for Dari / Pashto labels (e.g. Vazirmatn) on the page first. In React, get the element with `svgRef`.

## 🌐 Dari & Pashto (RTL)

```javascript
createMap({ lang: "fa", showLabels: true }); // Dari: «کابل»، «هرات»، «قندهار»
createMap({ lang: "ps", showLabels: true, capitals: { showNames: true } }); // Pashto: «کندهار»، «ننګرهار»
```

With `lang: "fa"` or `"ps"`, labels, tooltips and `data-name` use that language, text gets `direction="rtl"`, and the `<svg>` gets `lang="fa-AF"` / `"ps-AF"`. Labels default to a font stack with Arabic-script support (`Vazirmatn, Noto Naskh Arabic, Tahoma …`); set `fontFamily` to use your own. `data-name-en` always holds the English name.

## ♿ Accessibility & keyboard

By default (`keyboard: true`) every province is a keyboard-focusable button:

- `tabindex="0"`, `role="button"` and an `aria-label` with the province name in `lang` (plus its value, e.g. `"Kabul: 5.2"`), and `aria-pressed` reflecting `selected`.
- The `<svg>` is a `role="group"` labelled by its `<title>` and described by its `<desc>` (`title` / `description` options, localized by default).
- A `:focus-visible` ring (`focusColor`, default `#f59e0b`) and the hover colour show which province has focus.
- **Enter** and **Space** run `onClick` in `mountMap` and `onProvinceClick` in `<AfghanistanMap />` (the event is then a keyboard event). `mountMap` keeps focus on the province when your handler calls `update()`.
- Capital markers join the tab order only when a capital handler (`onCapitalClick`) is set, so they don't double the number of tab stops.

For a purely decorative or static map, pass `keyboard: false`: no tab stops, and the `<svg>` becomes a single `role="img"`.

## 🏛️ Capitals & custom markers

```javascript
createMap({
  capitals: { color: "#ef4444", radius: 4, showNames: true },
  markers: [{ lon: 69.2124, lat: 34.5658, label: "Kabul International Airport", color: "#16a34a" }],
});
```

Use `projectLonLat(lon, lat)` to place anything else on the map: it returns `{ x, y }` in the map's viewBox, using the same projection the provinces were drawn with.

---

## ⚙️ API

### `createMap(options?: MapOptions): string`

Returns a complete `<svg>` string. Every province is a `<path>` with `id` (ISO code, optionally prefixed), `data-code`, `data-name`, `data-name-en`, `data-region` and, with `values`, `data-value`. Capitals are `<g data-capital="true" data-code data-name>`.

| Option                                    | Type                                                                     | Default                                                           | Description                                                                             |
| :---------------------------------------- | :----------------------------------------------------------------------- | :---------------------------------------------------------------- | :-------------------------------------------------------------------------------------- |
| `background`                              | `string`                                                                 | `"#f0f0f0"`                                                       | Province fill colour                                                                    |
| `borders`                                 | `string`                                                                 | `"#333333"`                                                       | Border colour                                                                           |
| `borderWidth`                             | `number`                                                                 | `0.8`                                                             | Border width (viewBox units)                                                            |
| `hoverColor`                              | `string`                                                                 | `"#d0e0ff"`                                                       | Fill on hover                                                                           |
| `size`                                    | `"xs"`…`"4xl"` \| `number` \| `"responsive"`                             | `"lg"`                                                            | Same presets as svg-world-maps (`lg` = 1000 px wide); a scale factor; or `width="100%"` |
| `showLabels`                              | `boolean`                                                                | `false`                                                           | Province name labels                                                                    |
| `showTooltip`                             | `boolean`                                                                | `true`                                                            | Native `<title>` tooltips                                                               |
| `capitals`                                | `boolean \| { color?, radius?, showNames? }`                             | `false`                                                           | Capital-city markers                                                                    |
| `lang`                                    | `"en" \| "fa" \| "ps"`                                                   | `"en"`                                                            | Language of labels, tooltips, `data-name`                                               |
| `values`                                  | `Partial<Record<ProvinceCode, number>>`                                  | —                                                                 | Data for a choropleth                                                                   |
| `colorScale`                              | `{ from?, to?, min?, max? } \| (value, province) => string`              | `#dbeafe → #1e3a8a`                                               | How values become colours                                                               |
| `noDataColor`                             | `string`                                                                 | `background`                                                      | Fill for provinces without a value                                                      |
| `fills`                                   | `Partial<Record<ProvinceCode, string>>`                                  | —                                                                 | Fixed fill per province                                                                 |
| `selected`                                | `ProvinceCode \| ProvinceCode[]`                                         | —                                                                 | Highlighted province(s): `afg-selected` class and `aria-pressed="true"`                 |
| `selectedColor`                           | `string`                                                                 | `"#3b82f6"`                                                       | Fill of selected provinces                                                              |
| `tooltip`                                 | `(province, value, lang) => string`                                      | —                                                                 | Custom tooltip text (`""` hides it)                                                     |
| `markers`                                 | `{ lon, lat, label?, color?, radius?, id? }[]`                           | —                                                                 | Custom markers                                                                          |
| `labelColor` / `labelSize` / `fontFamily` | `string` / `number` / `string`                                           | `#333333` / `11` / system                                         | Label styling                                                                           |
| `idPrefix`                                | `string`                                                                 | `""`                                                              | Prefix for element ids when several maps share a page                                   |
| `title`                                   | `string`                                                                 | "Map of Afghanistan" (in `lang`)                                  | Accessible name (`<title>`, via `aria-labelledby`)                                      |
| `description`                             | `string`                                                                 | "Interactive map of the 34 provinces of Afghanistan." (in `lang`) | Accessible description (`<desc>`, via `aria-describedby`)                               |
| `keyboard`                                | `boolean`                                                                | `true`                                                            | Focusable provinces operable with Enter / Space; `false` for a static `role="img"` map  |
| `focusColor`                              | `string`                                                                 | `"#f59e0b"`                                                       | Colour of the keyboard focus ring                                                       |
| `className`                               | `string`                                                                 | —                                                                 | Extra class on the `<svg>`                                                              |
| `legend`                                  | `boolean \| { title?, position?, steps?, items?, format?, noData? }`     | `false`                                                           | Legend for `values` (gradient or classes) or your own swatches                          |
| `zoom`                                    | `boolean \| { min?, max?, step?, wheel?, controls?, controlsPosition? }` | `false`                                                           | Zoom / pan buttons in the SVG; behaviour attached by `mountMap`, React or `attachZoom`  |

### `mountMap(container, options & { onClick?, onHover?, onLeave?, onCapitalClick? })`

Renders into `container` with delegated listeners (click, hover and Enter / Space on a focused province or capital). Returns `{ svg, update(options), getElement(code), zoom, destroy() }`; `zoom` is the zoom controller when `zoom` is on (it keeps its view across `update()`), and `onZoom(view)` reports every change.

### `attachZoom(svg, options?)` · `exportSVG(source, options?)` · `exportPNG(source, options?)` · `downloadMap(source, options?)`

See [Zoom & pan](#-zoom--pan) and [Export](#️-export-to-png-or-svg). `getProvinceBBox(code)` returns a province's bounding box in viewBox units.

### `<AfghanistanMap />` — `@laal/afghanistan-svg-map/react`

All `createMap` options as props, plus `onProvinceClick`, `onProvinceHover`, `onProvinceLeave`, `onCapitalClick`, `onZoom`, `zoomRef`, `svgRef` and `style`. `onProvinceClick` / `onCapitalClick` also fire on Enter / Space, so their event is a `MouseEvent` or a `KeyboardEvent`. React ≥ 16.8 (optional peer dependency); SSR-safe and marked `"use client"`.

### Data helpers (also in `@laal/afghanistan-svg-map/data`)

| Export                                                                                | Description                                                                            |
| :------------------------------------------------------------------------------------ | :------------------------------------------------------------------------------------- |
| `PROVINCES`                                                                           | 34 × `{ code, name: { en, fa, ps }, aliases, capital: { name, lon, lat }, region }`    |
| `PROVINCE_CODES`, `REGIONS`                                                           | ISO codes; the 8 regions with en / fa / ps names                                       |
| `getProvince(code)`                                                                   | `"AF-KAB"`, `"kab"` → province                                                         |
| `findProvince(query)`                                                                 | Code or any name / alias in any script: `"Hilmand"`, `"ولایت هرات"`, `"کندهار"`        |
| `getProvinceName(code, lang)`, `getProvincesByRegion(id)`, `isProvinceCode(x)`        | Small helpers                                                                          |
| `GEOMETRY`                                                                            | `{ [code]: { d, label: [x, y] } }` raw SVG geometry                                    |
| `VIEWBOX`, `VIEWBOX_WIDTH`, `VIEWBOX_HEIGHT`, `PROJECTION`, `projectLonLat(lon, lat)` | Map space                                                                              |
| `AFGHANISTAN`                                                                         | The map in svg-world-maps' `MapData` shape (`viewBox`, `states`, `labels`, `capitals`) |

```javascript
// Use the same geometry inside svg-world-maps
import { registerMapData, createMap } from "svg-world-maps";
import { AFGHANISTAN } from "@laal/afghanistan-svg-map/data";
registerMapData("afghanistan", AFGHANISTAN);
```

---

## 🗂️ Provinces

| Code   | English       | Dari       | Pashto     | Capital        |
| :----- | :------------ | :--------- | :--------- | :------------- |
| AF-BDS | Badakhshan    | بدخشان     | بدخشان     | Fayzabad       |
| AF-BDG | Badghis       | بادغیس     | بادغيس     | Qala-e-Naw     |
| AF-BGL | Baghlan       | بغلان      | بغلان      | Pul-e Khumri   |
| AF-BAL | Balkh         | بلخ        | بلخ        | Mazar-i-Sharif |
| AF-BAM | Bamyan        | بامیان     | باميان     | Bamyan         |
| AF-DAY | Daykundi      | دایکندی    | دايکندي    | Nili           |
| AF-FRA | Farah         | فراه       | فراه       | Farah          |
| AF-FYB | Faryab        | فاریاب     | فارياب     | Maymana        |
| AF-GHA | Ghazni        | غزنی       | غزني       | Ghazni         |
| AF-GHO | Ghor          | غور        | غور        | Chaghcharan    |
| AF-HEL | Helmand       | هلمند      | هلمند      | Lashkar Gah    |
| AF-HER | Herat         | هرات       | هرات       | Herat          |
| AF-JOW | Jowzjan       | جوزجان     | جوزجان     | Sheberghan     |
| AF-KAB | Kabul         | کابل       | کابل       | Kabul          |
| AF-KAN | Kandahar      | قندهار     | کندهار     | Kandahar       |
| AF-KAP | Kapisa        | کاپیسا     | کاپيسا     | Mahmud-i-Raqi  |
| AF-KHO | Khost         | خوست       | خوست       | Khost          |
| AF-KNR | Kunar         | کنر        | کونړ       | Asadabad       |
| AF-KDZ | Kunduz        | کندز       | کندز       | Kunduz         |
| AF-LAG | Laghman       | لغمان      | لغمان      | Mehtarlam      |
| AF-LOG | Logar         | لوگر       | لوګر       | Pul-i-Alam     |
| AF-NAN | Nangarhar     | ننگرهار    | ننګرهار    | Jalalabad      |
| AF-NIM | Nimruz        | نیمروز     | نيمروز     | Zaranj         |
| AF-NUR | Nuristan      | نورستان    | نورستان    | Parun          |
| AF-PAN | Panjshir      | پنجشیر     | پنجشير     | Bazarak        |
| AF-PAR | Parwan        | پروان      | پروان      | Charikar       |
| AF-PIA | Paktia        | پکتیا      | پکتيا      | Gardez         |
| AF-PKA | Paktika       | پکتیکا     | پکتيکا     | Sharana        |
| AF-SAM | Samangan      | سمنگان     | سمنګان     | Aybak          |
| AF-SAR | Sar-e Pol     | سرپل       | سرپل       | Sar-e Pol      |
| AF-TAK | Takhar        | تخار       | تخار       | Taloqan        |
| AF-URU | Uruzgan       | ارزگان     | اروزګان    | Tarinkot       |
| AF-WAR | Maidan Wardak | میدان وردک | ميدان وردګ | Maidan Shahr   |
| AF-ZAB | Zabul         | زابل       | زابل       | Qalat          |

Spellings follow common Afghan usage; corrections from native speakers are very welcome.

---

## 🛠️ Development

```bash
npm install
npm run build        # ESM (dist/esm) + CommonJS (dist/cjs) + types
npm test             # build + Jest
npm run test:coverage # Jest with coverage (thresholds enforced)
npm run lint         # ESLint (typescript-eslint, react-hooks)
npm run format       # Prettier (format:check in CI)
npm run size         # size-limit budgets for each entry point
npm run smoke        # pack, install and import the tarball like a consumer
npm run ssr:next     # pack, build a Next.js app with it and check the server-rendered HTML
npm run build:data   # regenerate src/data/geometry.ts from data/source/
npm run preview      # write docs/preview.svg and docs/preview-fa.svg
```

`src/data/geometry.ts` is generated by [`scripts/build-data.mjs`](./scripts/build-data.mjs): it reads the Natural Earth source in [`data/source/`](./data/source), assigns ISO codes, simplifies the shapes with [mapshaper](https://github.com/mbloch/mapshaper) (topology-preserving, so neighbours keep shared borders) and projects them with a Lambert Conformal Conic projection fitted to Afghanistan. CI fails if the generated file is out of date.

---

## 🤝 Contributing

Contributions are welcome: bug reports and fixes, feature requests, Dari / Pashto spelling corrections, and documentation improvements. Please read the [Contributing guide](./CONTRIBUTING.md) and our [Code of Conduct](./CODE_OF_CONDUCT.md).

---

## 📜 License

The code is distributed under the MIT License. See [LICENSE](./LICENSE).

### 🗺️ Map Data Attribution

- **Boundaries**: [Natural Earth](https://www.naturalearthdata.com/) 1:10m Admin-1 states/provinces, **public domain**. "Made with Natural Earth." Shapes are simplified and the boundaries are approximate; they are meant for data visualisation, not for legal or survey use.
- **Province and capital names (Dari, Pashto) and capital coordinates**: [Wikidata](https://www.wikidata.org/), **CC0**, reviewed by hand.
- **Codes**: ISO 3166-2:AF.

Natural Earth still uses the pre-2004 province list, so its file labels Panjshir as "Parwan" and Daykundi as "Uruzgan", and swaps the Paktia / Paktika codes. The build script assigns the correct codes and checks them on every run.

---

## ❤️ Support

If you find `@laal/afghanistan-svg-map` helpful, please consider:

- ⭐ Starring the repository on GitHub
- 🐦 Sharing it with your network
- 📢 Telling your friends and colleagues

**Made with ❤️ by [Laal Community](https://github.com/Laal-Community)**
