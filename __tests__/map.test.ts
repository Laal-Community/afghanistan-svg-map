import createMapDefault, {
  buildMapModel,
  calculateViewportDimensions,
  createMap,
  interpolateColor,
  PROVINCES,
} from "../src";

const parse = (svg: string) => new DOMParser().parseFromString(svg, "image/svg+xml");

describe("createMap", () => {
  it("returns a well-formed SVG with all 34 provinces", () => {
    const svg = createMap();
    const doc = parse(svg);
    expect(doc.getElementsByTagName("parsererror")).toHaveLength(0);
    const paths = doc.querySelectorAll("path[data-code]");
    expect(paths).toHaveLength(34);
    expect(doc.getElementById("AF-KAB")?.getAttribute("data-name")).toBe("Kabul");
    expect(doc.documentElement.getAttribute("viewBox")).toMatch(/^0 0 1000 \d+$/);
    expect(createMapDefault).toBe(createMap);
  });

  it("applies colours, borders and size presets like svg-world-maps", () => {
    const doc = parse(createMap({ background: "#abcdef", borders: "#123456", size: "sm", hoverColor: "#ff0000" }));
    expect(doc.getElementById("AF-HER")?.getAttribute("fill")).toBe("#abcdef");
    expect(doc.querySelector("g.afg-provinces")?.getAttribute("stroke")).toBe("#123456");
    expect(doc.documentElement.getAttribute("width")).toBe("500");
    expect(doc.querySelector("style")?.textContent).toContain("fill:#ff0000");
  });

  it("supports numeric and responsive sizes", () => {
    expect(calculateViewportDimensions(2).width).toBe("2000");
    expect(calculateViewportDimensions("responsive")).toEqual({ width: "100%" });
    const doc = parse(createMap({ size: "responsive" }));
    expect(doc.documentElement.getAttribute("width")).toBe("100%");
    expect(doc.documentElement.hasAttribute("height")).toBe(false);
  });

  it("adds native tooltips by default and can turn them off", () => {
    expect(parse(createMap()).querySelector("#AF-KAN > title")?.textContent).toBe("Kandahar");
    expect(parse(createMap({ showTooltip: false })).querySelector("#AF-KAN > title")).toBeNull();
    const custom = parse(createMap({ tooltip: (p, v) => `${p.name.en} (${p.capital.name.en}) ${v ?? "-"}` }));
    expect(custom.querySelector("#AF-KAN > title")?.textContent).toBe("Kandahar (Kandahar) -");
  });

  it("renders labels and capitals in Dari / Pashto with RTL direction", () => {
    const fa = parse(createMap({ lang: "fa", showLabels: true, capitals: { showNames: true } }));
    expect(fa.documentElement.getAttribute("lang")).toBe("fa-AF");
    const label = fa.querySelector('text.afg-label[data-code="AF-KAB"]');
    expect(label?.textContent).toBe("کابل");
    expect(label?.getAttribute("direction")).toBe("rtl");
    expect(fa.querySelectorAll("[data-capital]")).toHaveLength(34);
    expect(fa.querySelector('text.afg-capital-name[data-code="AF-BAL"]')?.textContent).toBe("مزار شریف");
    const ps = parse(createMap({ lang: "ps", showLabels: true }));
    expect(ps.querySelector('text.afg-label[data-code="AF-NAN"]')?.textContent).toBe("ننګرهار");
    expect(ps.querySelector("#AF-KAN")?.getAttribute("data-name")).toBe("کندهار");
    expect(ps.querySelector("#AF-KAN")?.getAttribute("data-name-en")).toBe("Kandahar");
  });

  it("colours provinces by value (choropleth)", () => {
    const doc = parse(
      createMap({
        values: { "AF-KAB": 10, "AF-HER": 0, "AF-BAL": 5 },
        colorScale: { from: "#000000", to: "#ffffff" },
        noDataColor: "#eeeeee",
      }),
    );
    expect(doc.getElementById("AF-HER")?.getAttribute("fill")).toBe("#000000");
    expect(doc.getElementById("AF-KAB")?.getAttribute("fill")).toBe("#ffffff");
    expect(doc.getElementById("AF-BAL")?.getAttribute("fill")).toBe("#808080");
    expect(doc.getElementById("AF-KAN")?.getAttribute("fill")).toBe("#eeeeee");
    expect(doc.getElementById("AF-BAL")?.getAttribute("data-value")).toBe("5");
    expect(doc.querySelector("#AF-BAL > title")?.textContent).toBe("Balkh: 5");
  });

  it("accepts a colour function, fixed fills and selection (in that priority)", () => {
    const doc = parse(
      createMap({
        values: { "AF-KAB": 1, "AF-HER": 2 },
        colorScale: (v) => (v > 1 ? "red" : "blue"),
        fills: { "AF-HER": "green" },
        selected: ["AF-KAB"],
        selectedColor: "gold",
      }),
    );
    expect(doc.getElementById("AF-HER")?.getAttribute("fill")).toBe("green");
    expect(doc.getElementById("AF-KAB")?.getAttribute("fill")).toBe("gold");
    expect(doc.getElementById("AF-KAB")?.getAttribute("aria-pressed")).toBe("true");
    expect(doc.getElementById("AF-HER")?.getAttribute("aria-pressed")).toBe("false");
    expect(doc.getElementById("AF-KAB")?.getAttribute("class")).toContain("afg-selected");
  });

  it("rejects non-hex colours in a linear colour scale", () => {
    expect(() => createMap({ values: { "AF-KAB": 1 }, colorScale: { from: "red", to: "blue" } })).toThrow(/hex/);
  });

  it("places custom markers by lon/lat", () => {
    const doc = parse(createMap({ markers: [{ lon: 69.17, lat: 34.53, label: "Kabul airport", id: "kbl" }] }));
    const m = doc.querySelector("circle.afg-marker");
    expect(m?.getAttribute("data-marker-id")).toBe("kbl");
    expect(m?.querySelector("title")?.textContent).toBe("Kabul airport");
  });

  it("supports idPrefix and gives each map its own CSS class", () => {
    const a = parse(createMap({ idPrefix: "m1-" }));
    expect(a.getElementById("m1-AF-KAB")?.getAttribute("data-code")).toBe("AF-KAB");
    const cls = (svg: string) => parse(svg).documentElement.getAttribute("class")!.split(" ")[0];
    expect(cls(createMap())).not.toBe(cls(createMap()));
  });

  it("escapes user-supplied text and strips CSS injection", () => {
    const svg = createMap({ title: `<script>"x"</script>`, hoverColor: "red}</style><script>", tooltip: () => "<b>&" });
    expect(svg).not.toContain("<script>");
    expect(svg).toContain("&lt;b&gt;&amp;");
    expect(parse(svg).getElementsByTagName("parsererror")).toHaveLength(0);
  });

  it("moves a label off its capital marker when both are shown", () => {
    const m = buildMapModel({ showLabels: true, capitals: true });
    for (const l of m.labels) {
      const c = m.capitals.find((x) => x.code === l.code)!;
      const overlaps =
        Math.abs(l.x - c.x) < (l.text.length * 11 * 0.55) / 2 + c.r && Math.abs(l.y - c.y) < 11 * 0.6 + c.r;
      expect(overlaps).toBe(false);
    }
  });

  it("buildMapModel has one entry per province", () => {
    const m = buildMapModel({}, "x");
    expect(m.provinces.map((p) => p.code)).toEqual(PROVINCES.map((p) => p.code));
    expect(m.className.startsWith("afg-map-x")).toBe(true);
  });

  it("interpolateColor", () => {
    expect(interpolateColor("#000", "#fff", 0.5)).toBe("#808080");
    expect(interpolateColor("#000000", "#ffffff", 2)).toBe("#ffffff");
  });
});
