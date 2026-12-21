import { createMap, MAP_DESCRIPTIONS, MAP_TITLES } from "../src";

const parse = (svg: string) => new DOMParser().parseFromString(svg, "image/svg+xml");

describe("accessibility markup", () => {
  it("makes every province a focusable button with a localized name", () => {
    const doc = parse(createMap({ lang: "fa", values: { "AF-KAB": 5 } }));
    const svg = doc.documentElement;
    expect(svg.getAttribute("role")).toBe("group");
    const titleId = svg.getAttribute("aria-labelledby")!;
    const descId = svg.getAttribute("aria-describedby")!;
    expect(doc.getElementById(titleId)?.textContent).toBe(MAP_TITLES.fa);
    expect(doc.getElementById(descId)?.textContent).toBe(MAP_DESCRIPTIONS.fa);
    const paths = Array.from(doc.querySelectorAll("path[data-code]"));
    expect(paths).toHaveLength(34);
    for (const p of paths) {
      expect(p.getAttribute("tabindex")).toBe("0");
      expect(p.getAttribute("role")).toBe("button");
      expect(p.getAttribute("aria-pressed")).toBe("false");
      expect(p.getAttribute("aria-label")).toBeTruthy();
    }
    expect(doc.getElementById("AF-KAB")?.getAttribute("aria-label")).toBe("کابل: 5");
    expect(doc.getElementById("AF-HER")?.getAttribute("aria-label")).toBe("هرات");
  });

  it("uses Pashto and English names in aria-label", () => {
    expect(
      parse(createMap({ lang: "ps" }))
        .getElementById("AF-KAN")
        ?.getAttribute("aria-label"),
    ).toBe("کندهار");
    expect(parse(createMap()).getElementById("AF-KAN")?.getAttribute("aria-label")).toBe("Kandahar");
  });

  it("ships a visible :focus-visible style in the focus colour", () => {
    const svg = createMap({ focusColor: "#ff00ff" });
    expect(svg).toMatch(/\.afg-province:focus-visible\{[^}]*stroke:#ff00ff/);
  });

  it("keyboard: false renders a static image with no tab stops", () => {
    const doc = parse(createMap({ keyboard: false, selected: "AF-KAB" }));
    expect(doc.documentElement.getAttribute("role")).toBe("img");
    expect(doc.querySelectorAll("[tabindex]")).toHaveLength(0);
    expect(doc.querySelectorAll("[role=button]")).toHaveLength(0);
    expect(doc.getElementById("AF-KAB")?.hasAttribute("aria-pressed")).toBe(false);
    expect(doc.getElementById("AF-KAB")?.getAttribute("aria-label")).toBe("Kabul");
    expect(createMap({ keyboard: false })).not.toContain("focus-visible");
  });

  it("keeps capital markers out of the tab order without a capital handler", () => {
    const doc = parse(createMap({ capitals: true }));
    expect(doc.querySelectorAll("[data-capital][tabindex]")).toHaveLength(0);
  });

  it("supports a custom description and keeps title/desc ids unique per map", () => {
    const a = parse(createMap({ description: "Population by province" }));
    const b = parse(createMap());
    const id = (d: Document) => d.documentElement.getAttribute("aria-describedby");
    expect(a.getElementById(id(a)!)?.textContent).toBe("Population by province");
    expect(id(a)).not.toBe(id(b));
  });
});
