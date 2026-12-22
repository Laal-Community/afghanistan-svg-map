import { getProvinceBBox, pathBBox, VIEWBOX_HEIGHT, VIEWBOX_WIDTH, PROVINCE_CODES } from "../src";

describe("bounding boxes", () => {
  it("handles absolute and relative commands", () => {
    expect(pathBBox("M10 10l5 0l0 5z")).toEqual({ x: 10, y: 10, width: 5, height: 5 });
    expect(pathBBox("M0 0L4 2H8V-3Z m1 1 2 2")).toEqual({ x: 0, y: -3, width: 8, height: 6 });
    expect(pathBBox("")).toEqual({ x: 0, y: 0, width: 0, height: 0 });
  });

  it("gives every province a box inside the map", () => {
    for (const code of PROVINCE_CODES) {
      const b = getProvinceBBox(code);
      expect(b.width).toBeGreaterThan(0);
      expect(b.x).toBeGreaterThanOrEqual(-1);
      expect(b.y).toBeGreaterThanOrEqual(-1);
      expect(b.x + b.width).toBeLessThanOrEqual(VIEWBOX_WIDTH + 1);
      expect(b.y + b.height).toBeLessThanOrEqual(VIEWBOX_HEIGHT + 1);
    }
    expect(getProvinceBBox("AF-KAB")).toBe(getProvinceBBox("AF-KAB")); // cached
  });
});
