<p align="center">
  <a href="./README.md">🇬🇧 English</a> · <a href="./README.fa.md">دری</a> · <b>پښتو</b> · <a href="https://laal-community.github.io/afghanistan-svg-map/ps/">📘 لاسوند</a>
</p>

<p align="center"><a href="https://github.com/Laal-Community"><img src="./site/laal-logo.webp" height="96" alt="Laal Community"></a></p>

<div dir="rtl">

# @laal/afghanistan-svg-map

[![npm version](https://img.shields.io/npm/v/@laal/afghanistan-svg-map.svg)](https://www.npmjs.com/package/@laal/afghanistan-svg-map)
[![CI](https://github.com/Laal-Community/afghanistan-svg-map/actions/workflows/ci.yml/badge.svg)](https://github.com/Laal-Community/afghanistan-svg-map/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

د **افغانستان د ۳۴ ولایتونو** تعاملي SVG نقشه د JavaScript، TypeScript او React پروژو لپاره، په پښتو، دري او انګلیسي.

<img width="1400" alt="د افغانستان د ولایتونو نقشه" src="https://raw.githubusercontent.com/Laal-Community/afghanistan-svg-map/main/docs/preview-fa.png" />

> 📘 **[لاسوند او ژوندۍ بېلګه](https://laal-community.github.io/afghanistan-svg-map/ps/)**

## ځانګړتیاوې

- ټول ۳۴ ولایتونه د SVG لارو په بڼه، د ثابت پېژند سره: **د ISO 3166-2:AF کوډ** (لکه `AF-KAB` د کابل لپاره).
- د ولایتونو او مرکزونو نومونه په **انګلیسي، دري او پښتو**، او نومونه، لارښوونې، رنګ لارښود او تڼۍ **له ښي نه کیڼ لور ته**.
- د معلوماتو له مخې رنګول (موضوعي نقشه)، د SVG دننه د **رنګ لارښود** سره.
- **لوی کول او خوځول** د موږک په څرخ، کش کولو، دوو ګوتو، کیبورډ او پر نقشه تڼیو.
- **PNG او SVG ته صادرول** په یوه فنکشن.
- د ولایتونو د مرکزونو نښې، او د طول او عرض البلد له مخې خپلې نښې.
- **د لاسرسي وړ**: هر ولایت د خپل نوم سره د فوکوس وړ تڼۍ ده او له Enter او Space سره کار کوي.
- بې له تړاوونو؛ له React، Next.js، Vue، Svelte، Angular یا ساده JavaScript سره کار کوي.
- د ESM او CommonJS بیلډونه د TypeScript بشپړو ټایپونو سره، او د SSR سره برابره React برخه.

## نصبول

<div dir="ltr">

```bash
npm install @laal/afghanistan-svg-map
```

</div>

## چټک پیل

`createMap` نقشه د SVG متن په توګه بېرته ورکوي. هر ولایت `data-code` او `data-name` لري، نو یو اورېدونکی بس دی.

<div dir="ltr">

```javascript
import { createMap } from "@laal/afghanistan-svg-map";

const el = document.getElementById("map");
el.innerHTML = createMap({
  lang: "ps", // "ps" پښتو، "fa" دري، "en" انګلیسي
  showLabels: true,
  capitals: true,
});

el.addEventListener("click", (e) => {
  const path = e.target.closest("path[data-code]");
  if (path) console.log(path.dataset.name, path.dataset.code); // «کندهار» AF-KAN
});
```

</div>

`mountMap` نقشه په یو عنصر کې انځوروي او د کلیک، موږک او کیبورډ پېښې پخپله نښلوي:

<div dir="ltr">

```javascript
import { mountMap } from "@laal/afghanistan-svg-map";

const map = mountMap(document.getElementById("map"), {
  lang: "ps",
  showLabels: true,
  onClick: (province) => map.update({ selected: province.code }),
});
```

</div>

## React او Next.js

<div dir="ltr">

```tsx
import { useState } from "react";
import { AfghanistanMap } from "@laal/afghanistan-svg-map/react";

export default function Map() {
  const [selected, setSelected] = useState();
  return (
    <AfghanistanMap
      lang="ps"
      size="responsive"
      showLabels
      selected={selected}
      onProvinceClick={(p) => setSelected(p.code)}
    />
  );
}
```

</div>

د React برخه رښتیني SVG عناصر جوړوي، په سرور (SSR) کې هم انځورېږي او په `"use client"` نښه شوې ده، نو د Next.js په App Router کې یې له یوې Server Component نه انځورولی شئ.

## موضوعي نقشه او رنګ لارښود

<div dir="ltr">

```javascript
createMap({
  lang: "ps",
  values: { "AF-KAB": 5.2, "AF-HER": 2.1, "AF-KAN": 1.4, "AF-BAL": 1.5 },
  colorScale: { from: "#fef3c7", to: "#b45309" },
  legend: { title: "نفوس (میلیون)", steps: 4 }, // یا legend: true
});
```

</div>

- `legend: true` له ټیټ نه تر لوړ ارزښت پورې یوه رنګه پټه زیاتوي، او `steps` یې پر برابرو ټولګیو وېشي.
- په پښتو او دري کې ټیټ ارزښت د پټې ښي لور ته وي، او بې ارزښته ولایتونه په «معلومات نشته» / «بدون داده» ښودل کېږي (`noData: false` یې پټوي).
- د ثابتو رنګونو (`fills`) لپاره د لارښود کرښې پخپله ولیکئ: `legend: { items: [{ color: "#16a34a", label: "پرانیستی" }] }`.
- `position` د لارښود ځای ټاکي: `"bottom-right"` (ډیفالټ)، `"bottom-left"`، `"top-left"` یا `"top-right"`.

## لوی کول او خوځول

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

- د موږک څرخ یا ټچ‌پډ نقشه لویوي، کش کول یې خوځوي، او په لمسي پردو کې په دوو ګوتو پراخېږي.
- کله چې فوکوس د نقشې دننه وي، `+` او `−` یې لوی او کوچني کوي، `0` یې لومړني حالت ته ګرځوي او د لوري کیلي یې خوځوي.
- کش کول هېڅکله هغه ولایت نه ټاکي چې نښه پرې پای ته رسېږي، او پولې او نومونه د لوییدو پر مهال خپله اندازه ساتي.
- په اوږدو پاڼو کې `wheel: false` کېږدئ، څو د پاڼې سکرول نقشه لویه نه کړي.
- په React کې: `<AfghanistanMap zoom zoomRef={zoomRef} />` او بیا `zoomRef.current?.zoomTo("AF-HER")`.

## PNG او SVG ته صادرول

<div dir="ltr">

```javascript
import { downloadMap, exportPNG, exportSVG } from "@laal/afghanistan-svg-map";

await downloadMap(map.svg, { format: "png", scale: 2, background: "#ffffff" });
const blob = await exportPNG(map.svg, { width: 1600 });
const file = exportSVG(createMap({ values }), { keepZoom: false }); // په Node کې هم کار کوي
```

</div>

د لوی کولو تڼۍ په صادر شوي فایل کې نه راځي، او `keepZoom: false` د اوسني لید پر ځای ټول هېواد صادروي. فونټونه په PNG کې نه ځای پر ځای کېږي؛ له صادرولو مخکې د پښتو یا دري فونټ (لکه وزیرمتن) په پاڼه کې بار کړئ. په React کې عنصر د `svgRef` په مرسته واخلئ.

## اختیارونه

| اختیار                                   | ډیفالټ                            | تشریح                                                                          |
| :--------------------------------------- | :-------------------------------- | :----------------------------------------------------------------------------- |
| `lang`                                   | `"en"`                            | د نومونو، لارښوونو او `data-name` ژبه: `"en"`، `"fa"` یا `"ps"`                |
| `size`                                   | `"lg"`                            | چمتو اندازه (`xs` نه تر `4xl`، `lg` یعنې ۱۰۰۰ پیکسله)، ضریب، یا `"responsive"` |
| `showLabels`                             | `false`                           | د ولایتونو نومونه ښودل                                                         |
| `showTooltip`                            | `true`                            | د براوزر لنډه لارښوونه                                                         |
| `capitals`                               | `false`                           | د ولایتونو د مرکزونو نښې: `true` یا `{ color, radius, showNames }`             |
| `values`                                 | —                                 | د هر ولایت لپاره یوه شمېره، د موضوعي نقشې لپاره                                |
| `colorScale`                             | `#dbeafe → #1e3a8a`               | ارزښتونه څنګه پر رنګ اوړي: `{ from, to, min, max }` یا یو فنکشن                |
| `noDataColor`                            | `background`                      | د بې ارزښته ولایتونو رنګ                                                       |
| `fills`                                  | —                                 | د هر ولایت لپاره ثابت رنګ                                                      |
| `legend`                                 | `false`                           | رنګ لارښود: `{ title, position, steps, items, format, noData }`                |
| `zoom`                                   | `false`                           | لوی کول او خوځول: `{ min, max, step, wheel, controls, controlsPosition }`      |
| `selected` / `selectedColor`             | — / `"#3b82f6"`                   | ټاکل شوی ولایت یا ولایتونه او د هغوی رنګ                                       |
| `markers`                                | —                                 | خپلې نښې: `{ lon, lat, label, color, radius, id }[]`                           |
| `tooltip`                                | —                                 | د لارښوونې د خپل متن فنکشن: `(province, value, lang) => string`                |
| `background` / `borders` / `borderWidth` | `"#f0f0f0"` / `"#333333"` / `0.8` | د ولایتونو رنګ، د پولو رنګ او پلنوالی                                          |
| `hoverColor`                             | `"#d0e0ff"`                       | کله چې موږک پرې ورشي، رنګ                                                      |
| `keyboard` / `focusColor`                | `true` / `"#f59e0b"`              | د فوکوس وړ ولایتونه او د فوکوس کړۍ رنګ                                         |
| `title` / `description`                  | په `lang` ژبه                     | د نقشې د لاسرسي وړ نوم او تشریح                                                |
| `idPrefix` / `className`                 | `""` / —                          | د پېژند مختاړی او د `<svg>` پر عنصر اضافي کلاس                                 |

د ټولو فنکشنونو (`findProvince`، `getProvince`، `PROVINCES`، `attachZoom` او نورو) لپاره [لاسوند](https://laal-community.github.io/afghanistan-svg-map/ps/#api) وګورئ.

## لاسرسی او کیبورډ

په ډیفالټ ډول (`keyboard: true`) هر ولایت `tabindex="0"`، `role="button"` او په `lang` ژبه د خپل نوم سره `aria-label` لري، او د ټاکل کېدو حالت یې په `aria-pressed` اعلانېږي. د Tab کیلي په مرسته له یوه ولایت نه بل ته لاړ شئ؛ **Enter** او **Space** د کلیک کار کوي. د مرکزونو نښې یوازې هغه وخت د فوکوس وړ دي چې `onCapitalClick` ټاکل شوی وي. د ثابتې نقشې لپاره `keyboard: false` کېږدئ.

## د معلوماتو سرچینه او جواز

- پولې: [Natural Earth](https://www.naturalearthdata.com/) (عامه ملکیت). پولې ساده شوې او نږدې دي، او یوازې د معلوماتو د ښودلو لپاره دي.
- د پښتو او دري نومونه او د مرکزونو موقعیت: [ویکي‌ډېټا](https://www.wikidata.org/) (CC0).
- د دې کڅوړې کوډ د MIT جواز لاندې خپور شوی دی.

که د کوم نوم لیکدود سم نه وي، مهرباني وکړئ یو [Issue](https://github.com/Laal-Community/afghanistan-svg-map/issues) پرانیزئ.

</div>
