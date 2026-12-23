// Live demo on the documentation site. Uses the package's own ESM build,
// copied to ./lib by scripts/build-site.mjs.
const { mountMap, PROVINCES, downloadMap } = await import(new URL("./lib/index.js", import.meta.url).href);

const lang = document.documentElement.dataset.lang || "en";
const s = JSON.parse(document.getElementById("demo-strings").textContent);
const locale = lang === "en" ? "en" : `${lang}-AF`;
let nf;
try {
  nf = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
} catch {
  nf = new Intl.NumberFormat("en", { maximumFractionDigits: 1 });
}
const fmt = (v) => nf.format(v);

// Sample values (not real statistics): a stable pseudo-random number per province.
const values = {};
for (const p of PROVINCES) {
  let h = 0;
  for (const c of p.code) h = (h * 31 + c.charCodeAt(0)) % 997;
  if (p.code === "AF-NUR" || p.code === "AF-DAY") continue; // show the "No data" swatch
  values[p.code] = Math.round((1 + (h % 90) / 10) * 10) / 10;
}

const el = document.getElementById("map");
const info = document.getElementById("info");
const opts = { showLabels: true, capitals: false, legend: true, zoom: true };
let selected;

const options = () => ({
  lang,
  size: "responsive",
  values,
  colorScale: { from: "#dbeafe", to: "#1e3a8a" },
  background: "#ffffff",
  borders: "#475569",
  showLabels: opts.showLabels,
  capitals: opts.capitals,
  legend: opts.legend ? { title: s.legendTitle, format: fmt } : false,
  zoom: opts.zoom,
  selected,
  selectedColor: "#f59e0b",
  tooltip: (p, v) => (v === undefined ? p.name[lang] : `${p.name[lang]}: ${fmt(v)}`),
});

const show = (p) => {
  const v = values[p.code];
  const other = ["en", "fa", "ps"].filter((l) => l !== lang).map((l) => p.name[l]);
  info.innerHTML = "";
  const h = document.createElement("h3");
  h.textContent = p.name[lang];
  const names = document.createElement("p");
  names.className = "names";
  names.textContent = other.join(" · ");
  const dl = document.createElement("dl");
  const row = (k, val, ltr) => {
    const dt = document.createElement("dt");
    dt.textContent = k;
    const dd = document.createElement("dd");
    dd.textContent = val;
    if (ltr) dd.dir = "ltr";
    dl.append(dt, dd);
  };
  row(s.code, p.code, true);
  row(s.capital, p.capital.name[lang]);
  row(s.region, s.regions[p.region] || p.region);
  row(s.value, v === undefined ? "—" : fmt(v));
  info.append(h, names, dl);
};

const map = mountMap(el, {
  ...options(),
  onClick: (p) => {
    selected = p.code;
    map.update(options());
    show(p);
  },
});

document.querySelectorAll("[data-opt]").forEach((input) => {
  input.addEventListener("change", () => {
    opts[input.dataset.opt] = input.checked;
    map.update(options());
  });
});

document
  .querySelector('[data-action="png"]')
  .addEventListener("click", () =>
    downloadMap(map.svg, { format: "png", scale: 2, background: "#ffffff", filename: "afghanistan-map" }),
  );
document
  .querySelector('[data-action="svg"]')
  .addEventListener("click", () =>
    downloadMap(map.svg, { format: "svg", background: "#ffffff", filename: "afghanistan-map" }),
  );
document.querySelector('[data-action="reset"]').addEventListener("click", () => {
  map.zoom?.reset();
  selected = undefined;
  map.update(options());
  info.innerHTML = `<p class="muted"></p>`;
  info.firstChild.textContent = s.pick;
});

// Copy buttons on code blocks and the install line.
document.addEventListener("click", async (e) => {
  const btn = e.target.closest(".copy");
  if (!btn) return;
  const text = btn.dataset.text ?? btn.closest(".code")?.querySelector("pre")?.textContent ?? "";
  try {
    await navigator.clipboard.writeText(text);
    const old = btn.textContent;
    btn.textContent = btn.dataset.copied;
    setTimeout(() => (btn.textContent = old), 1400);
  } catch {
    /* clipboard not available */
  }
});
