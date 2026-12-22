/**
 * Export a map as a standalone SVG file or a PNG image.
 *
 * `exportSVG` works everywhere (Node too, when given a string);
 * `exportPNG` and `downloadMap` need a browser (Image + canvas).
 */

/** Options for `exportSVG`. */
export interface ExportSVGOptions {
  /** Keep the current zoom / pan. `false` exports the whole country. @default true */
  keepZoom?: boolean;
  /** Width of the exported image in px; height follows the map's aspect ratio. @default the map's viewBox width */
  width?: number;
  /** Paint a background colour behind the map (e.g. "#ffffff"). @default transparent */
  background?: string;
}

/** Options for `exportPNG`. */
export interface ExportPNGOptions extends ExportSVGOptions {
  /** Pixel density multiplier, e.g. 2 for a sharp image on retina screens. @default 2 */
  scale?: number;
}

/** Options for `downloadMap`. */
export interface DownloadOptions extends ExportPNGOptions {
  /** @default "png" */
  format?: "png" | "svg";
  /** File name without extension. @default "afghanistan-map" */
  filename?: string;
}

const CONTROLS = /<g class="afg-zoom-controls">(?:<g class="afg-zoom-btn"[\s\S]*?<\/g>)*<\/g>/g;
const XMLNS = "http://www.w3.org/2000/svg";

const viewBoxOf = (svg: string) => {
  const m = /viewBox="([^"]+)"/.exec(svg);
  const parts = (m?.[1] ?? "0 0 1000 793").split(/[\s,]+/).map(Number);
  return { w: parts[2] || 1000, h: parts[3] || 793 };
};

const escapeAttr = (v: string) => v.replace(/[<>"'&]/g, "");

/**
 * Returns a standalone SVG document (with an XML declaration) for a map:
 * the zoom buttons are removed, and the size becomes fixed pixels.
 *
 * @param source The `<svg>` element on the page, or a string from `createMap`.
 */
export const exportSVG = (source: SVGSVGElement | string, options: ExportSVGOptions = {}): string => {
  let svg: string;
  if (typeof source === "string") {
    svg = source;
  } else {
    const clone = source.cloneNode(true) as SVGSVGElement;
    clone.querySelectorAll(".afg-zoom-controls").forEach((n) => n.remove());
    if (options.keepZoom === false) clone.querySelector(".afg-viewport")?.removeAttribute("transform");
    if (options.keepZoom === false) clone.style.removeProperty("--afg-k");
    if (!clone.getAttribute("xmlns")) clone.setAttribute("xmlns", XMLNS);
    svg = new XMLSerializer().serializeToString(clone);
  }
  svg = svg.replace(CONTROLS, "");
  if (options.keepZoom === false) {
    svg = svg.replace(/(<g class="afg-viewport")\s+transform="[^"]*"/, "$1");
  }
  const { w, h } = viewBoxOf(svg);
  const width = options.width && options.width > 0 ? options.width : w;
  const height = Math.round(((width * h) / w) * 100) / 100;
  // Fixed size: "100%" means nothing outside a page.
  svg = svg.replace(/<svg\b([^>]*)>/, (_tag, attrs: string) => {
    const rest = attrs.replace(/\s(width|height)="[^"]*"/g, "");
    return `<svg${rest} width="${width}" height="${height}">`;
  });
  if (!/<svg[^>]*\sxmlns=/.test(svg)) svg = svg.replace("<svg", `<svg xmlns="${XMLNS}"`);
  if (options.background) {
    // Insert after <style> (or right after the opening tag) so it sits behind everything.
    const bg = `<rect class="afg-export-bg" x="0" y="0" width="${w}" height="${h}" fill="${escapeAttr(options.background)}"/>`;
    svg = svg.includes("</style>")
      ? svg.replace("</style>", `</style>${bg}`)
      : svg.replace(/(<svg\b[^>]*>)/, `$1${bg}`);
  }
  return `<?xml version="1.0" encoding="UTF-8"?>\n${svg}`;
};

/**
 * Renders a map to a PNG `Blob` (browser only).
 *
 * Fonts are not embedded: labels use fonts the browser already has. For Dari /
 * Pashto labels, load a font such as Vazirmatn on the page before exporting.
 */
export const exportPNG = (source: SVGSVGElement | string, options: ExportPNGOptions = {}): Promise<Blob> => {
  const svg = exportSVG(source, options);
  const { w, h } = viewBoxOf(svg);
  const width = options.width && options.width > 0 ? options.width : w;
  const scale = options.scale && options.scale > 0 ? options.scale : 2;
  const pxW = Math.round(width * scale);
  const pxH = Math.round(((width * h) / w) * scale);
  return new Promise((resolve, reject) => {
    if (typeof document === "undefined" || typeof Image === "undefined") {
      reject(new Error("exportPNG needs a browser (Image and canvas)"));
      return;
    }
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = pxW;
        canvas.height = pxH;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("exportPNG: canvas 2D context is not available");
        ctx.drawImage(img, 0, 0, pxW, pxH);
        canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("exportPNG: toBlob failed"))), "image/png");
      } catch (err) {
        reject(err);
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("exportPNG: the SVG could not be loaded as an image"));
    };
    img.src = url;
  });
};

/** Saves the map as a `.png` or `.svg` file (browser only). */
export const downloadMap = async (source: SVGSVGElement | string, options: DownloadOptions = {}): Promise<void> => {
  const format = options.format === "svg" ? "svg" : "png";
  const blob =
    format === "svg"
      ? new Blob([exportSVG(source, options)], { type: "image/svg+xml;charset=utf-8" })
      : await exportPNG(source, options);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${(options.filename ?? "afghanistan-map").replace(/[\\/:*?"<>|]/g, "-")}.${format}`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
};
