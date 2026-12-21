/** Parses `#rgb` / `#rrggbb` into `[r, g, b]`, or returns `undefined`. */
export const parseHex = (hex: string): [number, number, number] | undefined => {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return undefined;
  let h = m[1]!;
  if (h.length === 3)
    h = h
      .split("")
      .map((c) => c + c)
      .join("");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
};

const toHex = (rgb: readonly number[]): string =>
  "#" +
  rgb
    .map((v) =>
      Math.round(Math.min(255, Math.max(0, v)))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");

/**
 * Linearly interpolates between two hex colours. `t` is clamped to 0…1.
 * @throws {Error} if either colour is not a hex colour.
 */
export const interpolateColor = (from: string, to: string, t: number): string => {
  const a = parseHex(from);
  const b = parseHex(to);
  if (!a || !b) throw new Error(`colorScale needs hex colours (#rgb or #rrggbb), got "${from}" and "${to}"`);
  const k = Number.isFinite(t) ? Math.min(1, Math.max(0, t)) : 0;
  return toHex(a.map((v, i) => v + (b[i]! - v) * k));
};

/**
 * Strips characters that could break out of an attribute or a `<style>`
 * block. Every colour that reaches the markup goes through this.
 */
export const safeCss = (value: string): string => value.replace(/[<>{};"'\\`]/g, "").trim();
