/**
 * Province metadata for the 34 provinces (wilayat / ولایت) of Afghanistan.
 *
 * Sources:
 * - Codes: ISO 3166-2:AF.
 * - Dari (fa) and Pashto (ps) names, capitals and capital coordinates:
 *   Wikidata (CC0), reviewed by hand. Afghan Dari spellings are preferred
 *   over Iranian Persian ones where they differ (e.g. «کندز», «ارزگان»).
 * - Regions: the 8-region grouping commonly used by UN OCHA. Other
 *   groupings exist; treat `region` as a convenience, not an official status.
 *
 * Capital coordinates are WGS84 longitude / latitude, not SVG coordinates.
 * Use `projectLonLat()` to convert them to map space.
 */

/** ISO 3166-2:AF code of a province. */
export type ProvinceCode =
  | "AF-BDS"
  | "AF-BDG"
  | "AF-BGL"
  | "AF-BAL"
  | "AF-BAM"
  | "AF-DAY"
  | "AF-FRA"
  | "AF-FYB"
  | "AF-GHA"
  | "AF-GHO"
  | "AF-HEL"
  | "AF-HER"
  | "AF-JOW"
  | "AF-KAB"
  | "AF-KAN"
  | "AF-KAP"
  | "AF-KHO"
  | "AF-KNR"
  | "AF-KDZ"
  | "AF-LAG"
  | "AF-LOG"
  | "AF-NAN"
  | "AF-NIM"
  | "AF-NUR"
  | "AF-PAN"
  | "AF-PAR"
  | "AF-PIA"
  | "AF-PKA"
  | "AF-SAM"
  | "AF-SAR"
  | "AF-TAK"
  | "AF-URU"
  | "AF-WAR"
  | "AF-ZAB";

/** Supported display languages. `fa` is Dari (Afghan Persian), `ps` is Pashto. */
export type Lang = "en" | "fa" | "ps";

/** A name in English, Dari and Pashto. */
export interface LocalizedName {
  en: string;
  /** Dari (Afghan Persian), Arabic script. */
  fa: string;
  /** Pashto, Arabic script. */
  ps: string;
}

/** Region identifiers (UN OCHA-style grouping). */
export type RegionId =
  "central" | "central-highlands" | "eastern" | "northern" | "north-eastern" | "western" | "southern" | "south-eastern";

/** A region and its names. */
export interface Region {
  id: RegionId;
  name: LocalizedName;
}

/** Metadata for one province. */
export interface Province {
  /** ISO 3166-2:AF code, also used as the SVG element id. */
  code: ProvinceCode;
  name: LocalizedName;
  /** Other spellings seen in the wild (English transliterations). */
  aliases: readonly string[];
  capital: {
    name: LocalizedName;
    /** WGS84 longitude in degrees. */
    lon: number;
    /** WGS84 latitude in degrees. */
    lat: number;
  };
  region: RegionId;
}

export const REGIONS: readonly Region[] = [
  { id: "central", name: { en: "Central", fa: "مرکزی", ps: "مرکزي" } },
  { id: "central-highlands", name: { en: "Central Highlands", fa: "مرکزی کوهستانی", ps: "مرکزي غرنۍ سیمې" } },
  { id: "eastern", name: { en: "Eastern", fa: "شرقی", ps: "ختیځ" } },
  { id: "northern", name: { en: "Northern", fa: "شمالی", ps: "شمال" } },
  { id: "north-eastern", name: { en: "North-Eastern", fa: "شمال شرقی", ps: "شمال ختیځ" } },
  { id: "western", name: { en: "Western", fa: "غربی", ps: "لویدیځ" } },
  { id: "southern", name: { en: "Southern", fa: "جنوبی", ps: "سویل" } },
  { id: "south-eastern", name: { en: "South-Eastern", fa: "جنوب شرقی", ps: "سویل ختیځ" } },
] as const;

const p = (
  code: ProvinceCode,
  en: string,
  fa: string,
  ps: string,
  capEn: string,
  capFa: string,
  capPs: string,
  lon: number,
  lat: number,
  region: RegionId,
  aliases: string[] = [],
): Province => ({
  code,
  name: { en, fa, ps },
  aliases,
  capital: { name: { en: capEn, fa: capFa, ps: capPs }, lon, lat },
  region,
});

/** All 34 provinces, sorted by English name. */
export const PROVINCES: readonly Province[] = [
  p("AF-BDS", "Badakhshan", "بدخشان", "بدخشان", "Fayzabad", "فیض‌آباد", "فيض آباد", 70.5833, 37.1219, "north-eastern", [
    "Badakhshon",
  ]),
  p("AF-BDG", "Badghis", "بادغیس", "بادغيس", "Qala-e-Naw", "قلعه‌نو", "قلعه نو", 63.1289, 34.9872, "western", [
    "Badgis",
  ]),
  p("AF-BGL", "Baghlan", "بغلان", "بغلان", "Pul-e Khumri", "پل‌خمری", "پل خمري", 68.7, 35.95, "north-eastern"),
  p("AF-BAL", "Balkh", "بلخ", "بلخ", "Mazar-i-Sharif", "مزار شریف", "مزار شريف", 67.1167, 36.7, "northern"),
  p("AF-BAM", "Bamyan", "بامیان", "باميان", "Bamyan", "بامیان", "باميان", 67.8167, 34.8167, "central-highlands", [
    "Bamiyan",
    "Bamian",
  ]),
  p("AF-DAY", "Daykundi", "دایکندی", "دايکندي", "Nili", "نیلی", "نيلي", 66.1167, 33.7167, "central-highlands", [
    "Daikundi",
    "Day Kundi",
  ]),
  p("AF-FRA", "Farah", "فراه", "فراه", "Farah", "فراه", "فراه", 62.1194, 32.3436, "western"),
  p("AF-FYB", "Faryab", "فاریاب", "فارياب", "Maymana", "میمنه", "ميمنه", 64.75, 35.9333, "northern", ["Faryaab"]),
  p("AF-GHA", "Ghazni", "غزنی", "غزني", "Ghazni", "غزنی", "غزني", 68.4233, 33.5492, "south-eastern"),
  p("AF-GHO", "Ghor", "غور", "غور", "Chaghcharan", "چغچران", "چغچران", 65.2517, 34.5225, "western", [
    "Ghowr",
    "Firozkoh",
  ]),
  p("AF-HEL", "Helmand", "هلمند", "هلمند", "Lashkar Gah", "لشکرگاه", "لښکرګاه", 64.3716, 31.5938, "southern", [
    "Hilmand",
  ]),
  p("AF-HER", "Herat", "هرات", "هرات", "Herat", "هرات", "هرات", 62.2031, 34.3419, "western", ["Hirat"]),
  p("AF-JOW", "Jowzjan", "جوزجان", "جوزجان", "Sheberghan", "شبرغان", "شبرغان", 65.752, 36.665, "northern", [
    "Jawzjan",
    "Jozjan",
  ]),
  p("AF-KAB", "Kabul", "کابل", "کابل", "Kabul", "کابل", "کابل", 69.1658, 34.5328, "central", ["Kabol"]),
  p("AF-KAN", "Kandahar", "قندهار", "کندهار", "Kandahar", "قندهار", "کندهار", 65.7159, 31.6207, "southern", [
    "Qandahar",
  ]),
  p("AF-KAP", "Kapisa", "کاپیسا", "کاپيسا", "Mahmud-i-Raqi", "محمود راقی", "محمود راقي", 69.3306, 35.0206, "central"),
  p("AF-KHO", "Khost", "خوست", "خوست", "Khost", "خوست", "خوست", 69.9167, 33.3333, "south-eastern", ["Khowst"]),
  p("AF-KNR", "Kunar", "کنر", "کونړ", "Asadabad", "اسعدآباد", "اسعد آباد", 71.1528, 34.8742, "eastern", ["Konar"]),
  p("AF-KDZ", "Kunduz", "کندز", "کندز", "Kunduz", "کندز", "کندز", 68.8569, 36.7289, "north-eastern", [
    "Kondoz",
    "Qunduz",
  ]),
  p("AF-LAG", "Laghman", "لغمان", "لغمان", "Mehtarlam", "مهترلام", "مهترلام", 70.2089, 34.6683, "eastern"),
  p("AF-LOG", "Logar", "لوگر", "لوګر", "Pul-i-Alam", "پل علم", "پل علم", 69.0333, 33.9833, "central"),
  p("AF-NAN", "Nangarhar", "ننگرهار", "ننګرهار", "Jalalabad", "جلال‌آباد", "جلال آباد", 70.4528, 34.4303, "eastern"),
  p("AF-NIM", "Nimruz", "نیمروز", "نيمروز", "Zaranj", "زرنج", "زرنج", 61.86, 30.96, "southern", ["Nimroz"]),
  p("AF-NUR", "Nuristan", "نورستان", "نورستان", "Parun", "پارون", "پارون", 70.9167, 35.4167, "eastern"),
  p("AF-PAN", "Panjshir", "پنجشیر", "پنجشير", "Bazarak", "بازارک", "بازارک", 69.5153, 35.3131, "central", [
    "Panjsher",
    "Panjsheer",
  ]),
  p("AF-PAR", "Parwan", "پروان", "پروان", "Charikar", "چاریکار", "چاريکار", 69.1667, 35.0167, "central"),
  p("AF-PIA", "Paktia", "پکتیا", "پکتيا", "Gardez", "گردیز", "ګردېز", 69.2297, 33.5931, "south-eastern", [
    "Paktiya",
    "Paktya",
  ]),
  p("AF-PKA", "Paktika", "پکتیکا", "پکتيکا", "Sharana", "شرنه", "شرنه", 68.7864, 33.1719, "south-eastern"),
  p("AF-SAM", "Samangan", "سمنگان", "سمنګان", "Aybak", "ایبک", "ايبک", 68.0394, 36.2534, "northern"),
  p("AF-SAR", "Sar-e Pol", "سرپل", "سرپل", "Sar-e Pol", "سرپل", "سرپل", 65.9278, 36.2214, "northern", [
    "Sar-e Pul",
    "Sari Pul",
    "Sar-i-Pul",
  ]),
  p("AF-TAK", "Takhar", "تخار", "تخار", "Taloqan", "تالقان", "تالقان", 69.5347, 36.7358, "north-eastern"),
  p("AF-URU", "Uruzgan", "ارزگان", "اروزګان", "Tarinkot", "ترینکوت", "ترينکوټ", 65.8767, 32.6242, "southern", [
    "Oruzgan",
    "Urozgan",
  ]),
  p(
    "AF-WAR",
    "Maidan Wardak",
    "میدان وردک",
    "ميدان وردګ",
    "Maidan Shahr",
    "میدان‌شهر",
    "ميدان ښار",
    68.8697,
    34.3972,
    "central",
    ["Wardak", "Wardag", "Maydan Wardak"],
  ),
  p("AF-ZAB", "Zabul", "زابل", "زابل", "Qalat", "قلات", "قلات", 66.9069, 32.1061, "southern", ["Zabol"]),
] as const;

/** All 34 ISO 3166-2:AF codes, in the same order as `PROVINCES`. */
export const PROVINCE_CODES: readonly ProvinceCode[] = PROVINCES.map((x) => x.code);
