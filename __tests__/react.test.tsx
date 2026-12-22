import { act } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import AfghanistanMapDefault, { AfghanistanMap } from "../src/react";

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("<AfghanistanMap />", () => {
  it("renders 34 provinces server-side", () => {
    const html = renderToStaticMarkup(<AfghanistanMap lang="fa" showLabels capitals />);
    expect(html.match(/<path /g)).toHaveLength(34);
    expect(html).toContain('data-code="AF-KAB"');
    expect(html).toContain("کابل");
    expect(html).toContain('direction="rtl"');
    expect(AfghanistanMapDefault).toBe(AfghanistanMap);
  });

  it("calls onProvinceClick / hover / leave with the province", () => {
    const el = document.createElement("div");
    document.body.appendChild(el);
    const events: string[] = [];
    const root = createRoot(el);
    act(() => {
      root.render(
        <AfghanistanMap
          values={{ "AF-HER": 3 }}
          onProvinceClick={(p) => events.push("click:" + p.code)}
          onProvinceHover={(p) => events.push("hover:" + p.code)}
          onProvinceLeave={(p) => events.push("leave:" + p.code)}
        />,
      );
    });
    const her = el.querySelector('path[data-code="AF-HER"]')!;
    const kab = el.querySelector('path[data-code="AF-KAB"]')!;
    expect(her.getAttribute("data-value")).toBe("3");
    act(() => {
      her.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      // React derives enter/leave from mouseout + relatedTarget.
      kab.dispatchEvent(new MouseEvent("mouseout", { bubbles: true, relatedTarget: her }));
      her.dispatchEvent(new MouseEvent("mouseout", { bubbles: true, relatedTarget: kab }));
    });
    expect(events).toEqual(["click:AF-HER", "leave:AF-KAB", "hover:AF-HER", "leave:AF-HER", "hover:AF-KAB"]);
    act(() => root.unmount());
  });

  it("activates provinces and capitals with Enter / Space", () => {
    const el = document.createElement("div");
    document.body.appendChild(el);
    const events: string[] = [];
    const root = createRoot(el);
    act(() => {
      root.render(
        <AfghanistanMap
          lang="ps"
          capitals
          selected="AF-KAB"
          onProvinceClick={(p, e) => events.push(`province:${p.code}:${e.type}`)}
          onCapitalClick={(p, e) => events.push(`capital:${p.code}:${e.type}`)}
        />,
      );
    });
    const svg = el.querySelector("svg")!;
    expect(svg.getAttribute("role")).toBe("group");
    expect(document.getElementById(svg.getAttribute("aria-labelledby")!)?.textContent).toBe("د افغانستان نقشه");
    const her = el.querySelector('path[data-code="AF-HER"]')!;
    expect(her.getAttribute("tabindex")).toBe("0");
    expect(her.getAttribute("role")).toBe("button");
    expect(her.getAttribute("aria-label")).toBe("هرات");
    expect(her.getAttribute("aria-pressed")).toBe("false");
    expect(el.querySelector('path[data-code="AF-KAB"]')!.getAttribute("aria-pressed")).toBe("true");
    const cap = el.querySelector('[data-capital][data-code="AF-BAL"]')!;
    expect(cap.getAttribute("tabindex")).toBe("0");
    let space: KeyboardEvent | undefined;
    act(() => {
      her.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
      space = new KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true });
      her.dispatchEvent(space);
      her.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true }));
      cap.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    });
    expect(events).toEqual(["province:AF-HER:keydown", "province:AF-HER:keydown", "capital:AF-BAL:keydown"]);
    expect(space!.defaultPrevented).toBe(true);
    act(() => root.unmount());
  });

  it("keyboard={false} renders no tab stops; capitals need a handler to be focusable", () => {
    const off = renderToStaticMarkup(<AfghanistanMap keyboard={false} onProvinceClick={() => {}} />);
    expect(off).not.toContain("tabindex");
    expect(off).toContain('role="img"');
    const caps = renderToStaticMarkup(<AfghanistanMap capitals />);
    expect(caps.match(/tabindex="0"/g)).toHaveLength(34);
  });
});

describe("<AfghanistanMap /> legend, zoom and refs", () => {
  it("renders the legend and zoom buttons on the server", () => {
    const html = renderToStaticMarkup(
      <AfghanistanMap values={{ "AF-KAB": 2, "AF-HER": 1 }} legend={{ title: "T", steps: 2 }} zoom />,
    );
    expect(html).toContain('class="afg-legend"');
    expect(html).toContain('class="afg-zoom-controls"');
    const grad = renderToStaticMarkup(<AfghanistanMap values={{ "AF-KAB": 2 }} legend lang="fa" />);
    expect(grad).toContain("<linearGradient");
  });

  it("attaches zoom after mount and hands out the controller and the svg", () => {
    const el = document.createElement("div");
    document.body.appendChild(el);
    const zoomRef = { current: null as import("../src/react").ZoomController | null };
    let svg: SVGSVGElement | null = null;
    const views: number[] = [];
    const root = createRoot(el);
    act(() => {
      root.render(<AfghanistanMap zoom zoomRef={zoomRef} svgRef={(s) => (svg = s)} onZoom={(v) => views.push(v.k)} />);
    });
    expect(svg).not.toBeNull();
    expect(zoomRef.current).not.toBeNull();
    act(() => zoomRef.current!.zoomTo("AF-KAB"));
    const k = zoomRef.current!.getView().k;
    expect(k).toBeGreaterThan(1);
    // a re-render with the same zoom options keeps the view
    act(() => {
      root.render(<AfghanistanMap zoom zoomRef={zoomRef} selected="AF-KAB" />);
    });
    expect(zoomRef.current!.getView().k).toBe(k);
    // new zoom options re-attach, keeping the view
    let ctl: unknown = null;
    act(() => {
      root.render(<AfghanistanMap zoom={{ max: 20 }} zoomRef={(z) => (ctl = z)} />);
    });
    expect(ctl).not.toBeNull();
    act(() => {
      root.render(<AfghanistanMap zoomRef={zoomRef} />);
    });
    expect(zoomRef.current).toBeNull();
    expect(views.length).toBeGreaterThan(0);
    act(() => root.unmount());
  });
});
