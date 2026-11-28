// Downloads one current FDA label per medicine from openFDA (public, no key).
// Output: scripts/cache/labels.json (raw label sections, not shipped to the browser).
// Run: npm run data:fetch   then   npm run data:build
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const drugs = JSON.parse(readFileSync(new URL("./drugs.source.json", import.meta.url)));
const SECTIONS = ["drug_interactions", "contraindications", "warnings_and_cautions", "warnings", "boxed_warning", "precautions", "ask_doctor_or_pharmacist", "do_not_use", "ask_doctor"];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(search) {
  const url = `https://api.fda.gov/drug/label.json?search=${encodeURIComponent(search)}&limit=10`;
  for (let i = 0; i < 4; i++) {
    const res = await fetch(url);
    if (res.status === 404) return [];
    if (res.ok) return (await res.json()).results ?? [];
    await sleep(2000 * (i + 1));
  }
  throw new Error(`openFDA failed for ${search}`);
}

const exact = (r, q) => (r.openfda?.generic_name ?? []).some((g) => g.toLowerCase() === q.toLowerCase());
const score = (r, q) => (exact(r, q) ? 4 : 0) + (r.drug_interactions || r.ask_doctor_or_pharmacist ? 2 : 0) + (r.openfda?.product_type?.[0] === "HUMAN PRESCRIPTION DRUG" ? 1 : 0);

const out = {};
let meta = null;
for (const d of drugs) {
  // Single-ingredient labels first: exact generic name beats combination products.
  let results = [
    ...(await get(`openfda.generic_name:"${d.query}" AND _exists_:drug_interactions`)),
    ...(await get(`openfda.generic_name:"${d.query}"`)),
  ].filter((r) => exact(r, d.query));
  if (!results.length) results = await get(`openfda.generic_name:"${d.query}" AND _exists_:drug_interactions`);
  results.sort((a, b) => score(b, d.query) - score(a, d.query) || Number(b.effective_time) - Number(a.effective_time));
  const r = results[0];
  if (!r) {
    console.log(`✗ ${d.id}: no label found`);
    continue;
  }
  out[d.id] = {
    set_id: r.set_id,
    effective_time: r.effective_time,
    generic_name: r.openfda?.generic_name ?? [],
    brand_name: r.openfda?.brand_name ?? [],
    product_type: r.openfda?.product_type?.[0] ?? "",
    sections: Object.fromEntries(SECTIONS.filter((s) => r[s]).map((s) => [s, r[s].join(" ")])),
  };
  console.log(`✓ ${d.id}: ${out[d.id].generic_name.join(", ")} (${r.effective_time}) [${Object.keys(out[d.id].sections).join(", ")}]`);
  await sleep(400);
}
const m = await fetch("https://api.fda.gov/drug/label.json?limit=1").then((r) => r.json());
meta = { openfda_last_updated: m.meta.last_updated, retrieved: new Date().toISOString().slice(0, 10) };
mkdirSync(new URL("./cache/", import.meta.url), { recursive: true });
writeFileSync(new URL("./cache/labels.json", import.meta.url), JSON.stringify({ meta, labels: out }, null, 1));
console.log(`\nSaved ${Object.keys(out).length}/${drugs.length} labels. openFDA last updated ${meta.openfda_last_updated}.`);
