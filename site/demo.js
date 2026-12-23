// Docs site behaviour: scroll animations, then the live demo, which uses the
// package's own ESM build copied to ./lib by scripts/build-site.mjs.
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const lang = document.documentElement.dataset.lang || "en";
const locale = lang === "en" ? "en" : `${lang}-AF`;
let nf;
try {
  nf = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
} catch {
  nf = new Intl.NumberFormat("en", { maximumFractionDigits: 1 });
}
const fmt = (v) => nf.format(v);

// ── reveal on scroll ─────────────────────────────────────────────────────
const countUp = (el) => {
  const target = Number(el.dataset.count);
  if (reduce || !target) return;
  const start = performance.now();
  const tick = (now) => {
    const k = Math.min(1, (now - start) / 1200);
    el.textContent = fmt(Math.round(target * (1 - Math.pow(1 - k, 3))));
    if (k < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
};
const io = new IntersectionObserver(
  (entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.classList.add("in");
      e.target.querySelectorAll("[data-count]").forEach(countUp);
      io.unobserve(e.target);
    }
  },
  { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
);
document.querySelectorAll("[data-reveal]").forEach((el) => io.observe(el));

// ── header, progress bar, active nav link ────────────────────────────────
const top = document.querySelector(".top");
const bar = document.querySelector(".progress");
const navLinks = [...document.querySelectorAll(".links a")];
const sections = navLinks.map((a) => document.querySelector(a.getAttribute("href"))).filter(Boolean);
let ticking = false;
const onScroll = () => {
  ticking = false;
  const y = scrollY;
  const max = document.documentElement.scrollHeight - innerHeight;
  bar.style.setProperty("--p", max > 0 ? (y / max).toFixed(4) : "0");
  top.classList.toggle("scrolled", y > 10);
  let current = null;
  for (const s of sections) if (s.getBoundingClientRect().top < innerHeight * 0.35) current = s;
  navLinks.forEach((a) => a.classList.toggle("active", current && a.getAttribute("href") === `#${current.id}`));
};
addEventListener(
  "scroll",
  () => {
    if (!ticking) requestAnimationFrame(onScroll);
    ticking = true;
  },
  { passive: true },
);
onScroll();

// ── glow that follows the pointer on feature cards ───────────────────────
document.querySelectorAll(".feature").forEach((card) => {
  card.addEventListener("pointermove", (e) => {
    const r = card.getBoundingClientRect();
    card.style.setProperty("--mx", `${e.clientX - r.left}px`);
    card.style.setProperty("--my", `${e.clientY - r.top}px`);
  });
});

// ── theme toggle ─────────────────────────────────────────────────────────
const root = document.documentElement;
const themeMeta = document.querySelector('meta[name="theme-color"]');
const setTheme = (theme) => {
  root.dataset.theme = theme;
  themeMeta?.setAttribute("content", theme === "light" ? "#fbf7f6" : "#090506");
  try {
    localStorage.setItem("asm-theme", theme);
  } catch {
    /* private mode */
  }
  document.querySelector(".theme")?.setAttribute("aria-pressed", String(theme === "light"));
  dispatchEvent(new CustomEvent("asm-theme", { detail: theme }));
};
themeMeta?.setAttribute("content", root.dataset.theme === "light" ? "#fbf7f6" : "#090506");
document.querySelector(".theme")?.setAttribute("aria-pressed", String(root.dataset.theme === "light"));
document.querySelector(".theme")?.addEventListener("click", () => {
  const next = root.dataset.theme === "light" ? "dark" : "light";
  if (document.startViewTransition && !reduce) document.startViewTransition(() => setTheme(next));
  else setTheme(next);
});

// ── copy buttons ─────────────────────────────────────────────────────────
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

// ── live demo ────────────────────────────────────────────────────────────
const { mountMap, PROVINCES, downloadMap } = await import(new URL("./lib/index.js", import.meta.url).href);
const s = JSON.parse(document.getElementById("demo-strings").textContent);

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

const PALETTES = {
  dark: {
    colorScale: { from: "#3b1219", to: "#ff3355" },
    background: "#1a0c0f",
    noDataColor: "#241a1c",
    borders: "#090506",
    hoverColor: "#ff8a9c",
    labelColor: "#fbeff1",
    selectedColor: "#ffd0d8",
    capital: "#ffffff",
  },
  light: {
    colorScale: { from: "#fde4e8", to: "#9b0c25" },
    background: "#ffffff",
    noDataColor: "#efe7e9",
    borders: "#ffffff",
    hoverColor: "#f59e0b",
    labelColor: "#2a1015",
    selectedColor: "#1c0b0f",
    capital: "#1c0b0f",
  },
};

const options = () => {
  const c = PALETTES[root.dataset.theme === "light" ? "light" : "dark"];
  return {
    lang,
    size: "responsive",
    values,
    colorScale: c.colorScale,
    background: c.background,
    noDataColor: c.noDataColor,
    borders: c.borders,
    borderWidth: 1,
    hoverColor: c.hoverColor,
    labelColor: c.labelColor,
    showLabels: opts.showLabels,
    capitals: opts.capitals ? { color: c.capital } : false,
    legend: opts.legend ? { title: s.legendTitle, format: fmt } : false,
    zoom: opts.zoom,
    selected,
    selectedColor: c.selectedColor,
    tooltip: (p, v) => (v === undefined ? p.name[lang] : `${p.name[lang]}: ${fmt(v)}`),
  };
};

const show = (p) => {
  const v = values[p.code];
  const other = ["en", "fa", "ps"].filter((l) => l !== lang).map((l) => p.name[l]);
  const box = document.createElement("div");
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
  box.append(h, names, dl);
  info.replaceChildren(...box.childNodes);
  info.style.animation = "none";
  void info.offsetWidth; // restart the fade
  info.style.animation = "";
};

const bg = () => (root.dataset.theme === "light" ? "#ffffff" : "#090506");

const map = mountMap(el, {
  ...options(),
  onClick: (p) => {
    selected = p.code;
    map.update(options());
    show(p);
  },
});

addEventListener("asm-theme", () => map.update(options()));

document.querySelectorAll("[data-opt]").forEach((input) => {
  input.addEventListener("change", () => {
    opts[input.dataset.opt] = input.checked;
    map.update(options());
  });
});

document
  .querySelector('[data-action="png"]')
  .addEventListener("click", () =>
    downloadMap(map.svg, { format: "png", scale: 2, background: bg(), filename: "afghanistan-map" }),
  );
document
  .querySelector('[data-action="svg"]')
  .addEventListener("click", () =>
    downloadMap(map.svg, { format: "svg", background: bg(), filename: "afghanistan-map" }),
  );
document.querySelector('[data-action="reset"]').addEventListener("click", () => {
  map.zoom?.reset();
  selected = undefined;
  map.update(options());
  const p = document.createElement("p");
  p.className = "muted";
  p.textContent = s.pick;
  info.replaceChildren(p);
});
