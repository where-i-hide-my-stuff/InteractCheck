import { z } from "zod";
import rawDrugs from "@/data/drugs.json";
import rawInteractions from "@/data/interactions.json";

// ---------- Schemas: the JSON files are validated when the app loads ----------

const Bilingual = z.object({ en: z.string().min(1), ar: z.string().min(1) });

export const SeveritySchema = z.enum(["major", "moderate", "minor"]);
export type Severity = z.infer<typeof SeveritySchema>;
/** "none" = no data in this dataset for the pair. It never means "safe". */
export type ResultSeverity = Severity | "none";

export const TermSchema = z.enum(["cyp450", "qt", "serotonin", "additive"]);
export type Term = z.infer<typeof TermSchema>;

export const LabelSchema = z.object({
  setId: z.string().min(1),
  labelDate: z.string().regex(/^\d{8}$/),
  title: z.string(),
  productType: z.string(),
  section: z.string(),
  text: z.string(),
  truncated: z.boolean(),
});

export const DrugSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  generic: z.string().min(1),
  ar: z.string().min(1),
  brands: z.array(z.string()),
  class: Bilingual,
  label: LabelSchema.nullable(),
});
export type Drug = z.infer<typeof DrugSchema>;

export const SourceSchema = z.object({
  text: z.string().min(1),
  fromDrug: z.string(),
  section: z.string(),
  match: z.enum(["name", "class"]),
  keyword: z.string(),
  setId: z.string().min(1),
  labelDate: z.string().regex(/^\d{8}$/),
});
export type Source = z.infer<typeof SourceSchema>;

export const InteractionSchema = z.object({
  id: z.string(),
  a: z.string(),
  b: z.string(),
  severity: SeveritySchema,
  terms: z.array(TermSchema),
  mechanism: Bilingual,
  effect: Bilingual,
  quote: SourceSchema,
});
export type Interaction = z.infer<typeof InteractionSchema>;

export const DatasetSchema = z.object({
  meta: z.object({ openfda_last_updated: z.string(), retrieved: z.string(), source: z.string() }),
  interactions: z.array(InteractionSchema),
});

// ---------- Load + validate once ----------

export interface Dataset {
  drugs: Drug[];
  byId: Record<string, Drug>;
  interactions: Interaction[];
  meta: z.infer<typeof DatasetSchema>["meta"];
}

export function validateDataset(drugsJson: unknown, interactionsJson: unknown): Dataset {
  const drugs = z.array(DrugSchema).parse(drugsJson);
  const parsed = DatasetSchema.parse(interactionsJson);
  const byId = Object.fromEntries(drugs.map((d) => [d.id, d]));
  for (const i of parsed.interactions) {
    if (!byId[i.a] || !byId[i.b]) throw new Error(`Interaction ${i.id} refers to an unknown medicine`);
    if (!byId[i.quote.fromDrug]) throw new Error(`Interaction ${i.id} quotes an unknown label`);
  }
  return { drugs, byId, interactions: parsed.interactions, meta: parsed.meta };
}

export const DATA: Dataset = validateDataset(rawDrugs, rawInteractions);

export const dailyMedUrl = (setId: string) =>
  `https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${encodeURIComponent(setId)}`;

/** "20260629" -> "2026-06-29" */
export const fmtLabelDate = (d: string) => `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}`;
