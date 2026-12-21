<div dir="rtl">

# afghanistan-svg-map

نقشهٔ SVG تعاملی **۳۴ ولایت افغانستان** برای پروژه‌های JavaScript، TypeScript و React.

<img width="1400" alt="نقشهٔ ولایات افغانستان" src="https://raw.githubusercontent.com/homayounmmdy/afghanistan-svg-map/main/docs/preview-fa.png" />

> [English README](./README.md)

## ویژگی‌ها

- هر ۳۴ ولایت به شکل مسیرهای SVG با شناسهٔ ثابت: **کد ISO 3166-2:AF** (مثلاً `AF-KAB` برای کابل).
- نام ولایات و مراکز ولایات به **انگلیسی، دری و پشتو**، با برچسب‌ها و راهنماهای **راست‌به‌چپ**.
- بدون وابستگی؛ با React، Next.js، Vue، Svelte، Angular یا JavaScript ساده کار می‌کند.
- کامپوننت React در `afghanistan-svg-map/react`.
- رنگ‌آمیزی بر اساس داده (نقشهٔ موضوعی)، نشانگر مراکز ولایات و نشانگرهای دلخواه با طول و عرض جغرافیایی.
- خروجی ESM و CommonJS با تایپ‌های کامل TypeScript.

## نصب

<div dir="ltr">

```bash
npm install afghanistan-svg-map
```

</div>

## استفادهٔ سریع

<div dir="ltr">

```javascript
import { createMap } from "afghanistan-svg-map";

document.getElementById("map").innerHTML = createMap({
  lang: "fa",          // "fa" دری، "ps" پشتو، "en" انگلیسی
  showLabels: true,
  capitals: true,
  values: { "AF-KAB": 10, "AF-HER": 6, "AF-BAL": 4 },
});

document.getElementById("map").addEventListener("click", (e) => {
  const path = e.target.closest("path[data-code]");
  if (path) console.log(path.dataset.name, path.dataset.code); // «هرات» AF-HER
});
```

</div>

### React

<div dir="ltr">

```tsx
import { AfghanistanMap } from "afghanistan-svg-map/react";

<AfghanistanMap lang="ps" showLabels onProvinceClick={(p) => alert(p.name.ps)} />;
```

</div>

برای فهرست کامل گزینه‌ها و توابع، [راهنمای انگلیسی](./README.md#️-api) را ببینید.

## منبع داده‌ها و مجوز

- مرزها: [Natural Earth](https://www.naturalearthdata.com/) (مالکیت عمومی). مرزها ساده‌سازی شده و تقریبی‌اند و فقط برای نمایش داده مناسب‌اند.
- نام‌های دری و پشتو و مختصات مراکز ولایات: [ویکی‌داده](https://www.wikidata.org/) (CC0).
- کد این بسته تحت مجوز MIT منتشر شده است.

اگر املای نامی نادرست است، لطفاً یک [Issue](https://github.com/homayounmmdy/afghanistan-svg-map/issues) باز کنید.

</div>
