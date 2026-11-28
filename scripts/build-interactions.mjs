// Builds the app's data files from the downloaded FDA labels.
//  - src/data/drugs.json         medicines + the interaction section of their label
//  - src/data/interactions.json  pairs WITH a real sentence quoted from an FDA label
// A pair from pairs.source.json is DROPPED if neither label mentions the other medicine
// (by name or by its drug class). Nothing is filled in by guessing.
import { readFileSync, writeFileSync } from "node:fs";

const read = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url)));
const drugs = read("./drugs.source.json");
const pairs = read("./pairs.source.json");
const { meta, labels } = read("./cache/labels.json");
const byId = Object.fromEntries(drugs.map((d) => [d.id, d]));

// Higher = better place to quote from.
const SECTION_RANK = {
  drug_interactions: 6, contraindications: 5, boxed_warning: 4, warnings_and_cautions: 3, warnings: 3,
  precautions: 2, ask_doctor_or_pharmacist: 2, do_not_use: 2, ask_doctor: 1,
};
const SECTION_NAME = {
  drug_interactions: "Drug interactions", contraindications: "Contraindications", boxed_warning: "Boxed warning",
  warnings_and_cautions: "Warnings and precautions", warnings: "Warnings", precautions: "Precautions",
  ask_doctor_or_pharmacist: "Ask a doctor or pharmacist before use", do_not_use: "Do not use", ask_doctor: "Ask a doctor before use",
};

const clean = (t) =>
  t.replace(/\s+/g, " ")
   .replace(/\(\s*(\d+(\.\d+)*\s*,?\s*)*\)/g, "")      // "( 7.1 )" and empty "( )" cross-references
   .replace(/\[\s*see [^\]]*\]/gi, "")           // "[see Warnings (5.1)]"
   .replace(/\s+([.,;])/g, "$1")
   .trim();

const sentences = (t) => clean(t).split(/(?<=[.;])\s+(?=[A-Z(•])/).map((s) => s.trim()).filter((s) => s.length > 25);
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function trimAround(s, re, max = 320) {
  if (s.length <= max) return s;
  const m = s.search(re);
  // Keep the matched medicine near the start so the reader sees it.
  const start = Math.max(0, m - 50);
  return (start > 0 ? "… " : "") + s.slice(start, start + max).trim() + (start + max < s.length ? " …" : "");
}

// Brief rule: no dosing instructions and no "stop taking" advice in what we show.
const BANNED = /\b\d+(\.\d+)?\s*(mg|mcg|g|ml|%)\b|\bdos(e|es|ing|age)\b|\bdiscontinu|\bdo not exceed\b|\breduce\b.*\b(dose|dosage)\b|\bstop\b|\bwithhold\b|\bsee (full )?prescribing information\b|\btitrat|\d+(\.\d+)?\s*%|\bNA\b/i;
// Sentences that actually describe a risk read better than bare drug lists.
const RISKY = /\b(increase[sd]?|risk|toxicity|bleeding|hemorrhage|serotonin syndrome|qt|torsade|hyperkalemia|hypotension|bradycardia|myopathy|rhabdomyolysis|reduce[sd]? (the )?(efficacy|effectiveness|absorption|exposure)|contraindicated|avoid|concomitant|coadministration|synergistic|potentiat|enhanc)/i;
const commas = (t) => (t.match(/,/g) || []).length;

function bestQuote(fromId, toId) {
  const label = labels[fromId];
  if (!label) return null;
  const target = byId[toId];
  const specific = [target.keywords[0], ...target.brands.map((b) => b.toLowerCase())];
  let best = null;
  for (const [section, text] of Object.entries(label.sections)) {
    for (const s of sentences(text)) {
      for (const kw of target.keywords) {
        const re = new RegExp(`\\b${esc(kw)}`, "i");
        if (!re.test(s) || BANNED.test(s) || s.length < 50) continue;
        const isSpecific = specific.includes(kw.toLowerCase());
        if (!isSpecific && !RISKY.test(s)) continue;
        const score =
          (isSpecific ? 10 : 0) + (SECTION_RANK[section] ?? 0) + (RISKY.test(s) ? 5 : 0) -
          Math.min(4, Math.max(0, commas(s) - 5) * 0.5) - s.length / 2000;
        if (!best || score > best.score) {
          best = { score, text: trimAround(s, re), section, match: isSpecific ? "name" : "class", keyword: kw, fromDrug: fromId };
        }
      }
    }
  }
  return best;
}

const outPairs = [];
const dropped = [];
for (const p of pairs) {
  const q1 = bestQuote(p.a, p.b);
  const q2 = bestQuote(p.b, p.a);
  const q = [q1, q2].filter(Boolean).sort((x, y) => y.score - x.score)[0];
  if (!q) {
    dropped.push(`${p.a} + ${p.b}`);
    continue;
  }
  const l = labels[q.fromDrug];
  outPairs.push({
    id: `${p.a}__${p.b}`,
    a: p.a,
    b: p.b,
    severity: p.severity,
    terms: p.terms,
    mechanism: p.mechanism,
    effect: p.effect,
    quote: {
      text: q.text,
      fromDrug: q.fromDrug,
      section: SECTION_NAME[q.section] ?? q.section,
      match: q.match,
      keyword: q.keyword,
      setId: l.set_id,
      labelDate: l.effective_time,
    },
  });
}

const outDrugs = drugs.map((d) => {
  const l = labels[d.id];
  const sectionKey = l && ["drug_interactions", "ask_doctor_or_pharmacist", "do_not_use", "warnings"].find((s) => l.sections[s]);
  return {
    id: d.id,
    generic: d.generic,
    ar: d.ar,
    brands: d.brands,
    class: d.class,
    label: l
      ? {
          setId: l.set_id,
          labelDate: l.effective_time,
          title: l.generic_name.join(", "),
          productType: l.product_type,
          section: SECTION_NAME[sectionKey] ?? "",
          text: clean(l.sections[sectionKey] ?? "").slice(0, 2400),
          truncated: clean(l.sections[sectionKey] ?? "").length > 2400,
        }
      : null,
  };
});

writeFileSync(new URL("../src/data/drugs.json", import.meta.url), JSON.stringify(outDrugs, null, 1));
writeFileSync(
  new URL("../src/data/interactions.json", import.meta.url),
  JSON.stringify({ meta: { ...meta, source: "openFDA drug labels (api.fda.gov)" }, interactions: outPairs }, null, 1),
);
console.log(`Kept ${outPairs.length}/${pairs.length} pairs (${outPairs.filter((p) => p.quote.match === "name").length} quoted by name, ${outPairs.filter((p) => p.quote.match === "class").length} by drug class).`);
if (dropped.length) console.log("Dropped (no label sentence found):", dropped.join("; "));
for (const p of outPairs) console.log(`- ${p.id} [${p.quote.match}:${p.quote.keyword} @ ${p.quote.fromDrug}/${p.quote.section}] ${p.quote.text.slice(0, 110)}`);
