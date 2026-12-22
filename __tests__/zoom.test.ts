import { attachZoom, createMap, mountMap } from "../src";

const pointer = (type: string, id: number, x: number, y: number) => {
  const e = new MouseEvent(type, { bubbles: true, clientX: x, clientY: y, button: 0 });
  Object.defineProperty(e, "pointerId", { value: id });
  Object.defineProperty(e, "pointerType", { value: "touch" });
  return e;
};

const setup = (options = {}) => {
  const el = document.createElement("div");
  document.body.appendChild(el);
  el.innerHTML = createMap({ zoom: true });
  const svg = el.querySelector("svg")!;
  const zoom = attachZoom(svg, options);
  const vp = svg.querySelector(".afg-viewport")!;
  return { el, svg, zoom, vp };
};

describe("zoom markup", () => {
  it("wraps the layers in a viewport and adds localized buttons only with zoom on", () => {
    const off = createMap();
    expect(off).toContain('class="afg-viewport"');
    expect(off).not.toContain("afg-zoom-controls");
    const on = createMap({ zoom: true, lang: "fa" });
    expect(on.match(/class="afg-zoom-btn"/g)).toHaveLength(3);
    expect(on).toContain('aria-label="بزرگ‌نمایی"');
    expect(on).toContain("var(--afg-k, 1)");
    expect(createMap({ zoom: { controls: false } })).not.toContain('class="afg-zoom-btn"');
  });
});

describe("attachZoom", () => {
  it("zooms with the buttons, clamps and resets", () => {
    const { svg, zoom, vp } = setup({ max: 3 });
    svg.querySelector('[data-zoom="in"]')!.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(zoom.getView().k).toBeCloseTo(1.5);
    expect(vp.getAttribute("transform")).toMatch(/scale\(1\.5\)/);
    expect(svg.style.getPropertyValue("--afg-k")).toBe("1.5");
    expect(svg.classList.contains("afg-zoomed")).toBe(true);
    zoom.zoomIn();
    zoom.zoomIn();
    zoom.zoomIn();
    expect(zoom.getView().k).toBe(3);
    zoom.zoomOut();
    expect(zoom.getView().k).toBeCloseTo(2);
    const kb = new KeyboardEvent("keydown", { key: " ", bubbles: true });
    svg.querySelector('[data-zoom="reset"]')!.dispatchEvent(kb);
    expect(zoom.getView()).toEqual({ k: 1, x: 0, y: 0 });
    expect(vp.hasAttribute("transform")).toBe(false);
    zoom.destroy();
  });

  it("keeps the map inside the frame", () => {
    const { zoom } = setup();
    zoom.setView({ k: 2, x: 500, y: -5000 });
    const v = zoom.getView();
    expect(v.x).toBe(0);
    expect(v.y).toBe(793 - 793 * 2);
    zoom.setView({ k: 0.1 });
    expect(zoom.getView().k).toBe(1);
  });

  it("fits a province with zoomTo", () => {
    const { zoom } = setup();
    zoom.zoomTo("AF-KAB");
    expect(zoom.getView().k).toBeGreaterThan(4);
    zoom.zoomTo(["AF-HER", "AF-BDS"]);
    expect(zoom.getView().k).toBeLessThan(2);
    zoom.zoomTo([]);
  });

  it("zooms with the wheel and the keyboard, pans with arrows", () => {
    const views: number[] = [];
    const { svg, zoom } = setup({ onZoom: (v: { k: number }) => views.push(v.k) });
    svg.dispatchEvent(new WheelEvent("wheel", { deltaY: -100, bubbles: true, cancelable: true }));
    expect(zoom.getView().k).toBeGreaterThan(1);
    const path = svg.querySelector("path[data-code]")!;
    path.dispatchEvent(new KeyboardEvent("keydown", { key: "+", bubbles: true }));
    const k = zoom.getView().k;
    const x = zoom.getView().x;
    path.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    expect(zoom.getView().x).toBeLessThan(x);
    path.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
    path.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    path.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
    path.dispatchEvent(new KeyboardEvent("keydown", { key: "-", bubbles: true }));
    expect(zoom.getView().k).toBeLessThan(k);
    path.dispatchEvent(new KeyboardEvent("keydown", { key: "0", bubbles: true }));
    expect(zoom.getView().k).toBe(1);
    path.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true })); // no pan at 1x
    path.dispatchEvent(new KeyboardEvent("keydown", { key: "+", ctrlKey: true, bubbles: true })); // browser zoom
    expect(zoom.getView().k).toBe(1);
    expect(views.length).toBeGreaterThan(3);
  });

  it("ignores the wheel when wheel is off", () => {
    const { svg, zoom } = setup({ wheel: false });
    svg.dispatchEvent(new WheelEvent("wheel", { deltaY: -100, bubbles: true }));
    expect(zoom.getView().k).toBe(1);
  });

  it("pans by dragging and swallows the click that ends a drag", () => {
    const clicks: string[] = [];
    const el = document.createElement("div");
    document.body.appendChild(el);
    const map = mountMap(el, { zoom: true, onClick: (p) => clicks.push(p.code) });
    const zoom = map.zoom!;
    zoom.setView({ k: 4, x: -1000, y: -1000 });
    const kab = map.getElement("AF-KAB")!;
    kab.dispatchEvent(pointer("pointerdown", 1, 100, 100));
    window.dispatchEvent(pointer("pointermove", 1, 140, 120));
    window.dispatchEvent(pointer("pointerup", 1, 140, 120));
    expect(zoom.getView().x).toBe(-960);
    expect(zoom.getView().y).toBe(-980);
    kab.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(clicks).toEqual([]);
    kab.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(clicks).toEqual(["AF-KAB"]);
    map.destroy();
  });

  it("pinches with two pointers", () => {
    const { svg, zoom } = setup();
    const p = svg.querySelector("path[data-code]")!;
    p.dispatchEvent(pointer("pointerdown", 1, 100, 100));
    p.dispatchEvent(pointer("pointerdown", 2, 200, 100));
    window.dispatchEvent(pointer("pointermove", 2, 300, 100));
    expect(zoom.getView().k).toBeCloseTo(2);
    window.dispatchEvent(pointer("pointerup", 1, 100, 100));
    window.dispatchEvent(pointer("pointerup", 2, 300, 100));
    zoom.destroy();
  });

  it("throws for an SVG without a viewport", () => {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    expect(() => attachZoom(svg)).toThrow(/afg-viewport/);
  });

  it("mountMap keeps the view across update() and exposes null without zoom", () => {
    const el = document.createElement("div");
    const map = mountMap(el, { zoom: { max: 5 } });
    map.zoom!.zoomTo("AF-KAB");
    const k = map.zoom!.getView().k;
    map.update({ selected: "AF-KAB" });
    expect(map.zoom!.getView().k).toBe(k);
    map.update({ zoom: false });
    expect(map.zoom).toBeNull();
    map.destroy();
  });
});
