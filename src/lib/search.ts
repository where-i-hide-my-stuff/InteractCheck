import Fuse from "fuse.js";
import type { Drug } from "./data";

/**
 * Normalises Arabic and English for matching:
 * lower case, Latin accents removed, Arabic diacritics and tatweel removed,
 * alef/hamza variants unified, taa marbuta -> haa, alef maqsura -> yaa, Arabic digits -> Latin.
 */
export function normalize(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "") // Latin combining accents
    .replace(/[ً-ٰٟـ]/g, "") // Arabic harakat, superscript alef, tatweel
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[^\p{L}\p{N}\s/-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

interface Entry {
  id: string;
  generic: string;
  ar: string;
  brands: string[];
}

export interface SearchHit {
  drug: Drug;
  /** Which name matched, so the UI can say "Coumadin → Warfarin". */
  matchedBrand?: string;
}

export function createSearch(drugs: Drug[]) {
  const entries: Entry[] = drugs.map((d) => ({
    id: d.id,
    generic: normalize(d.generic),
    ar: normalize(d.ar),
    brands: d.brands.map(normalize),
  }));
  const byId = Object.fromEntries(drugs.map((d) => [d.id, d]));
  const fuse = new Fuse(entries, {
    keys: [
      { name: "generic", weight: 3 },
      { name: "ar", weight: 3 },
      { name: "brands", weight: 2 },
    ],
    includeScore: true,
    includeMatches: true,
    threshold: 0.38, // typo tolerance: "warfrin", "sertralin", "ايبوبروفن"
    ignoreLocation: true,
    minMatchCharLength: 2,
  });

  return function search(query: string, limit = 8): SearchHit[] {
    const q = normalize(query);
    if (q.length < 2) return [];
    // Exact prefix matches first, so "war" puts warfarin on top.
    const prefix = entries.filter(
      (e) => e.generic.startsWith(q) || e.ar.startsWith(q) || e.brands.some((b) => b.startsWith(q)),
    );
    const fuzzy = fuse.search(q).map((r) => r.item);
    const seen = new Set<string>();
    const hits: SearchHit[] = [];
    for (const e of [...prefix, ...fuzzy]) {
      if (seen.has(e.id)) continue;
      seen.add(e.id);
      const d = byId[e.id];
      const genericHit = e.generic.includes(q) || e.ar.includes(q) || e.generic.startsWith(q.slice(0, 3)) || e.ar.startsWith(q.slice(0, 3));
      const brandIdx = e.brands.findIndex((b) => b.startsWith(q) || b.includes(q));
      hits.push({ drug: d, matchedBrand: !genericHit && brandIdx >= 0 ? d.brands[brandIdx] : undefined });
      if (hits.length >= limit) break;
    }
    return hits;
  };
}
