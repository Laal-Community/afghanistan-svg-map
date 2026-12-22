import { buildMapModel, createMap } from "../src";

const values = { "AF-KAB": 5, "AF-HER": 1, "AF-KAN": 3 } as const;

describe("legend", () => {
  it("is off by default and when there is nothing to explain", () => {
    expect(createMap({ values })).not.toContain("afg-legend");
    expect(buildMapModel({ legend: true }).legend).toBeUndefined();
  });

  it("draws a gradient from the lowest to the highest value", () => {
    const svg = createMap({ values, legend: { title: "Population" } });
    expect(svg).toContain('class="afg-legend"');
    expect(svg).toContain("<linearGradient");
    expect(svg).toContain(">Population</text>");
    const m = buildMapModel({ values, legend: true });
    expect(m.legend!.gradient!.leftLabel).toBe("1");
    expect(m.legend!.gradient!.rightLabel).toBe("5");
    // 31 provinces have no value, so a "No data" swatch is added
    expect(m.legend!.swatches.map((s) => s.label)).toEqual(["No data"]);
  });

  it("puts the low end on the right in Dari / Pashto and localizes No data", () => {
    const fa = buildMapModel({ values, legend: true, lang: "fa" }).legend!;
    expect(fa.rtl).toBe(true);
    expect(fa.gradient!.leftLabel).toBe("5");
    expect(fa.gradient!.rightLabel).toBe("1");
    expect(fa.swatches[0]!.label).toBe("بدون داده");
    expect(buildMapModel({ values, legend: true, lang: "ps" }).legend!.swatches[0]!.label).toBe("معلومات نشته");
    expect(createMap({ values, legend: { title: "جمعیت" }, lang: "fa" })).toMatch(
      /afg-legend-title[^>]*direction="rtl"/,
    );
  });

  it("supports equal classes, custom format, noData text and position", () => {
    const m = buildMapModel({
      values,
      legend: { steps: 2, format: (v) => v.toFixed(1), noData: "n/a", position: "top-left" },
    }).legend!;
    expect(m.gradient).toBeUndefined();
    expect(m.swatches.map((s) => s.label)).toEqual(["1.0 – 3.0", "3.0 – 5.0", "n/a"]);
    expect(m.x).toBe(12);
    expect(m.y).toBe(12);
    const right = buildMapModel({ values, legend: { position: "top-right" } }).legend!;
    expect(right.x + right.width).toBeCloseTo(988, 0);
    expect(buildMapModel({ values, legend: { steps: 99 } }).legend!.swatches).toHaveLength(11); // capped at 10 + no data
  });

  it("can hide the no-data swatch, and lists custom items", () => {
    expect(buildMapModel({ values, legend: { noData: false } }).legend!.swatches).toHaveLength(0);
    const m = buildMapModel({
      fills: { "AF-KAB": "#ff0000" },
      legend: {
        items: [
          { color: "#ff0000", label: "Capital" },
          { color: "#cccccc", label: "Other" },
        ],
      },
    }).legend!;
    expect(m.swatches.map((s) => [s.color, s.label])).toEqual([
      ["#ff0000", "Capital"],
      ["#cccccc", "Other"],
    ]);
  });

  it("has no automatic legend for a function colour scale", () => {
    expect(buildMapModel({ values, colorScale: () => "red", legend: true }).legend).toBeUndefined();
  });

  it("escapes legend text", () => {
    expect(createMap({ values, legend: { title: "<b>" } })).toContain("&lt;b&gt;");
  });
});
