import { useEffect, useMemo, useRef } from "react";
import { ExternalLink, MessageCircle, Printer } from "lucide-react";
import { DATA, dailyMedUrl, fmtLabelDate, type ResultSeverity } from "@/lib/data";
import { checkPairs, indexInteractions, summarize, type PairResult } from "@/lib/match";
import { usePrefs } from "@/lib/prefs";
import { Link } from "@/lib/router";
import { DrugName, SEV_ICON, SeverityBadge, cn, useAnnounce } from "./ui";
import { fill } from "@/i18n/strings";

const INDEX = indexInteractions(DATA.interactions);

/** The memorable element: medicine chip — labelled link — medicine chip. */
function PairLink({ r }: { r: PairResult }) {
  const { t } = usePrefs();
  const Icon = SEV_ICON[r.severity];
  return (
    <div className="flex flex-col items-center gap-1 sm:flex-row sm:gap-2" aria-hidden="true">
      <span className="chip">
        <DrugName id={r.a} showAr={false} />
      </span>
      <div className="relative flex min-h-[2.75rem] items-center justify-center self-stretch sm:flex-1 sm:justify-start">
        <span className={cn("pair-line", `sev-${r.severity}`)} />
        <span
          className={cn(
            "absolute top-1/2 inline-flex -translate-y-1/2 items-center gap-1 whitespace-nowrap rounded-full border border-border bg-surface px-2.5 py-0.5 text-sm font-semibold max-sm:start-[calc(50%+0.75rem)] sm:start-1/2 sm:ltr:-translate-x-1/2 sm:rtl:translate-x-1/2",
            r.severity === "major" && "text-sev-major-text",
            r.severity === "moderate" && "text-sev-moderate-text",
            r.severity === "minor" && "text-sev-minor-text",
            r.severity === "none" && "text-sev-none-text",
          )}
        >
          <Icon className="h-4 w-4" strokeWidth={2.25} />
          {t.sev[r.severity]}
        </span>
      </div>
      <span className="chip">
        <DrugName id={r.b} showAr={false} />
      </span>
    </div>
  );
}

/** Highlights the medicine name (or class) the quote was matched on, so long label sentences are easy to scan. */
function Highlighted({ text, keyword }: { text: string; keyword: string }) {
  const re = new RegExp(`(${keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi");
  return (
    <>
      {text.split(re).map((part, n) =>
        n % 2 === 1 ? (
          <mark key={n} className="rounded bg-transparent px-0.5 font-bold text-text underline decoration-secondary decoration-2 underline-offset-4">
            {part}
          </mark>
        ) : (
          part
        ),
      )}
    </>
  );
}

function NoDataCard({ r, i }: { r: PairResult; i: number }) {
  const { t, lang } = usePrefs();
  const da = DATA.byId[r.a];
  const db = DATA.byId[r.b];
  return (
    <article className="pair-card rounded-xl border border-dashed border-border bg-surface px-5 py-3" style={{ ["--i" as string]: i }} aria-label={`${t.sevLong.none}: ${da.generic} + ${db.generic}`}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="font-semibold">
          <bdi dir="ltr">{da.generic}</bdi> + <bdi dir="ltr">{db.generic}</bdi>
        </span>
        {lang === "ar" && <span className="text-sm text-muted">{da.ar} + {db.ar}</span>}
        <SeverityBadge severity="none" className="ms-auto text-sm" />
      </div>
      <p className="mt-1 text-sm text-muted">{t.noData}</p>
    </article>
  );
}

function PairCard({ r, i }: { r: PairResult; i: number }) {
  if (!r.interaction) return <NoDataCard r={r} i={i} />;
  const { t, lang } = usePrefs();
  const x = r.interaction;
  const da = DATA.byId[r.a];
  const db = DATA.byId[r.b];
  const titleId = `pair-${r.key.replace("|", "-")}`;
  return (
    <article
      aria-labelledby={titleId}
      className={cn("pair-card rounded-xl border border-border bg-surface p-5 sm:p-6", r.severity === "major" && "border-s-4 border-s-sev-major")}
      style={{ ["--i" as string]: i }}
    >
      <h3 id={titleId} className="sr-only">
        {t.sevLong[r.severity]}: {da.generic} + {db.generic}
      </h3>
      <PairLink r={r} />
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <SeverityBadge severity={r.severity} long />
        <span className="text-muted">· {t.sevLine[r.severity]}</span>
        {lang === "ar" && (
          <span className="text-muted">
            · {da.ar} + {db.ar}
          </span>
        )}
      </div>

      {x ? (
        <div className="mt-5 grid gap-5">
          <dl className="grid gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-sm font-semibold text-muted">{t.mechanism}</dt>
              <dd className="mt-1">{x.mechanism[lang]}</dd>
            </div>
            <div>
              <dt className="text-sm font-semibold text-muted">{t.effect}</dt>
              <dd className="mt-1">{x.effect[lang]}</dd>
            </div>
          </dl>
          {x.terms.length > 0 && (
            <ul className="flex flex-wrap gap-2" aria-label={t.glossary}>
              {x.terms.map((term) => (
                <li key={term}>
                  <Link to={{ page: "guide" }} className="inline-flex min-h-[44px] items-center rounded-full border border-border px-3 text-sm text-text hover:border-primary">
                    {t.terms[term]}
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <figure className="rounded-lg border border-border bg-bg p-4">
            <figcaption className="mb-2 text-sm font-semibold text-muted">{t.labelSays}</figcaption>
            <blockquote lang="en" dir="ltr" className="border-s-2 border-secondary ps-3 text-start font-mono text-[0.92rem] leading-relaxed text-text">
              <Highlighted text={x.quote.text} keyword={x.quote.keyword} />
            </blockquote>
            <p className="mt-3 text-sm text-muted">
              {t.labelFrom(DATA.byId[x.quote.fromDrug].generic, x.quote.section)} · {t.labelDate}: <span dir="ltr">{fmtLabelDate(x.quote.labelDate)}</span>
            </p>
            {x.quote.match === "class" && <p className="mt-1 text-sm text-muted">{t.classMatch}</p>}
            <a href={dailyMedUrl(x.quote.setId)} target="_blank" rel="noopener noreferrer" className="link mt-2 inline-flex min-h-[44px] items-center gap-1.5 text-sm">
              {t.openLabel}
              <ExternalLink aria-hidden="true" className="h-4 w-4" />
            </a>
          </figure>
        </div>
      ) : (
        <p className="mt-4 text-muted">{t.noData}</p>
      )}

      <p className="mt-5 flex items-start gap-2 border-t border-border pt-4 text-sm">
        <MessageCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-secondary" />
        {t.talk}
      </p>
    </article>
  );
}

export function Results({ ids, checkedAt }: { ids: string[]; checkedAt: number }) {
  const { t, lang } = usePrefs();
  const announce = useAnnounce();
  const heading = useRef<HTMLHeadingElement>(null);
  const results = useMemo(() => checkPairs(ids, INDEX), [ids]);
  const sum = summarize(results);
  const found = results.length - sum.none;

  useEffect(() => {
    if (!checkedAt) return;
    announce(`${t.found(found)}. ${t.pairsChecked(results.length)}.`);
    heading.current?.focus();
    // Only when a new check runs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checkedAt]);

  const levels: ResultSeverity[] = ["major", "moderate", "minor", "none"];
  return (
    <section aria-labelledby="results-h" className="results-anim mt-10" key={checkedAt}>
      <div className="print-only mb-4 border-b border-border pb-3 text-sm">
        <p className="font-semibold">{t.printNote}</p>
        <p>{t.disclaimer}</p>
        <p>{fill(t.dataDate, { date: DATA.meta.openfda_last_updated })}</p>
        <p>{t.printedOn}: {new Date().toLocaleDateString(lang === "ar" ? "ar" : "en-GB")}</p>
      </div>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <h2 id="results-h" ref={heading} tabIndex={-1} className="text-2xl font-bold focus:outline-none">{t.resultsTitle}</h2>
        <button type="button" className="btn btn-ghost no-print" onClick={() => window.print()}>
          <Printer aria-hidden="true" className="h-4 w-4" />
          {t.print}
        </button>
      </div>

      <div className="pair-card mb-5 rounded-xl border border-border bg-surface p-5 sm:p-6" style={{ ["--i" as string]: 0 }}>
        <h3 className="text-sm font-semibold text-muted">{t.summary}</h3>
        <p className="mt-1 text-xl font-bold">
          {t.found(found)} <span className="font-normal text-muted">· {t.pairsChecked(results.length)}</span>
        </p>
        <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
          {levels.map((l) => (
            <li key={l} className="flex items-center gap-2">
              <SeverityBadge severity={l} />
              <span className="tabular-nums">{sum[l]}</span>
            </li>
          ))}
        </ul>
        {found === 0 && <p className="mt-4 font-medium">{t.allNoData}</p>}
      </div>

      <div className="grid gap-4">
        {results.map((r, i) => (
          <PairCard key={r.key} r={r} i={i + 1} />
        ))}
      </div>
    </section>
  );
}
