import {
  AFGHANISTAN,
  findProvince,
  GEOMETRY,
  getProvince,
  getProvinceName,
  getProvincesByRegion,
  isProvinceCode,
  normalizeName,
  projectLonLat,
  PROVINCE_CODES,
  PROVINCES,
  REGIONS,
  VIEWBOX_HEIGHT,
  VIEWBOX_WIDTH,
} from "../src/data";

const ISO_3166_2_AF = [
  "AF-BAL",
  "AF-BAM",
  "AF-BDG",
  "AF-BDS",
  "AF-BGL",
  "AF-DAY",
  "AF-FRA",
  "AF-FYB",
  "AF-GHA",
  "AF-GHO",
  "AF-HEL",
  "AF-HER",
  "AF-JOW",
  "AF-KAB",
  "AF-KAN",
  "AF-KAP",
  "AF-KDZ",
  "AF-KHO",
  "AF-KNR",
  "AF-LAG",
  "AF-LOG",
  "AF-NAN",
  "AF-NIM",
  "AF-NUR",
  "AF-PAN",
  "AF-PAR",
  "AF-PIA",
  "AF-PKA",
  "AF-SAM",
  "AF-SAR",
  "AF-TAK",
  "AF-URU",
  "AF-WAR",
  "AF-ZAB",
];

describe("province metadata", () => {
  it("has exactly the 34 ISO 3166-2:AF provinces, each once", () => {
    expect(PROVINCES).toHaveLength(34);
    expect([...PROVINCE_CODES].sort()).toEqual(ISO_3166_2_AF);
  });

  it("has names in English, Dari and Pashto, a capital and a known region", () => {
    const regions = new Set(REGIONS.map((r) => r.id));
    const arabicScript = /^[\u0600-\u06FF\u200c\s]+$/;
    for (const p of PROVINCES) {
      expect(p.name.en).toMatch(/^[A-Za-z][A-Za-z\- ]+$/);
      expect(p.name.fa).toMatch(arabicScript);
      expect(p.name.ps).toMatch(arabicScript);
      expect(p.capital.name.en.length).toBeGreaterThan(1);
      expect(p.capital.name.fa).toMatch(arabicScript);
      expect(p.capital.name.ps).toMatch(arabicScript);
      expect(regions.has(p.region)).toBe(true);
    }
  });

  it("has unique English, Dari and Pashto province names", () => {
    for (const lang of ["en", "fa", "ps"] as const) {
      expect(new Set(PROVINCES.map((p) => p.name[lang])).size).toBe(34);
    }
  });

  it("puts every capital inside Afghanistan's bounding box", () => {
    for (const p of PROVINCES) {
      expect(p.capital.lon).toBeGreaterThan(60.4);
      expect(p.capital.lon).toBeLessThan(75);
      expect(p.capital.lat).toBeGreaterThan(29.3);
      expect(p.capital.lat).toBeLessThan(38.5);
    }
  });

  it("groups all provinces into the 8 regions", () => {
    expect(REGIONS).toHaveLength(8);
    expect(REGIONS.reduce((n, r) => n + getProvincesByRegion(r.id).length, 0)).toBe(34);
    expect(getProvincesByRegion("central").map((p) => p.code)).toContain("AF-KAB");
  });
});

describe("lookups", () => {
  it("getProvince accepts codes with or without prefix, any case", () => {
    expect(getProvince("AF-KAB")?.name.en).toBe("Kabul");
    expect(getProvince("her")?.name.en).toBe("Herat");
    expect(getProvince("XX")).toBeUndefined();
  });

  it("findProvince matches English aliases, Dari and Pashto, ignoring letter variants", () => {
    expect(findProvince("Hilmand")?.code).toBe("AF-HEL");
    expect(findProvince("Kandahar Province")?.code).toBe("AF-KAN");
    expect(findProvince("ولایت هرات")?.code).toBe("AF-HER");
    expect(findProvince("کندهار")?.code).toBe("AF-KAN");
    expect(findProvince("قندهار")?.code).toBe("AF-KAN");
    expect(findProvince("ننګرهار")?.code).toBe("AF-NAN");
    expect(findProvince("بادغيس")?.code).toBe("AF-BDG"); // Arabic yeh
    expect(findProvince("sar-e-pul")?.code).toBe("AF-SAR");
    expect(findProvince("Wardak")?.code).toBe("AF-WAR");
    expect(findProvince("Atlantis")).toBeUndefined();
  });

  it("every name of every province resolves back to it", () => {
    for (const p of PROVINCES) {
      for (const n of [p.name.en, p.name.fa, p.name.ps, ...p.aliases]) expect(findProvince(n)?.code).toBe(p.code);
    }
  });

  it("normalizeName folds Pashto letters and ZWNJ", () => {
    expect(normalizeName("ننګرهار")).toBe(normalizeName("ننگرهار"));
    expect(normalizeName("پل‌خمری")).toBe(normalizeName("پلخمری"));
  });

  it("isProvinceCode and getProvinceName", () => {
    expect(isProvinceCode("AF-PAN")).toBe(true);
    expect(isProvinceCode("AF-XYZ")).toBe(false);
    expect(getProvinceName("AF-PAN", "fa")).toBe("پنجشیر");
    expect(getProvinceName("AF-PAN")).toBe("Panjshir");
  });
});

describe("geometry", () => {
  const numbers = (d: string) => (d.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
  const absolutePoints = (d: string): Array<[number, number]> => {
    const pts: Array<[number, number]> = [];
    let x = 0,
      y = 0;
    for (const seg of d.match(/[MlZz][^MlZz]*/g) ?? []) {
      const [a, b] = numbers(seg.slice(1));
      if (seg[0] === "M") {
        x = a!;
        y = b!;
        pts.push([x, y]);
      } else if (seg[0] === "l") {
        x += a!;
        y += b!;
        pts.push([x, y]);
      }
    }
    return pts;
  };

  it("has a path and an in-bounds label point for every province", () => {
    for (const code of PROVINCE_CODES) {
      const g = GEOMETRY[code];
      expect(g.d).toMatch(/^M[\d.]+ [\d.]+(l-?[\d.]+-?[\d.]+|l-?[\d.]+ -?[\d.]+)+z/);
      const [x, y] = g.label;
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(VIEWBOX_WIDTH);
      expect(y).toBeGreaterThan(0);
      expect(y).toBeLessThan(VIEWBOX_HEIGHT);
    }
  });

  it("stays inside the viewBox", () => {
    for (const code of PROVINCE_CODES) {
      for (const [x, y] of absolutePoints(GEOMETRY[code].d)) {
        expect(x).toBeGreaterThanOrEqual(0);
        expect(x).toBeLessThanOrEqual(VIEWBOX_WIDTH);
        expect(y).toBeGreaterThanOrEqual(0);
        expect(y).toBeLessThanOrEqual(VIEWBOX_HEIGHT);
      }
    }
  });

  it("is oriented north-up, east-right (not flipped)", () => {
    const centre = (code: keyof typeof GEOMETRY) => {
      const pts = absolutePoints(GEOMETRY[code].d);
      return [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length];
    };
    const [herX] = centre("AF-HER"); // west
    const [nanX] = centre("AF-NAN"); // east
    const [, balY] = centre("AF-BAL"); // north
    const [, kanY] = centre("AF-KAN"); // south
    expect(herX).toBeLessThan(nanX);
    expect(balY).toBeLessThan(kanY);
  });

  it("projectLonLat puts each capital inside the right half of the map", () => {
    const kabul = projectLonLat(69.1658, 34.5328);
    const herat = projectLonLat(62.2031, 34.3419);
    expect(kabul.x).toBeGreaterThan(herat.x);
    expect(projectLonLat(70.58, 37.12).y).toBeLessThan(projectLonLat(65.7, 31.6).y);
  });

  it("exposes an svg-world-maps compatible MapData object", () => {
    expect(AFGHANISTAN.viewBox).toBe(`0 0 ${VIEWBOX_WIDTH} ${VIEWBOX_HEIGHT}`);
    expect(AFGHANISTAN.states).toHaveLength(34);
    expect(AFGHANISTAN.labels).toHaveLength(34);
    expect(AFGHANISTAN.capitals).toHaveLength(34);
    expect(AFGHANISTAN.states[0]).toEqual({
      code: expect.any(String),
      name: expect.any(String),
      path: expect.any(String),
    });
  });
});
