import { mountMap } from "../src";

describe("mountMap", () => {
  it("renders into a container and delegates click / hover / leave", () => {
    const el = document.createElement("div");
    document.body.appendChild(el);
    const clicks: string[] = [];
    const hovers: string[] = [];
    const leaves: string[] = [];
    const map = mountMap(el, {
      onClick: (p) => clicks.push(p.code),
      onHover: (p) => hovers.push(p.code),
      onLeave: (p) => leaves.push(p.code),
    });
    expect(map.svg).not.toBeNull();
    const kab = map.getElement("AF-KAB")!;
    const her = map.getElement("AF-HER")!;
    kab.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    kab.dispatchEvent(new MouseEvent("mouseover", { bubbles: true }));
    kab.dispatchEvent(new MouseEvent("mouseout", { bubbles: true, relatedTarget: her }));
    her.dispatchEvent(new MouseEvent("mouseover", { bubbles: true, relatedTarget: kab }));
    her.dispatchEvent(new MouseEvent("mouseout", { bubbles: true, relatedTarget: el }));
    expect(clicks).toEqual(["AF-KAB"]);
    expect(hovers).toEqual(["AF-KAB", "AF-HER"]);
    expect(leaves).toEqual(["AF-KAB", "AF-HER"]);

    map.update({ selected: "AF-HER", selectedColor: "#ff0000" });
    expect(map.getElement("AF-HER")!.getAttribute("fill")).toBe("#ff0000");
    // handlers survive re-render
    map.getElement("AF-BAL")!.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(clicks).toEqual(["AF-KAB", "AF-BAL"]);

    map.destroy();
    expect(el.innerHTML).toBe("");
  });

  it("reports capital clicks separately", () => {
    const el = document.createElement("div");
    const caps: string[] = [];
    const provs: string[] = [];
    mountMap(el, { capitals: true, onCapitalClick: (p) => caps.push(p.code), onClick: (p) => provs.push(p.code) });
    el.querySelector('[data-capital][data-code="AF-HER"] circle')!.dispatchEvent(
      new MouseEvent("click", { bubbles: true }),
    );
    expect(caps).toEqual(["AF-HER"]);
    expect(provs).toEqual([]);
  });
});

describe("mountMap keyboard access", () => {
  const key = (el: Element, k: string, init: KeyboardEventInit = {}) => {
    const e = new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true, ...init });
    el.dispatchEvent(e);
    return e;
  };

  it("Enter and Space on a focused province call onClick", () => {
    const el = document.createElement("div");
    document.body.appendChild(el);
    const clicks: string[] = [];
    const map = mountMap(el, { onClick: (p, e) => clicks.push(`${p.code}:${e.type}`) });
    const kab = map.getElement("AF-KAB")!;
    expect(kab.getAttribute("tabindex")).toBe("0");
    const enter = key(kab, "Enter");
    const space = key(map.getElement("AF-HER")!, " ");
    key(kab, "a");
    key(kab, "Enter", { repeat: true });
    expect(clicks).toEqual(["AF-KAB:keydown", "AF-HER:keydown"]);
    expect(enter.defaultPrevented).toBe(true);
    expect(space.defaultPrevented).toBe(true);
    map.destroy();
  });

  it("keeps focus on the province across update()", () => {
    const el = document.createElement("div");
    document.body.appendChild(el);
    const map = mountMap(el, {});
    map.update({ onClick: (p) => map.update({ selected: p.code }) });
    map.getElement("AF-BAL")!.focus();
    expect(document.activeElement?.getAttribute("data-code")).toBe("AF-BAL");
    key(map.getElement("AF-BAL")!, "Enter");
    const bal = map.getElement("AF-BAL")!;
    expect(bal.getAttribute("aria-pressed")).toBe("true");
    expect(document.activeElement).toBe(bal);
    map.destroy();
  });

  it("makes capitals focusable only with onCapitalClick, and activates them by keyboard", () => {
    const el = document.createElement("div");
    const caps: string[] = [];
    const map = mountMap(el, { capitals: true });
    expect(el.querySelectorAll("[data-capital][tabindex]")).toHaveLength(0);
    map.update({ onCapitalClick: (p) => caps.push(p.code) });
    const her = el.querySelector('[data-capital][data-code="AF-HER"]')!;
    expect(her.getAttribute("tabindex")).toBe("0");
    expect(her.getAttribute("role")).toBe("button");
    key(her, " ");
    expect(caps).toEqual(["AF-HER"]);
    map.destroy();
  });

  it("keyboard: false removes tab stops and ignores keys", () => {
    const el = document.createElement("div");
    const clicks: string[] = [];
    const map = mountMap(el, {
      keyboard: false,
      capitals: true,
      onClick: (p) => clicks.push(p.code),
      onCapitalClick: () => clicks.push("cap"),
    });
    expect(el.querySelectorAll("[tabindex]")).toHaveLength(0);
    key(map.getElement("AF-KAB")!, "Enter");
    key(el.querySelector("[data-capital]")!, "Enter");
    expect(clicks).toEqual([]);
    map.destroy();
  });
});
