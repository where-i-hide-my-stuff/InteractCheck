import { describe, expect, it } from "vitest";
import { DATA } from "@/lib/data";
import { createSearch, normalize } from "@/lib/search";

const search = createSearch(DATA.drugs);
const top = (q: string) => search(q)[0]?.drug.id;

describe("normalize", () => {
  it("unifies Arabic letter variants and removes diacritics", () => {
    expect(normalize("إيبوبروفين")).toBe(normalize("ايبوبروفين"));
    expect(normalize("أسْبِرين")).toBe("اسبرين");
    expect(normalize("كنافة")).toBe("كنافه");
    expect(normalize("ـوارفـارين")).toBe("وارفارين");
  });
  it("lower-cases and strips Latin accents and punctuation", () => {
    expect(normalize("  WARFARIN® ")).toBe("warfarin");
    expect(normalize("Ibuprofén")).toBe("ibuprofen");
  });
});

describe("search", () => {
  it("finds exact English generics", () => expect(top("warfarin")).toBe("warfarin"));
  it("tolerates typos", () => {
    expect(top("warfrin")).toBe("warfarin");
    expect(top("sertralin")).toBe("sertraline");
    expect(top("ibuprofin")).toBe("ibuprofen");
    expect(top("simvastatine")).toBe("simvastatin");
  });
  it("maps brand names to the generic and reports the brand", () => {
    const hit = search("coumadin")[0];
    expect(hit.drug.id).toBe("warfarin");
    expect(hit.matchedBrand).toBe("Coumadin");
    expect(top("Zoloft")).toBe("sertraline");
    expect(top("plavix")).toBe("clopidogrel");
  });
  it("finds Arabic input with or without hamza", () => {
    expect(top("وارفارين")).toBe("warfarin");
    expect(top("ايبوبروفين")).toBe("ibuprofen");
    expect(top("إيبوبروفين")).toBe("ibuprofen");
    expect(top("اسبرين")).toBe("aspirin");
  });
  it("prefers prefix matches while typing", () => expect(top("met")).toMatch(/^met/));
  it("ignores one-letter queries and returns nothing for nonsense", () => {
    expect(search("w")).toHaveLength(0);
    expect(search("qqqqzzzz")).toHaveLength(0);
  });
});
