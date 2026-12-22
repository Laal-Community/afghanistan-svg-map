import { GEOMETRY } from "./data/geometry.js";
import type { ProvinceCode } from "./data/provinces.js";

/** An axis-aligned box in the map's viewBox space. */
export interface BBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Bounding box of SVG path data made of move / line / close commands
 * (`M m L l H h V v Z z`), which is all the generated geometry uses.
 */
export const pathBBox = (d: string): BBox => {
  const tokens = d.match(/[MmLlHhVvZz]|-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/g) ?? [];
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let x = 0;
  let y = 0;
  let startX = 0;
  let startY = 0;
  let cmd = "M";
  const add = () => {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  };
  for (let i = 0; i < tokens.length;) {
    const t = tokens[i]!;
    if (/[A-Za-z]/.test(t)) {
      cmd = t;
      i++;
      if (cmd === "Z" || cmd === "z") {
        x = startX;
        y = startY;
      }
      continue;
    }
    const n = Number(t);
    switch (cmd) {
      case "M":
      case "m": {
        const ny = Number(tokens[i + 1]);
        if (cmd === "m") {
          x += n;
          y += ny;
        } else {
          x = n;
          y = ny;
        }
        startX = x;
        startY = y;
        add();
        i += 2;
        // Further pairs after a move are implicit line-tos.
        cmd = cmd === "m" ? "l" : "L";
        break;
      }
      case "L":
      case "l": {
        const ny = Number(tokens[i + 1]);
        if (cmd === "l") {
          x += n;
          y += ny;
        } else {
          x = n;
          y = ny;
        }
        add();
        i += 2;
        break;
      }
      case "H":
      case "h":
        x = cmd === "h" ? x + n : n;
        add();
        i++;
        break;
      case "V":
      case "v":
        y = cmd === "v" ? y + n : n;
        add();
        i++;
        break;
      default:
        i++;
    }
  }
  if (!Number.isFinite(minX)) return { x: 0, y: 0, width: 0, height: 0 };
  const r = (v: number) => Math.round(v * 100) / 100;
  return { x: r(minX), y: r(minY), width: r(maxX - minX), height: r(maxY - minY) };
};

const cache = new Map<ProvinceCode, BBox>();

/** Bounding box of a province in the map's viewBox space. */
export const getProvinceBBox = (code: ProvinceCode): BBox => {
  let box = cache.get(code);
  if (!box) {
    const g = GEOMETRY[code];
    box = g ? pathBBox(g.d) : { x: 0, y: 0, width: 0, height: 0 };
    cache.set(code, box);
  }
  return box;
};
