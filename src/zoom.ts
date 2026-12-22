/**
 * Zoom and pan for a rendered map (browser only).
 *
 * The map's layers live in `<g class="afg-viewport">`; zooming sets a
 * `translate(x y) scale(k)` transform on that group, so the legend and the
 * zoom buttons stay put. `--afg-k` on the `<svg>` lets the stylesheet keep
 * borders and labels the same size on screen.
 */
import { getProvinceBBox } from "./bbox.js";
import type { BBox } from "./bbox.js";
import type { ProvinceCode } from "./data/provinces.js";
import type { ZoomOptions } from "./types.js";

/** A zoom state: scale factor `k`, then the translation in viewBox units. */
export interface ZoomView {
  k: number;
  x: number;
  y: number;
}

/** Options for `attachZoom`. */
export interface AttachZoomOptions extends ZoomOptions {
  /** Called after every change of the view. */
  onZoom?: (view: ZoomView) => void;
}

/** Controls returned by `attachZoom`, `mountMap(...).zoom` and the React `zoomRef`. */
export interface ZoomController {
  zoomIn(): void;
  zoomOut(): void;
  /** Back to the whole country. */
  reset(): void;
  /** Fits one or more provinces in view. `padding` is a fraction of their size. @default 0.15 */
  zoomTo(codes: ProvinceCode | readonly ProvinceCode[], options?: { padding?: number }): void;
  /** Sets the view directly (it is clamped to the allowed range). */
  setView(view: Partial<ZoomView>): void;
  getView(): ZoomView;
  /** Removes the listeners; the current view stays drawn. */
  destroy(): void;
}

const IDENTITY: ZoomView = { k: 1, x: 0, y: 0 };

/**
 * Adds wheel, drag, pinch, keyboard and button zoom to an SVG made by
 * `createMap({ zoom: true })` (or any map with a `.afg-viewport` group).
 *
 * @example
 * container.innerHTML = createMap({ zoom: true });
 * const zoom = attachZoom(container.querySelector("svg")!);
 * zoom.zoomTo("AF-KAB");
 */
export const attachZoom = (
  svg: SVGSVGElement,
  options: AttachZoomOptions = {},
  initial: ZoomView = IDENTITY,
): ZoomController => {
  const viewport = svg.querySelector(".afg-viewport");
  if (!viewport) throw new Error('attachZoom: the SVG has no <g class="afg-viewport">; render it with createMap()');

  const vb = (svg.getAttribute("viewBox") ?? "0 0 1000 793").split(/[\s,]+/).map(Number);
  const W = vb[2] || 1000;
  const H = vb[3] || 793;
  const min = Number.isFinite(options.min) && options.min! > 0 ? options.min! : 1;
  const max = Number.isFinite(options.max) && options.max! >= min ? options.max! : Math.max(8, min);
  const step = Number.isFinite(options.step) && options.step! > 1 ? options.step! : 1.5;
  const win = svg.ownerDocument?.defaultView ?? null;

  let view: ZoomView = { ...IDENTITY };

  const clamp = (v: ZoomView): ZoomView => {
    const k = Math.min(max, Math.max(min, Number.isFinite(v.k) ? v.k : 1));
    const fit = (t: number, size: number) => {
      const span = size * k;
      if (span <= size) return (size - span) / 2; // smaller than the frame: centre it
      return Math.min(0, Math.max(size - span, Number.isFinite(t) ? t : 0));
    };
    return { k, x: fit(v.x, W), y: fit(v.y, H) };
  };

  const apply = (next: ZoomView) => {
    view = clamp(next);
    const r = (n: number) => Math.round(n * 1000) / 1000;
    if (view.k === 1 && view.x === 0 && view.y === 0) viewport.removeAttribute("transform");
    else viewport.setAttribute("transform", `translate(${r(view.x)} ${r(view.y)}) scale(${r(view.k)})`);
    svg.style.setProperty("--afg-k", String(r(view.k)));
    svg.classList.toggle("afg-zoomed", view.k > 1);
    options.onZoom?.({ ...view });
  };

  /** Zooms by `factor` keeping the viewBox point (px, py) fixed. */
  const zoomAt = (factor: number, px = W / 2, py = H / 2) => {
    const k = Math.min(max, Math.max(min, view.k * factor));
    const ratio = k / view.k;
    apply({ k, x: px - (px - view.x) * ratio, y: py - (py - view.y) * ratio });
  };

  /** Screen → viewBox scale and offset (preserveAspectRatio="xMidYMid meet"). */
  const frame = () => {
    const rect = svg.getBoundingClientRect();
    if (!rect.width) return undefined;
    const s = rect.height ? Math.min(rect.width / W, rect.height / H) : rect.width / W;
    return { rect, s, ox: (rect.width - W * s) / 2, oy: rect.height ? (rect.height - H * s) / 2 : 0 };
  };
  const toViewBox = (clientX: number, clientY: number) => {
    const f = frame();
    if (!f) return { x: W / 2, y: H / 2 };
    return { x: (clientX - f.rect.left - f.ox) / f.s, y: (clientY - f.rect.top - f.oy) / f.s };
  };

  const zoomTo: ZoomController["zoomTo"] = (codes, opts = {}) => {
    const list = typeof codes === "string" ? [codes] : [...codes];
    const boxes = list.map((c) => getProvinceBBox(c)).filter((b): b is BBox => !!b && b.width > 0);
    if (!boxes.length) return;
    const x0 = Math.min(...boxes.map((b) => b.x));
    const y0 = Math.min(...boxes.map((b) => b.y));
    const x1 = Math.max(...boxes.map((b) => b.x + b.width));
    const y1 = Math.max(...boxes.map((b) => b.y + b.height));
    const pad = Number.isFinite(opts.padding) && opts.padding! >= 0 ? opts.padding! : 0.15;
    const bw = (x1 - x0) * (1 + pad * 2) || 1;
    const bh = (y1 - y0) * (1 + pad * 2) || 1;
    const k = Math.min(max, Math.max(min, Math.min(W / bw, H / bh)));
    apply({ k, x: W / 2 - ((x0 + x1) / 2) * k, y: H / 2 - ((y0 + y1) / 2) * k });
  };

  const run = (action: string | null) => {
    if (action === "in") zoomAt(step);
    else if (action === "out") zoomAt(1 / step);
    else if (action === "reset") apply(IDENTITY);
  };

  // ── wheel ──────────────────────────────────────────────────────────────
  const onWheel = (e: Event) => {
    const we = e as WheelEvent;
    if (!we.deltaY) return;
    e.preventDefault();
    const unit = we.deltaMode === 1 ? 16 : we.deltaMode === 2 ? 400 : 1;
    const p = toViewBox(we.clientX, we.clientY);
    zoomAt(Math.exp(-we.deltaY * unit * 0.002), p.x, p.y);
  };

  // ── drag and pinch (pointer events) ─────────────────────────────────────
  const pointers = new Map<number, { x: number; y: number }>();
  let moved = 0;
  let suppressClick = false;
  let pinch: { dist: number } | undefined;

  const onPointerDown = (e: Event) => {
    const pe = e as PointerEvent;
    if (pe.pointerType === "mouse" && pe.button !== 0) return;
    if ((pe.target as Element | null)?.closest?.(".afg-zoom-controls, .afg-legend")) return;
    pointers.set(pe.pointerId, { x: pe.clientX, y: pe.clientY });
    if (pointers.size === 1) {
      moved = 0;
      win?.addEventListener("pointermove", onPointerMove);
      win?.addEventListener("pointerup", onPointerUp);
      win?.addEventListener("pointercancel", onPointerUp);
    }
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinch = { dist: Math.hypot(a!.x - b!.x, a!.y - b!.y) || 1 };
    }
  };
  const onPointerMove = (e: Event) => {
    const pe = e as PointerEvent;
    const prev = pointers.get(pe.pointerId);
    if (!prev) return;
    const f = frame();
    const s = f?.s || 1;
    if (pointers.size >= 2 && pinch) {
      pointers.set(pe.pointerId, { x: pe.clientX, y: pe.clientY });
      const [a, b] = [...pointers.values()];
      const dist = Math.hypot(a!.x - b!.x, a!.y - b!.y) || 1;
      const mid = toViewBox((a!.x + b!.x) / 2, (a!.y + b!.y) / 2);
      zoomAt(dist / pinch.dist, mid.x, mid.y);
      pinch.dist = dist;
      moved += 10;
      return;
    }
    const dx = pe.clientX - prev.x;
    const dy = pe.clientY - prev.y;
    pointers.set(pe.pointerId, { x: pe.clientX, y: pe.clientY });
    moved += Math.abs(dx) + Math.abs(dy);
    if (view.k > 1) apply({ k: view.k, x: view.x + dx / s, y: view.y + dy / s });
  };
  const onPointerUp = (e: Event) => {
    pointers.delete((e as PointerEvent).pointerId);
    if (pointers.size < 2) pinch = undefined;
    if (pointers.size === 0) {
      // A drag ends with a click on whatever is under the pointer: swallow it.
      if (moved > 4) suppressClick = true;
      win?.removeEventListener("pointermove", onPointerMove);
      win?.removeEventListener("pointerup", onPointerUp);
      win?.removeEventListener("pointercancel", onPointerUp);
    }
  };

  const onClickCapture = (e: Event) => {
    if (suppressClick) {
      suppressClick = false;
      e.stopPropagation();
      e.preventDefault();
      return;
    }
    const btn = (e.target as Element | null)?.closest?.("[data-zoom]");
    if (btn && svg.contains(btn)) {
      e.stopPropagation();
      run(btn.getAttribute("data-zoom"));
    }
  };

  // ── keyboard ───────────────────────────────────────────────────────────
  const onKeyDown = (e: Event) => {
    const ke = e as KeyboardEvent;
    if (ke.ctrlKey || ke.metaKey || ke.altKey) return;
    const btn = (ke.target as Element | null)?.closest?.("[data-zoom]");
    if (btn && (ke.key === "Enter" || ke.key === " " || ke.key === "Spacebar")) {
      e.preventDefault();
      e.stopPropagation();
      if (!ke.repeat) run(btn.getAttribute("data-zoom"));
      return;
    }
    const pan = 60 / view.k;
    switch (ke.key) {
      case "+":
      case "=":
        run("in");
        break;
      case "-":
      case "_":
        run("out");
        break;
      case "0":
        run("reset");
        break;
      case "ArrowLeft":
        if (view.k <= 1) return;
        apply({ ...view, x: view.x + pan * view.k });
        break;
      case "ArrowRight":
        if (view.k <= 1) return;
        apply({ ...view, x: view.x - pan * view.k });
        break;
      case "ArrowUp":
        if (view.k <= 1) return;
        apply({ ...view, y: view.y + pan * view.k });
        break;
      case "ArrowDown":
        if (view.k <= 1) return;
        apply({ ...view, y: view.y - pan * view.k });
        break;
      default:
        return;
    }
    e.preventDefault();
  };

  if (options.wheel !== false) svg.addEventListener("wheel", onWheel, { passive: false });
  svg.addEventListener("pointerdown", onPointerDown);
  svg.addEventListener("click", onClickCapture, true);
  svg.addEventListener("keydown", onKeyDown);
  apply(initial);

  return {
    zoomIn: () => run("in"),
    zoomOut: () => run("out"),
    reset: () => run("reset"),
    zoomTo,
    setView: (v) => apply({ ...view, ...v }),
    getView: () => ({ ...view }),
    destroy() {
      svg.removeEventListener("wheel", onWheel);
      svg.removeEventListener("pointerdown", onPointerDown);
      svg.removeEventListener("click", onClickCapture, true);
      svg.removeEventListener("keydown", onKeyDown);
      win?.removeEventListener("pointermove", onPointerMove);
      win?.removeEventListener("pointerup", onPointerUp);
      win?.removeEventListener("pointercancel", onPointerUp);
      pointers.clear();
    },
  };
};
