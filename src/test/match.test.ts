import { describe, expect, it } from "vitest";
import { DATA } from "@/lib/data";
import { MAX_DRUGS, addToList, checkPairs, indexInteractions, summarize } from "@/lib/match";

const index = indexInteractions(DATA.interactions);

describe("checkPairs", () => {
  it("finds a known interaction in either order", () => {
    expect(checkPairs(["warfarin", "aspirin"], index)[0].severity).toBe("major");
    expect(checkPairs(["aspirin", "warfarin"], index)[0].severity).toBe("major");
  });
  it("reports pairs without data as 'none', never as safe", () => {
    const r = checkPairs(["metformin", "omeprazole"], index);
    expect(r).toHaveLength(1);
    expect(r[0].severity).toBe("none");
    expect(r[0].interaction).toBeUndefined();
  });
  it("checks every pair and orders most to least serious", () => {
    const r = checkPairs(["metformin", "levothyroxine", "warfarin", "calcium-carbonate", "aspirin"], index);
    expect(r).toHaveLength(10);
    const order = r.map((x) => x.severity);
    const rank = { major: 0, moderate: 1, minor: 2, none: 3 };
    expect([...order].sort((a, b) => rank[a] - rank[b])).toEqual(order);
    expect(summarize(r).major).toBe(1);
    expect(summarize(r).moderate).toBe(1);
  });
  it("ignores duplicates", () => expect(checkPairs(["warfarin", "warfarin", "aspirin"], index)).toHaveLength(1));
});

describe("addToList", () => {
  it("enforces the 10-medicine limit", () => {
    let list: string[] = [];
    for (const d of DATA.drugs.slice(0, 12)) list = addToList(list, d.id).list;
    expect(list).toHaveLength(MAX_DRUGS);
    expect(addToList(list, DATA.drugs[11].id).status).toBe("full");
  });
  it("rejects duplicates", () => expect(addToList(["warfarin"], "warfarin").status).toBe("duplicate"));
});
