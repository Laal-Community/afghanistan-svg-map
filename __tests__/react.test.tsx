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
});
