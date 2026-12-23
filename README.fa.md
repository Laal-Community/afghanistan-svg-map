<p align="center">
  <a href="./README.md">🇬🇧 English</a> · <b>دری</b> · <a href="./README.ps.md">پښتو</a> · <a href="https://laal-community.github.io/afghanistan-svg-map/fa/">📘 مستندات</a>
</p>

<p align="center"><a href="https://github.com/Laal-Community"><img src="./site/laal-logo.webp" height="96" alt="Laal Community"></a></p>

<div dir="rtl">

# @laal/afghanistan-svg-map

[![npm version](https://img.shields.io/npm/v/@laal/afghanistan-svg-map.svg)](https://www.npmjs.com/package/@laal/afghanistan-svg-map)
[![CI](https://github.com/Laal-Community/afghanistan-svg-map/actions/workflows/ci.yml/badge.svg)](https://github.com/Laal-Community/afghanistan-svg-map/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

نقشهٔ تعاملی SVG **سی‌وچهار ولایت افغانستان** برای پروژه‌های JavaScript، TypeScript و React، به دری، پشتو و انگلیسی.

<img width="1400" alt="نقشهٔ ولایات افغانستان" src="https://raw.githubusercontent.com/Laal-Community/afghanistan-svg-map/main/docs/preview-fa.png" />

> 📘 **[مستندات و نمونهٔ زنده](https://laal-community.github.io/afghanistan-svg-map/fa/)**

## ویژگی‌ها

- هر ۳۴ ولایت به شکل مسیرهای SVG با شناسهٔ ثابت: **کد ISO 3166-2:AF** (مثلاً `AF-KAB` برای کابل).
- نام ولایات و مراکز آن‌ها به **انگلیسی، دری و پشتو**، با نام‌ها، راهنماها، راهنمای رنگ و دکمه‌های **راست‌به‌چپ**.
- رنگ‌آمیزی بر اساس داده (نقشهٔ موضوعی) با **راهنمای رنگ** داخل خود SVG.
- **بزرگ‌نمایی و جابه‌جایی** با چرخ ماوس، کشیدن، دو انگشت، صفحه‌کلید و دکمه‌های روی نقشه.
- **خروجی PNG و SVG** با یک تابع.
- نشانگر مراکز ولایات و نشانگرهای دلخواه با طول و عرض جغرافیایی.
- **دسترس‌پذیر**: هر ولایت یک دکمهٔ قابل فوکوس با نام خودش است و با Enter و Space کار می‌کند.
- بدون وابستگی؛ با React، Next.js، Vue، Svelte، Angular یا JavaScript ساده کار می‌کند.
- خروجی ESM و CommonJS با تایپ‌های کامل TypeScript و کامپوننت React سازگار با SSR.

## نصب

<div dir="ltr">

```bash
npm install @laal/afghanistan-svg-map
```

</div>

## استفادهٔ سریع

تابع `createMap` نقشه را به‌صورت رشتهٔ SVG برمی‌گرداند. هر ولایت `data-code` و `data-name` دارد، پس یک شنونده کافی است.

<div dir="ltr">

```javascript
import { createMap } from "@laal/afghanistan-svg-map";

const el = document.getElementById("map");
el.innerHTML = createMap({
  lang: "fa", // "fa" دری، "ps" پشتو، "en" انگلیسی
  showLabels: true,
  capitals: true,
});

el.addEventListener("click", (e) => {
  const path = e.target.closest("path[data-code]");
  if (path) console.log(path.dataset.name, path.dataset.code); // «هرات» AF-HER
});
```

</div>

تابع `mountMap` نقشه را داخل یک عنصر رندر می‌کند و رویدادهای کلیک، نشانگر و صفحه‌کلید را خودش وصل می‌کند:

<div dir="ltr">

```javascript
import { mountMap } from "@laal/afghanistan-svg-map";

const map = mountMap(document.getElementById("map"), {
  lang: "fa",
  showLabels: true,
  onClick: (province) => map.update({ selected: province.code }),
});
```

</div>

## React و Next.js

<div dir="ltr">

```tsx
import { useState } from "react";
import { AfghanistanMap } from "@laal/afghanistan-svg-map/react";

export default function Map() {
  const [selected, setSelected] = useState();
  return (
    <AfghanistanMap
      lang="fa"
      size="responsive"
      showLabels
      selected={selected}
      onProvinceClick={(p) => setSelected(p.code)}
    />
  );
}
```

</div>

کامپوننت React عناصر واقعی SVG می‌سازد، در سرور (SSR) هم رندر می‌شود و با `"use client"` علامت‌گذاری شده است، پس در App Router نکست‌جی‌اس می‌توانید آن را از یک Server Component رندر کنید.

## نقشهٔ موضوعی و راهنمای رنگ

<div dir="ltr">

```javascript
createMap({
  lang: "fa",
  values: { "AF-KAB": 5.2, "AF-HER": 2.1, "AF-KAN": 1.4, "AF-BAL": 1.5 },
  colorScale: { from: "#fef3c7", to: "#b45309" },
  legend: { title: "جمعیت (میلیون)", steps: 4 }, // یا legend: true
});
```

</div>

- با `legend: true` یک نوار رنگی از کم‌ترین تا بیش‌ترین مقدار اضافه می‌شود و `steps` آن را به طبقه‌های برابر تقسیم می‌کند.
- در دری و پشتو، کم‌ترین مقدار در سمت راست نوار است و ولایاتِ بدون مقدار با «بدون داده» / «معلومات نشته» نشان داده می‌شوند (`noData: false` آن را پنهان می‌کند).
- برای رنگ‌های ثابت (`fills`) ردیف‌های راهنما را خودتان بنویسید: `legend: { items: [{ color: "#16a34a", label: "باز" }] }`.
- `position` جای راهنما را تعیین می‌کند: `"bottom-right"` (پیش‌فرض)، `"bottom-left"`، `"top-left"` یا `"top-right"`.

## بزرگ‌نمایی و جابه‌جایی

<div dir="ltr">

```javascript
const map = mountMap(el, {
  zoom: true, // یا { min: 1, max: 8, step: 1.5, wheel: true, controls: true }
  onClick: (p) => map.zoom.zoomTo(p.code),
});

map.zoom.zoomIn();
map.zoom.zoomTo(["AF-KAB", "AF-PAR"]);
map.zoom.reset();
```

</div>

- چرخ ماوس یا تاچ‌پد بزرگ‌نمایی می‌کند، کشیدن نقشه را جابه‌جا می‌کند و در صفحه‌های لمسی با دو انگشت باز و بسته می‌شود.
- وقتی فوکوس داخل نقشه است، `+` و `−` بزرگ‌نمایی می‌کنند، `0` نما را بازنشانی می‌کند و کلیدهای جهت نقشه را جابه‌جا می‌کنند.
- کشیدن نقشه هرگز ولایت زیر نشانگر را انتخاب نمی‌کند و مرزها و نام‌ها هنگام بزرگ‌نمایی اندازهٔ خود را حفظ می‌کنند.
- در صفحه‌های بلند `wheel: false` بگذارید تا اسکرول صفحه نقشه را بزرگ‌نمایی نکند.
- در React: `<AfghanistanMap zoom zoomRef={zoomRef} />` و سپس `zoomRef.current?.zoomTo("AF-HER")`.

## خروجی PNG و SVG

<div dir="ltr">

```javascript
import { downloadMap, exportPNG, exportSVG } from "@laal/afghanistan-svg-map";

await downloadMap(map.svg, { format: "png", scale: 2, background: "#ffffff" });
const blob = await exportPNG(map.svg, { width: 1600 });
const file = exportSVG(createMap({ values }), { keepZoom: false }); // در Node هم کار می‌کند
```

</div>

دکمه‌های بزرگ‌نمایی در خروجی نمی‌آیند و با `keepZoom: false` کل کشور به‌جای نمای فعلی خروجی گرفته می‌شود. فونت‌ها در PNG جاسازی نمی‌شوند؛ پیش از خروجی گرفتن، فونت دری یا پشتو (مثلاً وزیرمتن) را در صفحه بارگذاری کنید. در React عنصر را با `svgRef` بگیرید.

## گزینه‌ها

| گزینه                                    | پیش‌فرض                           | توضیح                                                                           |
| :--------------------------------------- | :-------------------------------- | :------------------------------------------------------------------------------ |
| `lang`                                   | `"en"`                            | زبان نام‌ها، راهنماها و `data-name`: `"en"`، `"fa"` یا `"ps"`                   |
| `size`                                   | `"lg"`                            | اندازهٔ آماده (`xs` تا `4xl`، `lg` یعنی ۱۰۰۰ پیکسل)، ضریب، یا `"responsive"`     |
| `showLabels`                             | `false`                           | نمایش نام ولایات                                                                |
| `showTooltip`                            | `true`                            | راهنمای کوچک مرورگر                                                             |
| `capitals`                               | `false`                           | نشانگر مراکز ولایات: `true` یا `{ color, radius, showNames }`                   |
| `values`                                 | —                                 | یک عدد برای هر ولایت، برای نقشهٔ موضوعی                                          |
| `colorScale`                             | `#dbeafe → #1e3a8a`               | تبدیل مقدارها به رنگ: `{ from, to, min, max }` یا یک تابع                       |
| `noDataColor`                            | `background`                      | رنگ ولایاتِ بدون مقدار                                                           |
| `fills`                                  | —                                 | رنگ ثابت برای هر ولایت                                                          |
| `legend`                                 | `false`                           | راهنمای رنگ: `{ title, position, steps, items, format, noData }`                |
| `zoom`                                   | `false`                           | بزرگ‌نمایی و جابه‌جایی: `{ min, max, step, wheel, controls, controlsPosition }` |
| `selected` / `selectedColor`             | — / `"#3b82f6"`                   | ولایت یا ولایات انتخاب‌شده و رنگ آن‌ها                                          |
| `markers`                                | —                                 | نشانگرهای دلخواه: `{ lon, lat, label, color, radius, id }[]`                    |
| `tooltip`                                | —                                 | تابع متن دلخواه راهنما: `(province, value, lang) => string`                     |
| `background` / `borders` / `borderWidth` | `"#f0f0f0"` / `"#333333"` / `0.8` | رنگ ولایات، رنگ و ضخامت مرزها                                                   |
| `hoverColor`                             | `"#d0e0ff"`                       | رنگ هنگام رفتن نشانگر روی ولایت                                                 |
| `keyboard` / `focusColor`                | `true` / `"#f59e0b"`              | ولایات قابل فوکوس و رنگ حلقهٔ فوکوس                                              |
| `title` / `description`                  | به زبان `lang`                    | نام و توضیح دسترس‌پذیر نقشه                                                     |
| `idPrefix` / `className`                 | `""` / —                          | پیشوند شناسه‌ها و کلاس اضافه روی `<svg>`                                        |

برای همهٔ توابع (`findProvince`، `getProvince`، `PROVINCES`، `attachZoom` و …) [مستندات](https://laal-community.github.io/afghanistan-svg-map/fa/#api) را ببینید.

## دسترس‌پذیری و صفحه‌کلید

به‌طور پیش‌فرض (`keyboard: true`) هر ولایت `tabindex="0"`، `role="button"` و یک `aria-label` با نام ولایت به زبان `lang` دارد و وضعیت انتخاب با `aria-pressed` اعلام می‌شود. با کلید Tab بین ولایات حرکت کنید؛ کلیدهای **Enter** و **Space** همان کار کلیک را انجام می‌دهند. نشانگرهای مراکز ولایات فقط وقتی `onCapitalClick` تعیین شده باشد قابل فوکوس‌اند. برای نقشهٔ ثابت از `keyboard: false` استفاده کنید.

## منبع داده‌ها و مجوز

- مرزها: [Natural Earth](https://www.naturalearthdata.com/) (مالکیت عمومی). مرزها ساده‌سازی شده و تقریبی‌اند و فقط برای نمایش داده مناسب‌اند.
- نام‌های دری و پشتو و مختصات مراکز ولایات: [ویکی‌داده](https://www.wikidata.org/) (CC0).
- کد این بسته تحت مجوز MIT منتشر شده است.

اگر املای نامی نادرست است، لطفاً یک [Issue](https://github.com/Laal-Community/afghanistan-svg-map/issues) باز کنید.

</div>
