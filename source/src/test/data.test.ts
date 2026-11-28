import { describe, expect, it } from "vitest";
import drugs from "@/data/drugs.json";
import interactions from "@/data/interactions.json";
import { DATA, validateDataset } from "@/lib/data";

describe("dataset", () => {
  it("passes schema validation", () => expect(() => validateDataset(drugs, interactions)).not.toThrow());
  it("rejects a pair that points to an unknown medicine", () => {
    const bad = structuredClone(interactions);
    bad.interactions[0].b = "not-a-drug";
    expect(() => validateDataset(drugs, bad)).toThrow();
  });
  it("has about 30+ medicines and 40+ pairs, every pair with a label quote and source id", () => {
    expect(DATA.drugs.length).toBeGreaterThanOrEqual(30);
    expect(DATA.interactions.length).toBeGreaterThanOrEqual(40);
    for (const i of DATA.interactions) {
      expect(i.quote.text.length).toBeGreaterThan(20);
      expect(i.quote.setId).toMatch(/^[0-9a-f-]{20,}$/);
    }
  });
  it("shows no dosing instructions in quotes", () => {
    for (const i of DATA.interactions) expect(i.quote.text).not.toMatch(/\b\d+(\.\d+)?\s*(mg|mcg|ml)\b|do not exceed|discontinu/i);
  });
  it("has no duplicate pairs", () => {
    const keys = DATA.interactions.map((i) => [i.a, i.b].sort().join("|"));
    expect(new Set(keys).size).toBe(keys.length);
  });
});
