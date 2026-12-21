/**
 * @jest-environment node
 */
// Server-side rendering without a DOM: proves the React component never
// touches `window` / `document` while rendering.
import { renderToString } from "react-dom/server";
import { AfghanistanMap } from "../src/react";
import { createMap } from "../src";

describe("SSR (node environment, no DOM)", () => {
  it("has no DOM globals in this environment", () => {
    expect(typeof window).toBe("undefined");
    expect(typeof document).toBe("undefined");
  });

  it("renderToString renders all 34 provinces with ids and a11y attributes", () => {
    const html = renderToString(
      <AfghanistanMap
        lang="fa"
        showLabels
        capitals
        values={{ "AF-KAB": 3 }}
        selected="AF-HER"
        onProvinceClick={() => {}}
      />,
    );
    expect(html.startsWith("<svg")).toBe(true);
    expect(html.match(/<path /g)).toHaveLength(34);
    expect(html).toContain('id="AF-KAB"');
    expect(html).toContain('id="AF-ZAB"');
    expect(html.match(/tabindex="0"/g)).toHaveLength(34);
    expect(html).toContain('aria-label="کابل: 3"');
    expect(html).toMatch(/<path[^>]*id="AF-HER"[^>]*aria-pressed="true"/);
    // no event handler attributes leak into the markup
    expect(html).not.toMatch(/onclick|onkeydown/i);
  });

  it("createMap works without a DOM", () => {
    expect(createMap({ lang: "ps" }).match(/<path /g)).toHaveLength(34);
  });
});
