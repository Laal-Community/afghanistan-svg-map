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
    el.querySelector('[data-capital][data-code="AF-HER"] circle')!.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(caps).toEqual(["AF-HER"]);
    expect(provs).toEqual([]);
  });
});
