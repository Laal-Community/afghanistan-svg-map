// Builds the documentation site (English, Dari, Pashto) into _site/.
//   npm run build && npm run docs
// _site/ is a plain static site: open _site/index.html through any static
// server, or let .github/workflows/pages.yml publish it to GitHub Pages.
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PROVINCES, REGIONS } from "../dist/esm/index.js";
import { LANGS, T } from "../site/i18n.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const out = `${root}_site/`;
const pkg = JSON.parse((await import("node:fs")).readFileSync(`${root}package.json`, "utf8"));
const REPO = "https://github.com/Laal-Community/afghanistan-svg-map";
const NPM = "https://www.npmjs.com/package/afghanistan-svg-map";
const SITE = "https://laal-community.github.io/afghanistan-svg-map/";

if (!existsSync(`${root}dist/esm/index.js`)) {
  console.error("Run `npm run build` first.");
  process.exit(1);
}

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/** Marks code words inside a sentence with <code>. */
const CODE_WORDS = [
  "createMap",
  "mountMap",
  "zoomTo()",
  "legend: true",
  "steps",
  "wheel: false",
  "keepZoom: false",
  "keyboard: false",
  "zoom",
  "data-code",
  "data-name",
  "aria-pressed",
  "aria-label",
  'tabindex="0"',
  'role="button"',
  '"use client"',
]
  .map(esc)
  .sort((a, b) => b.length - a.length)
  .map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
const CODE_RE = new RegExp(`(?<![\\w-])(${CODE_WORDS.join("|")})(?![\\w-])`, "g");
const md = (s) => esc(s).replace(CODE_RE, '<code dir="ltr">$1</code>');

// ── code samples (shared by every language) ─────────────────────────────────
const CODE = {
  install: `npm install afghanistan-svg-map`,
  quick: (lang) => `import { createMap } from "afghanistan-svg-map";

const el = document.getElementById("map");
el.innerHTML = createMap({
  lang: "${lang}", // "en" | "fa" (Dari) | "ps" (Pashto)
  showLabels: true,
  capitals: true,
});

el.addEventListener("click", (e) => {
  const path = e.target.closest("path[data-code]");
  if (path) console.log(path.dataset.code, path.dataset.name);
});`,
  mount: (lang) => `import { mountMap } from "afghanistan-svg-map";

const map = mountMap(document.getElementById("map"), {
  lang: "${lang}",
  showLabels: true,
  onClick: (province) => map.update({ selected: province.code }),
});`,
  react: (lang) => `import { useState } from "react";
import { AfghanistanMap } from "afghanistan-svg-map/react";

export default function Map() {
  const [selected, setSelected] = useState();
  return (
    <AfghanistanMap
      lang="${lang}"
      size="responsive"
      showLabels
      selected={selected}
      onProvinceClick={(p) => setSelected(p.code)}
    />
  );
}`,
  choropleth: (lang, title) => `createMap({
  lang: "${lang}",
  values: { "AF-KAB": 5.2, "AF-HER": 2.1, "AF-KAN": 1.4, "AF-BAL": 1.5 },
  colorScale: { from: "#fef3c7", to: "#b45309" },
  legend: { title: "${title}", steps: 4 }, // or legend: true
});`,
  items: `createMap({
  fills: { "AF-KAB": "#16a34a", "AF-HER": "#dc2626" },
  legend: {
    items: [
      { color: "#16a34a", label: "Open" },
      { color: "#dc2626", label: "Closed" },
    ],
  },
});`,
  zoom: `const map = mountMap(el, {
  zoom: true, // or { min: 1, max: 8, step: 1.5, wheel: true, controls: true }
  onClick: (p) => map.zoom.zoomTo(p.code),
});

map.zoom.zoomIn();
map.zoom.zoomTo(["AF-KAB", "AF-PAR"]);
map.zoom.reset();

// React
<AfghanistanMap zoom zoomRef={zoomRef} />;`,
  export: `import { downloadMap, exportPNG, exportSVG } from "afghanistan-svg-map";

await downloadMap(map.svg, { format: "png", scale: 2, background: "#ffffff" });
const blob = await exportPNG(map.svg, { width: 1600 });
const file = exportSVG(createMap({ values }), { keepZoom: false }); // Node too`,
  markers: `createMap({
  capitals: { color: "#2563eb", showNames: true },
  markers: [{ lon: 69.2075, lat: 34.5553, label: "Kabul", color: "#dc2626" }],
});`,
};

const OPTIONS = [
  ["lang", `"en" | "fa" | "ps"`, `"en"`],
  ["size", `"xs"…"4xl" | number | "responsive"`, `"lg"`],
  ["showLabels", "boolean", "false"],
  ["showTooltip", "boolean", "true"],
  ["capitals", "boolean | { color?, radius?, showNames? }", "false"],
  ["values", "Partial<Record<ProvinceCode, number>>", "—"],
  ["colorScale", "{ from?, to?, min?, max? } | (value, province) => string", "#dbeafe → #1e3a8a"],
  ["noDataColor", "string", "background"],
  ["fills", "Partial<Record<ProvinceCode, string>>", "—"],
  ["legend", "boolean | { title?, position?, steps?, items?, format?, noData? }", "false"],
  ["zoom", "boolean | { min?, max?, step?, wheel?, controls?, controlsPosition? }", "false"],
  ["selected", "ProvinceCode | ProvinceCode[]", "—"],
  ["selectedColor", "string", `"#3b82f6"`],
  ["markers", "{ lon, lat, label?, color?, radius?, id? }[]", "—"],
  ["tooltip", "(province, value, lang) => string", "—"],
  ["background", "string", `"#f0f0f0"`],
  ["borders", "string", `"#333333"`],
  ["borderWidth", "number", "0.8"],
  ["hoverColor", "string", `"#d0e0ff"`],
  ["keyboard", "boolean", "true"],
  ["focusColor", "string", `"#f59e0b"`],
  ["title", "string", "—"],
  ["description", "string", "—"],
  ["idPrefix", "string", `""`],
  ["className", "string", "—"],
];
const FUNCTIONS = [
  "createMap",
  "mountMap",
  "AfghanistanMap",
  "attachZoom",
  "exportSVG",
  "exportPNG",
  "downloadMap",
  "findProvince",
  "getProvince",
  "PROVINCES",
];
const SIGNATURES = {
  createMap: "createMap(options?): string",
  mountMap: "mountMap(container, options?): MountedMap",
  AfghanistanMap: "<AfghanistanMap {...props} />",
  attachZoom: "attachZoom(svg, options?): ZoomController",
  exportSVG: "exportSVG(svg | string, options?): string",
  exportPNG: "exportPNG(svg | string, options?): Promise<Blob>",
  downloadMap: "downloadMap(svg | string, options?): Promise<void>",
  findProvince: "findProvince(query): Province | undefined",
  getProvince: "getProvince(code): Province | undefined",
  PROVINCES: "PROVINCES: readonly Province[]",
};

const codeBlock = (code, t, label = "") =>
  `<div class="code"><div class="code-bar"><span>${esc(label)}</span><button class="copy" type="button" data-copied="${esc(t.copied)}">${esc(t.copy)}</button></div><pre dir="ltr"><code>${esc(code)}</code></pre></div>`;

const page = (lang) => {
  const t = T[lang];
  const base = lang === "en" ? "" : "../";
  const href = (l) => (l === lang ? "./" : `${base}${l === "en" ? "" : `${l}/`}`) || "./";
  const regionName = (id) => REGIONS.find((r) => r.id === id)?.name[lang] ?? id;
  const capitalLang = lang;
  const demoStrings = {
    ...t.demo,
    regions: Object.fromEntries(REGIONS.map((r) => [r.id, r.name[lang]])),
  };
  const fonts =
    lang === "en"
      ? ""
      : `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;500;700;800&display=swap" rel="stylesheet">`;

  const provinceRows = PROVINCES.map(
    (p) =>
      `<tr><td dir="ltr"><code>${p.code}</code></td><td dir="ltr">${esc(p.name.en)}</td><td lang="fa">${esc(p.name.fa)}</td><td lang="ps">${esc(p.name.ps)}</td><td>${esc(p.capital.name[capitalLang])}</td><td>${esc(regionName(p.region))}</td></tr>`,
  ).join("");

  const optionRows = OPTIONS.map(
    ([name, type, def]) =>
      `<tr><td dir="ltr"><code>${esc(name)}</code></td><td dir="ltr"><code class="type">${esc(type)}</code></td><td dir="ltr"><code>${esc(def)}</code></td><td>${esc(t.opt[name])}</td></tr>`,
  ).join("");

  const fnItems = FUNCTIONS.map(
    (f) => `<div class="fn"><code dir="ltr">${esc(SIGNATURES[f])}</code><p>${esc(t.fn[f])}</p></div>`,
  ).join("");

  return `<!doctype html>
<html lang="${t.htmlLang}" dir="${t.dir}" data-lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(t.title)}</title>
<meta name="description" content="${esc(t.metaDescription)}">
<link rel="canonical" href="${SITE}${lang === "en" ? "" : `${lang}/`}">
${LANGS.map((l) => `<link rel="alternate" hreflang="${T[l].htmlLang}" href="${SITE}${l === "en" ? "" : `${l}/`}">`).join("\n")}
<link rel="alternate" hreflang="x-default" href="${SITE}">
<meta property="og:title" content="${esc(t.title)}">
<meta property="og:description" content="${esc(t.metaDescription)}">
<meta property="og:image" content="${SITE}preview.png">
<meta property="og:type" content="website">
<meta name="theme-color" content="#0f172a">
<link rel="icon" href="${base}favicon.svg" type="image/svg+xml">
${fonts}
<link rel="stylesheet" href="${base}style.css">
</head>
<body>
<a class="skip" href="#main">${lang === "en" ? "Skip to content" : lang === "fa" ? "رفتن به محتوا" : "منځپانګې ته تګ"}</a>
<header class="top">
  <div class="wrap top-in">
    <a class="brand" href="./"><img src="${base}favicon.svg" alt="" width="24" height="24"><span dir="ltr">afghanistan-svg-map</span></a>
    <nav class="links" aria-label="${esc(t.nav.guide)}">
      <a href="#demo">${esc(t.nav.demo)}</a><a href="#start">${esc(t.nav.start)}</a><a href="#guide">${esc(t.nav.guide)}</a><a href="#api">${esc(t.nav.api)}</a><a href="#provinces">${esc(t.nav.provinces)}</a>
    </nav>
    <nav class="langs" aria-label="Language">
      ${LANGS.map((l) => `<a href="${href(l)}" hreflang="${T[l].htmlLang}" lang="${T[l].htmlLang}"${l === lang ? ' aria-current="page"' : ""}>${esc(T[l].langName)}</a>`).join("")}
    </nav>
  </div>
</header>

<main id="main">
<section class="hero wrap">
  <p class="badge" dir="ltr"><a href="${NPM}">v${esc(pkg.version)}</a> · MIT · 34 provinces</p>
  <h1>${lang === "en" ? "The map of Afghanistan,<br>ready for your app." : lang === "fa" ? "نقشهٔ افغانستان،<br>آماده برای برنامهٔ شما." : "د افغانستان نقشه،<br>ستاسو اپ ته چمتو."}</h1>
  <p class="lead">${esc(t.tagline)}</p>
  <div class="cta">
    <a class="btn primary" href="#start">${esc(t.ctaStart)}</a>
    <a class="btn" href="${REPO}">${esc(t.ctaGithub)}</a>
  </div>
  <div class="install-line" dir="ltr"><code>$ npm install afghanistan-svg-map</code><button class="copy" type="button" data-text="npm install afghanistan-svg-map" data-copied="${esc(t.copied)}">${esc(t.copy)}</button></div>
</section>

<section id="demo" class="wrap demo">
  <div class="demo-head">
    <h2>${esc(t.demo.title)}</h2>
    <p class="muted">${esc(t.demo.sample)}</p>
  </div>
  <div class="demo-grid">
    <div class="map-card">
      <div class="toolbar" role="group" aria-label="${esc(t.demo.title)}">
        <label><input type="checkbox" data-opt="showLabels" checked> ${esc(t.demo.labels)}</label>
        <label><input type="checkbox" data-opt="capitals"> ${esc(t.demo.capitals)}</label>
        <label><input type="checkbox" data-opt="legend" checked> ${esc(t.demo.legend)}</label>
        <label><input type="checkbox" data-opt="zoom" checked> ${esc(t.demo.zoom)}</label>
      </div>
      <div id="map" class="map" aria-live="off"><noscript>JavaScript</noscript></div>
      <p class="hint muted">${esc(t.demo.hint)}</p>
    </div>
    <aside class="info" aria-live="polite">
      <div id="info"><p class="muted">${esc(t.demo.pick)}</p></div>
      <div class="actions">
        <button class="btn small" type="button" data-action="png">${esc(t.demo.png)}</button>
        <button class="btn small" type="button" data-action="svg">${esc(t.demo.svg)}</button>
        <button class="btn small ghost" type="button" data-action="reset">${esc(t.demo.reset)}</button>
      </div>
    </aside>
  </div>
  <script type="application/json" id="demo-strings">${JSON.stringify(demoStrings).replace(/</g, "\\u003c")}</script>
</section>

<section class="wrap">
  <h2>${esc(t.featuresTitle)}</h2>
  <div class="features">
    ${t.features.map(([h, p]) => `<div class="feature"><h3>${esc(h)}</h3><p>${md(p)}</p></div>`).join("")}
  </div>
</section>

<section id="start" class="wrap">
  <h2>${esc(t.install)}</h2>
  ${codeBlock(CODE.install, t, "bash")}
  <h2>${esc(t.quick)}</h2>
  <p>${md(t.quickText)}</p>
  ${codeBlock(CODE.quick(lang), t, "JavaScript")}
  <p>${md(t.mountText)}</p>
  ${codeBlock(CODE.mount(lang), t, "JavaScript")}
  <h2>${esc(t.react)}</h2>
  <p>${md(t.reactText)}</p>
  ${codeBlock(CODE.react(lang), t, "TSX")}
</section>

<section id="guide" class="wrap">
  <h2>${esc(t.guide)}</h2>
  <h3>${esc(t.choropleth)}</h3>
  <p>${md(t.choroplethText)}</p>
  ${codeBlock(CODE.choropleth(lang, t.demo.legendTitle), t, "JavaScript")}
  <p>${md(t.choroplethRtl)}</p>
  <p>${md(t.itemsText)}</p>
  ${codeBlock(CODE.items, t, "JavaScript")}
  <h3>${esc(t.zoom)}</h3>
  <p>${md(t.zoomText)}</p>
  ${codeBlock(CODE.zoom, t, "JavaScript")}
  <p class="note">${md(t.zoomWheel)}</p>
  <h3>${esc(t.exportTitle)}</h3>
  ${codeBlock(CODE.export, t, "JavaScript")}
  <p>${md(t.exportText)}</p>
  <h3>${esc(t.markers)}</h3>
  <p>${md(t.markersText)}</p>
  ${codeBlock(CODE.markers, t, "JavaScript")}
  <h3>${esc(t.a11y)}</h3>
  <p>${md(t.a11yText)}</p>
</section>

<section id="api" class="wrap">
  <h2>${esc(t.api)}</h2>
  <h3>${esc(t.functionsTitle)}</h3>
  <div class="fns">${fnItems}</div>
  <h3>${esc(t.optionsTitle)}</h3>
  <div class="table-wrap"><table>
    <thead><tr><th>${esc(t.colOption)}</th><th>${esc(t.colType)}</th><th>${esc(t.colDefault)}</th><th>${esc(t.colDesc)}</th></tr></thead>
    <tbody>${optionRows}</tbody>
  </table></div>
</section>

<section id="provinces" class="wrap">
  <h2>${esc(t.provinces)}</h2>
  <p>${esc(t.provincesText)}</p>
  <div class="table-wrap"><table class="prov">
    <thead><tr><th>${esc(t.colCode)}</th><th>${esc(t.colEn)}</th><th>${esc(t.colFa)}</th><th>${esc(t.colPs)}</th><th>${esc(t.colCapital)}</th><th>${esc(t.colRegion)}</th></tr></thead>
    <tbody>${provinceRows}</tbody>
  </table></div>
</section>

<section class="wrap">
  <h2>${esc(t.sources)}</h2>
  <p>${esc(t.sourcesText)}</p>
</section>
</main>

<footer class="foot">
  <div class="wrap foot-in">
    <p>${esc(t.footer)}</p>
    <p dir="ltr"><a href="${REPO}">GitHub</a> · <a href="${NPM}">npm</a> · <a href="${REPO}/blob/main/CHANGELOG.md">Changelog</a></p>
  </div>
</footer>
<script type="module" src="${base}demo.js"></script>
</body>
</html>
`;
};

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
for (const lang of LANGS) {
  const dir = lang === "en" ? out : `${out}${lang}/`;
  mkdirSync(dir, { recursive: true });
  writeFileSync(`${dir}index.html`, page(lang));
}
cpSync(`${root}site/style.css`, `${out}style.css`);
cpSync(`${root}site/demo.js`, `${out}demo.js`);
cpSync(`${root}site/favicon.svg`, `${out}favicon.svg`);
cpSync(`${root}dist/esm`, `${out}lib`, { recursive: true });
if (existsSync(`${root}docs/preview.png`)) cpSync(`${root}docs/preview.png`, `${out}preview.png`);
writeFileSync(`${out}.nojekyll`, "");
console.log(`wrote _site/ (${LANGS.join(", ")})`);
