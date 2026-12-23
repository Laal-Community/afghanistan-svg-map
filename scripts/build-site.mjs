// Builds the documentation site (English, Dari, Pashto) into _site/.
//   npm run build && npm run docs
// _site/ is a plain static site: open _site/index.html through any static
// server, or let .github/workflows/pages.yml publish it to GitHub Pages.
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createMap, PROVINCES, REGIONS } from "../dist/esm/index.js";
import { LANGS, T } from "../site/i18n.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const out = `${root}_site/`;
const pkg = JSON.parse((await import("node:fs")).readFileSync(`${root}package.json`, "utf8"));
const REPO = "https://github.com/Laal-Community/afghanistan-svg-map";
const NPM = "https://www.npmjs.com/package/@laal/afghanistan-svg-map";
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
  install: `npm install @laal/afghanistan-svg-map`,
  quick: (lang) => `import { createMap } from "@laal/afghanistan-svg-map";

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
  mount: (lang) => `import { mountMap } from "@laal/afghanistan-svg-map";

const map = mountMap(document.getElementById("map"), {
  lang: "${lang}",
  showLabels: true,
  onClick: (province) => map.update({ selected: province.code }),
});`,
  react: (lang) => `import { useState } from "react";
import { AfghanistanMap } from "@laal/afghanistan-svg-map/react";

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
  export: `import { downloadMap, exportPNG, exportSVG } from "@laal/afghanistan-svg-map";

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

/** Tiny syntax highlighter: comments, strings, keywords and numbers. */
const TOKENS =
  /(\/\/[^\n]*)|("(?:[^"\\\n]|\\.)*")|\b(import|from|const|let|await|export|default|function|return|true|false)\b|\b(\d+(?:\.\d+)?)\b/g;
const highlight = (code) => {
  let out = "";
  let last = 0;
  for (const m of code.matchAll(TOKENS)) {
    out += esc(code.slice(last, m.index));
    const cls = m[1] ? "c" : m[2] ? "s" : m[3] ? "k" : "n";
    out += `<span class="tok-${cls}">${esc(m[0])}</span>`;
    last = m.index + m[0].length;
  }
  return out + esc(code.slice(last));
};

const codeBlock = (code, t, label = "") =>
  `<div class="code"><div class="code-bar"><span>${esc(label)}</span><button class="copy" type="button" data-copied="${esc(t.copied)}">${esc(t.copy)}</button></div><pre dir="ltr"><code>${highlight(code)}</code></pre></div>`;

const heroMap = (lang) => {
  let i = 0;
  return createMap({
    lang,
    size: "responsive",
    keyboard: false,
    showTooltip: false,
    background: "#2a0f15",
    borders: "#ff4d6a",
    borderWidth: 0.7,
    hoverColor: "#5b1520",
    capitals: { color: "#ff4d6a", radius: 3.2 },
    idPrefix: "hero-",
    className: "hero-svg",
    title: T[lang].heroH1.join(" "),
  }).replace(/<path id="hero-/g, () => `<path style="--i:${i++}" id="hero-`);
};

const sectionHead = (eyebrow, title, n) =>
  `<div class="sec-head" data-reveal><p class="eyebrow"><span dir="ltr">0${n}</span> ${esc(eyebrow)}</p><h2>${esc(title)}</h2></div>`;

const page = (lang) => {
  const t = T[lang];
  const base = lang === "en" ? "" : "../";
  const href = (l) => (l === lang ? "./" : `${base}${l === "en" ? "" : `${l}/`}`) || "./";
  const regionName = (id) => REGIONS.find((r) => r.id === id)?.name[lang] ?? id;
  const nf = new Intl.NumberFormat(lang === "en" ? "en" : `${lang}-AF`);
  const demoStrings = {
    ...t.demo,
    regions: Object.fromEntries(REGIONS.map((r) => [r.id, r.name[lang]])),
  };
  const fonts =
    `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>` +
    `<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500&family=Vazirmatn:wght@400;500;700;800;900&display=swap" rel="stylesheet">`;

  const provinceRows = PROVINCES.map(
    (p) =>
      `<tr><td dir="ltr"><code>${p.code}</code></td><td dir="ltr">${esc(p.name.en)}</td><td lang="fa">${esc(p.name.fa)}</td><td lang="ps">${esc(p.name.ps)}</td><td>${esc(p.capital.name[lang])}</td><td>${esc(regionName(p.region))}</td></tr>`,
  ).join("");

  const optionRows = OPTIONS.map(
    ([name, type, def]) =>
      `<tr><td dir="ltr"><code>${esc(name)}</code></td><td dir="ltr"><code class="type">${esc(type)}</code></td><td dir="ltr"><code>${esc(def)}</code></td><td>${esc(t.opt[name])}</td></tr>`,
  ).join("");

  const fnItems = FUNCTIONS.map(
    (f, i) =>
      `<div class="fn" data-reveal style="--d:${i % 4}"><code dir="ltr">${esc(SIGNATURES[f])}</code><p>${esc(t.fn[f])}</p></div>`,
  ).join("");

  const stats = t.stats
    .map(
      ([n, label], i) =>
        `<div class="stat" data-reveal style="--d:${i}"><span class="num" data-count="${n}">${nf.format(n)}</span><span class="label">${esc(label)}</span></div>`,
    )
    .join("");

  return `<!doctype html>
<html lang="${t.htmlLang}" dir="${t.dir}" data-lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="dark light">
<title>${esc(t.title)}</title>
<meta name="description" content="${esc(t.metaDescription)}">
<link rel="canonical" href="${SITE}${lang === "en" ? "" : `${lang}/`}">
${LANGS.map((l) => `<link rel="alternate" hreflang="${T[l].htmlLang}" href="${SITE}${l === "en" ? "" : `${l}/`}">`).join("\n")}
<link rel="alternate" hreflang="x-default" href="${SITE}">
<meta property="og:title" content="${esc(t.title)}">
<meta property="og:description" content="${esc(t.metaDescription)}">
<meta property="og:image" content="${SITE}og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${SITE}og.png">
<meta property="og:type" content="website">
<meta name="theme-color" content="#090506">
<link rel="icon" href="${base}favicon.ico" sizes="48x48">
<link rel="icon" href="${base}favicon.png" type="image/png" sizes="64x64">
<link rel="apple-touch-icon" href="${base}apple-touch-icon.png">
${fonts}
<link rel="stylesheet" href="${base}style.css">
<script>(function(){var d=document.documentElement,t;d.classList.add("js");try{t=localStorage.getItem("asm-theme")}catch(e){}if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: light)").matches?"light":"dark";d.dataset.theme=t})()</script>
</head>
<body>
<div class="progress" aria-hidden="true"></div>
<div class="glow g1" aria-hidden="true"></div><div class="glow g2" aria-hidden="true"></div>
<a class="skip" href="#main">${lang === "en" ? "Skip to content" : lang === "fa" ? "رفتن به محتوا" : "منځپانګې ته تګ"}</a>
<header class="top">
  <div class="wrap top-in">
    <a class="brand" href="./"><img src="${base}laal-logo.webp" alt="Laal Community" width="11" height="24"><span dir="ltr">@laal/afghanistan-svg-map</span></a>
    <nav class="links" aria-label="${esc(t.nav.guide)}">
      <a href="#demo">${esc(t.nav.demo)}</a><a href="#start">${esc(t.nav.start)}</a><a href="#guide">${esc(t.nav.guide)}</a><a href="#api">${esc(t.nav.api)}</a><a href="#provinces">${esc(t.nav.provinces)}</a>
    </nav>
    <button class="theme" type="button" aria-label="${esc(t.theme)}" title="${esc(t.theme)}"><svg class="sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></svg><svg class="moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z"/></svg></button>
    <nav class="langs" aria-label="Language">
      ${LANGS.map((l) => `<a href="${href(l)}" hreflang="${T[l].htmlLang}" lang="${T[l].htmlLang}"${l === lang ? ' aria-current="page"' : ""}>${esc(T[l].langName)}</a>`).join("")}
    </nav>
  </div>
</header>

<main id="main">
<section class="hero wrap">
  <div class="hero-text">
    <p class="badge" dir="ltr"><span class="dot"></span><a href="${NPM}">v${esc(pkg.version)}</a> · MIT · TypeScript</p>
    <h1><span class="line">${esc(t.heroH1[0])}</span> <span class="line grad">${esc(t.heroH1[1])}</span></h1>
    <p class="lead">${esc(t.tagline)}</p>
    <div class="cta">
      <a class="btn primary" href="#start">${esc(t.ctaStart)}</a>
      <a class="btn" href="${REPO}">${esc(t.ctaGithub)}</a>
    </div>
    <div class="install-line" dir="ltr"><code><span class="prompt">$</span> npm install @laal/afghanistan-svg-map</code><button class="copy" type="button" data-text="npm install @laal/afghanistan-svg-map" data-copied="${esc(t.copied)}">${esc(t.copy)}</button></div>
  </div>
  <div class="hero-map" aria-hidden="true">${heroMap(lang)}</div>
</section>

<section class="wrap stats">${stats}</section>

<section id="demo" class="wrap demo">
  ${sectionHead(t.eyebrow.demo, t.demo.title, 1)}
  <p class="muted sub" data-reveal>${esc(t.demo.sample)}</p>
  <div class="demo-grid" data-reveal>
    <div class="map-card">
      <div class="toolbar" role="group" aria-label="${esc(t.demo.title)}">
        <label><input type="checkbox" data-opt="showLabels" checked><span>${esc(t.demo.labels)}</span></label>
        <label><input type="checkbox" data-opt="capitals"><span>${esc(t.demo.capitals)}</span></label>
        <label><input type="checkbox" data-opt="legend" checked><span>${esc(t.demo.legend)}</span></label>
        <label><input type="checkbox" data-opt="zoom" checked><span>${esc(t.demo.zoom)}</span></label>
      </div>
      <div id="map" class="map"><noscript>JavaScript</noscript></div>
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
  ${sectionHead(t.eyebrow.features, t.featuresTitle, 2)}
  <div class="features">
    ${t.features.map(([h, p], i) => `<div class="feature" data-reveal style="--d:${i % 4}"><span class="fi" dir="ltr">${String(i + 1).padStart(2, "0")}</span><h3>${esc(h)}</h3><p>${md(p)}</p></div>`).join("")}
  </div>
</section>

<section id="start" class="wrap">
  ${sectionHead(t.eyebrow.start, t.install, 3)}
  <div data-reveal>${codeBlock(CODE.install, t, "bash")}</div>
  <h3 data-reveal>${esc(t.quick)}</h3>
  <p data-reveal>${md(t.quickText)}</p>
  <div data-reveal>${codeBlock(CODE.quick(lang), t, "JavaScript")}</div>
  <p data-reveal>${md(t.mountText)}</p>
  <div data-reveal>${codeBlock(CODE.mount(lang), t, "JavaScript")}</div>
  <h3 data-reveal>${esc(t.react)}</h3>
  <p data-reveal>${md(t.reactText)}</p>
  <div data-reveal>${codeBlock(CODE.react(lang), t, "TSX")}</div>
</section>

<section id="guide" class="wrap">
  ${sectionHead(t.eyebrow.guide, t.guide, 4)}
  <h3 data-reveal>${esc(t.choropleth)}</h3>
  <p data-reveal>${md(t.choroplethText)}</p>
  <div data-reveal>${codeBlock(CODE.choropleth(lang, t.demo.legendTitle), t, "JavaScript")}</div>
  <p data-reveal>${md(t.choroplethRtl)}</p>
  <p data-reveal>${md(t.itemsText)}</p>
  <div data-reveal>${codeBlock(CODE.items, t, "JavaScript")}</div>
  <h3 data-reveal>${esc(t.zoom)}</h3>
  <p data-reveal>${md(t.zoomText)}</p>
  <div data-reveal>${codeBlock(CODE.zoom, t, "JavaScript")}</div>
  <p class="note" data-reveal>${md(t.zoomWheel)}</p>
  <h3 data-reveal>${esc(t.exportTitle)}</h3>
  <div data-reveal>${codeBlock(CODE.export, t, "JavaScript")}</div>
  <p data-reveal>${md(t.exportText)}</p>
  <h3 data-reveal>${esc(t.markers)}</h3>
  <p data-reveal>${md(t.markersText)}</p>
  <div data-reveal>${codeBlock(CODE.markers, t, "JavaScript")}</div>
  <h3 data-reveal>${esc(t.a11y)}</h3>
  <p data-reveal>${md(t.a11yText)}</p>
</section>

<section id="api" class="wrap">
  ${sectionHead(t.eyebrow.api, t.api, 5)}
  <h3 data-reveal>${esc(t.functionsTitle)}</h3>
  <div class="fns">${fnItems}</div>
  <h3 data-reveal>${esc(t.optionsTitle)}</h3>
  <div class="table-wrap" data-reveal><table>
    <thead><tr><th>${esc(t.colOption)}</th><th>${esc(t.colType)}</th><th>${esc(t.colDefault)}</th><th>${esc(t.colDesc)}</th></tr></thead>
    <tbody>${optionRows}</tbody>
  </table></div>
</section>

<section id="provinces" class="wrap">
  ${sectionHead(t.eyebrow.provinces, t.provinces, 6)}
  <p data-reveal>${esc(t.provincesText)}</p>
  <div class="table-wrap" data-reveal><table class="prov">
    <thead><tr><th>${esc(t.colCode)}</th><th>${esc(t.colEn)}</th><th>${esc(t.colFa)}</th><th>${esc(t.colPs)}</th><th>${esc(t.colCapital)}</th><th>${esc(t.colRegion)}</th></tr></thead>
    <tbody>${provinceRows}</tbody>
  </table></div>
</section>

<section class="wrap">
  <div class="sources" data-reveal>
    <h2>${esc(t.sources)}</h2>
    <p>${esc(t.sourcesText)}</p>
  </div>
</section>
</main>

<footer class="foot">
  <div class="wrap foot-in">
    <a class="laal" href="https://github.com/Laal-Community"><img src="${base}laal-logo.webp" alt="" width="17" height="36"><span><strong>Laal Community</strong><small>${esc(t.by)}</small></span></a>
    <p class="muted">${esc(t.footer)}</p>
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
for (const f of ["favicon.ico", "favicon.png", "apple-touch-icon.png", "icon-512.png", "og.png"])
  cpSync(`${root}site/${f}`, `${out}${f}`);
cpSync(`${root}site/laal-logo.webp`, `${out}laal-logo.webp`);
cpSync(`${root}dist/esm`, `${out}lib`, { recursive: true });
if (existsSync(`${root}docs/preview.png`)) cpSync(`${root}docs/preview.png`, `${out}preview.png`);
writeFileSync(`${out}.nojekyll`, "");
console.log(`wrote _site/ (${LANGS.join(", ")})`);
