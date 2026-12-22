import { createMap, downloadMap, exportPNG, exportSVG, mountMap } from "../src";

describe("exportSVG", () => {
  it("makes a standalone file from a string without the zoom buttons", () => {
    const out = exportSVG(createMap({ zoom: true, size: "responsive" }), { width: 500, background: "#fff" });
    expect(out.startsWith('<?xml version="1.0"')).toBe(true);
    expect(out).not.toContain('class="afg-zoom-btn"');
    expect(out).toMatch(/<svg[^>]*width="500" height="396.5"/);
    expect(out).not.toContain('width="100%"');
    expect(out).toContain('class="afg-export-bg"');
  });

  it("exports a live element, with or without its zoom", () => {
    const el = document.createElement("div");
    const map = mountMap(el, { zoom: true });
    map.zoom!.zoomTo("AF-KAB");
    const kept = exportSVG(map.svg!);
    expect(kept).toMatch(/class="afg-viewport" transform="translate/);
    expect(kept).not.toContain('class="afg-zoom-btn"');
    expect(kept).toContain('xmlns="http://www.w3.org/2000/svg"');
    const whole = exportSVG(map.svg!, { keepZoom: false });
    expect(whole).not.toContain('transform="translate');
    // the live map is untouched
    expect(map.svg!.querySelector(".afg-zoom-btn")).not.toBeNull();
    map.destroy();
  });

  it("strips the transform from a string with keepZoom: false and adds xmlns when missing", () => {
    const s = createMap().replace('class="afg-viewport"', 'class="afg-viewport" transform="scale(2)"');
    expect(exportSVG(s, { keepZoom: false })).not.toContain("scale(2)");
    const bare = '<svg viewBox="0 0 10 5"><rect/></svg>';
    const out = exportSVG(bare, { background: "red" });
    expect(out).toContain('xmlns="http://www.w3.org/2000/svg"');
    expect(out).toMatch(/<svg[^>]*><rect class="afg-export-bg"/);
  });
});

describe("exportPNG / downloadMap", () => {
  const OrigImage = global.Image;
  afterEach(() => {
    global.Image = OrigImage;
  });

  const fakeImage = (ok: boolean) => {
    class FakeImage {
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      set src(_v: string) {
        setTimeout(() => (ok ? this.onload?.() : this.onerror?.()), 0);
      }
    }
    global.Image = FakeImage as unknown as typeof Image;
  };

  beforeAll(() => {
    URL.createObjectURL = jest.fn(() => "blob:x");
    URL.revokeObjectURL = jest.fn();
  });

  it("draws onto a canvas and resolves a PNG blob", async () => {
    fakeImage(true);
    const ctx = { drawImage: jest.fn() };
    const orig = document.createElement.bind(document);
    const spy = jest.spyOn(document, "createElement").mockImplementation((tag: string) => {
      if (tag === "canvas") {
        return {
          width: 0,
          height: 0,
          getContext: () => ctx,
          toBlob: (cb: (b: Blob) => void) => cb(new Blob(["png"], { type: "image/png" })),
        } as unknown as HTMLCanvasElement;
      }
      return orig(tag);
    });
    const blob = await exportPNG(createMap(), { scale: 1, width: 400 });
    expect(blob.type).toBe("image/png");
    expect(ctx.drawImage).toHaveBeenCalledWith(expect.anything(), 0, 0, 400, 317);

    const click = jest.fn();
    HTMLAnchorElement.prototype.click = click;
    await downloadMap(createMap(), { filename: "a/b" });
    await downloadMap(createMap(), { format: "svg" });
    expect(click).toHaveBeenCalledTimes(2);
    spy.mockRestore();
  });

  it("rejects when the image cannot load or there is no canvas", async () => {
    fakeImage(false);
    await expect(exportPNG(createMap())).rejects.toThrow(/could not be loaded/);
    fakeImage(true);
    const orig = document.createElement.bind(document);
    const spy = jest
      .spyOn(document, "createElement")
      .mockImplementation((tag: string) =>
        tag === "canvas" ? ({ getContext: () => null } as unknown as HTMLCanvasElement) : orig(tag),
      );
    await expect(exportPNG(createMap())).rejects.toThrow(/2D context/);
    spy.mockRestore();
  });
});
