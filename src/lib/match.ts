import type { Interaction, ResultSeverity } from "./data";

export const MIN_DRUGS = 2;
export const MAX_DRUGS = 10;

export const SEVERITY_ORDER: Record<ResultSeverity, number> = { major: 0, moderate: 1, minor: 2, none: 3 };

export interface PairResult {
  key: string;
  a: string;
  b: string;
  severity: ResultSeverity;
  interaction?: Interaction;
}

const pairKey = (x: string, y: string) => (x < y ? `${x}|${y}` : `${y}|${x}`);

export function indexInteractions(list: Interaction[]): Map<string, Interaction> {
  const map = new Map<string, Interaction>();
  for (const i of list) map.set(pairKey(i.a, i.b), i);
  return map;
}

/** Every pair from the list, most to least serious, "no data" last. Order inside a level follows the user's list. */
export function checkPairs(ids: string[], index: Map<string, Interaction>): PairResult[] {
  const unique = [...new Set(ids)];
  const out: PairResult[] = [];
  for (let i = 0; i < unique.length; i++) {
    for (let j = i + 1; j < unique.length; j++) {
      const hit = index.get(pairKey(unique[i], unique[j]));
      out.push({
        key: pairKey(unique[i], unique[j]),
        a: hit && hit.a === unique[j] ? unique[j] : unique[i],
        b: hit && hit.a === unique[j] ? unique[i] : unique[j],
        severity: hit ? hit.severity : "none",
        interaction: hit,
      });
    }
  }
  return out
    .map((r, n) => ({ r, n }))
    .sort((x, y) => SEVERITY_ORDER[x.r.severity] - SEVERITY_ORDER[y.r.severity] || x.n - y.n)
    .map(({ r }) => r);
}

export function summarize(results: PairResult[]): Record<ResultSeverity, number> {
  const s: Record<ResultSeverity, number> = { major: 0, moderate: 0, minor: 0, none: 0 };
  for (const r of results) s[r.severity]++;
  return s;
}

/** Adds an id to the list, respecting the 10-medicine limit and ignoring duplicates. */
export function addToList(list: string[], id: string): { list: string[]; status: "added" | "duplicate" | "full" } {
  if (list.includes(id)) return { list, status: "duplicate" };
  if (list.length >= MAX_DRUGS) return { list, status: "full" };
  return { list: [...list, id], status: "added" };
}
