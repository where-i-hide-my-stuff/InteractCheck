import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, ExternalLink } from "lucide-react";
import { DATA, dailyMedUrl, fmtLabelDate } from "@/lib/data";
import { normalize } from "@/lib/search";
import { useList } from "@/lib/list";
import { usePrefs } from "@/lib/prefs";
import { Link } from "@/lib/router";
import { PageTitle, SeverityBadge, useAnnounce } from "@/components/ui";
import { MAX_DRUGS } from "@/lib/match";

const SORTED = [...DATA.drugs].sort((a, b) => a.generic.localeCompare(b.generic, "en"));

export function Library() {
  const { t, lang } = usePrefs();
  const [q, setQ] = useState("");
  const list = useMemo(() => {
    const n = normalize(q);
    if (!n) return SORTED;
    return SORTED.filter((d) => [d.generic, d.ar, ...d.brands].some((x) => normalize(x).includes(n)));
  }, [q]);
  // Group by first Latin letter.
  const groups = useMemo(() => {
    const g = new Map<string, typeof SORTED>();
    for (const d of list) {
      const k = d.generic[0].toUpperCase();
      g.set(k, [...(g.get(k) ?? []), d]);
    }
    return [...g.entries()];
  }, [list]);

  return (
    <div className="wrap py-10">
      <PageTitle title={t.libTitle} lead={t.libLead} />
      <div className="mb-6 max-w-md">
        <label htmlFor="lib-filter" className="mb-2 block font-semibold">{t.libFilter}</label>
        <input id="lib-filter" type="search" value={q} onChange={(e) => setQ(e.target.value)} maxLength={60} className="min-h-[48px] w-full rounded-lg border border-border bg-surface px-4 text-text focus:border-primary focus:outline-none focus-visible:outline-[3px] focus-visible:outline-focus" />
        <p className="mt-2 text-sm text-muted" aria-live="polite">{t.libCount(list.length)}</p>
      </div>
      <div className="grid gap-8">
        {groups.map(([letter, drugs]) => (
          <section key={letter} aria-labelledby={`letter-${letter}`}>
            <h2 id={`letter-${letter}`} className="mb-2 border-b border-border pb-1 font-mono text-lg font-semibold text-secondary" dir="ltr">{letter}</h2>
            <ul className="grid gap-x-8 sm:grid-cols-2">
              {drugs.map((d) => (
                <li key={d.id} className="border-b border-border/60">
                  <Link to={{ page: "drug", param: d.id }} className="flex min-h-[52px] items-center justify-between gap-3 py-2 hover:text-primary">
                    <span className="min-w-0">
                      <bdi dir="ltr" className="font-semibold">{d.generic}</bdi>
                      <span className="ms-2 text-sm text-muted">{lang === "ar" ? d.ar : d.class.en}</span>
                    </span>
                    <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0 text-muted rtl:-scale-x-100" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

export function DrugPage({ id }: { id: string }) {
  const { t, lang } = usePrefs();
  const { ids, add } = useList();
  const announce = useAnnounce();
  const d = DATA.byId[id];
  if (!d) {
    return (
      <div className="wrap py-10">
        <p>{t.notFoundDrug}</p>
        <Link to={{ page: "library" }} className="link mt-3 inline-block">{t.back}</Link>
      </div>
    );
  }
  const pairs = DATA.interactions.filter((i) => i.a === id || i.b === id);
  const inList = ids.includes(id);
  return (
    <div className="wrap py-10">
      <Link to={{ page: "library" }} className="link mb-6 inline-flex min-h-[44px] items-center gap-1.5">
        <ArrowLeft aria-hidden="true" className="h-4 w-4 rtl:-scale-x-100" />
        {t.back}
      </Link>
      <header className="mb-8">
        <h1 className="text-3xl font-bold sm:text-4xl">
          <bdi dir="ltr">{d.generic}</bdi>
        </h1>
        <p className="mt-1 text-xl text-muted" lang="ar" dir="rtl">{d.ar}</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            className="btn btn-primary"
            disabled={inList || ids.length >= MAX_DRUGS}
            onClick={() => {
              const s = add(id);
              announce(s === "added" ? t.added(d.generic) : s === "duplicate" ? t.duplicate(d.generic) : t.full(MAX_DRUGS));
            }}
          >
            {inList ? t.inList : t.addToList}
          </button>
          {inList && <Link to={{ page: "check" }} className="btn btn-ghost">{t.nav.check}</Link>}
        </div>
      </header>

      <dl className="mb-10 grid max-w-3xl gap-5 sm:grid-cols-2">
        <div>
          <dt className="text-sm font-semibold text-muted">{t.drugClass}</dt>
          <dd className="mt-1">{d.class[lang]}</dd>
        </div>
        <div>
          <dt className="text-sm font-semibold text-muted">{t.brands}</dt>
          <dd className="mt-1" dir="ltr" style={{ textAlign: "start" }}>{d.brands.join(", ")}</dd>
        </div>
      </dl>

      <section aria-labelledby="pairs-h" className="mb-10">
        <h2 id="pairs-h" className="mb-3 text-xl font-bold">{t.knownPairs}</h2>
        {pairs.length === 0 ? (
          <p className="text-muted">{t.noPairs} {t.noData.split(". ").slice(-1)}</p>
        ) : (
          <ul className="grid gap-2">
            {pairs.map((p) => {
              const other = DATA.byId[p.a === id ? p.b : p.a];
              return (
                <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border border-border bg-surface px-4 py-3">
                  <SeverityBadge severity={p.severity} />
                  <Link to={{ page: "drug", param: other.id }} className="link"><bdi dir="ltr">{other.generic}</bdi></Link>
                  <span className="text-sm text-muted">{p.effect[lang]}</span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {d.label && (
        <section aria-labelledby="label-h" className="max-w-3xl">
          <h2 id="label-h" className="mb-1 text-xl font-bold">{t.labelSection}: {d.label.section}</h2>
          <p className="mb-3 text-sm text-muted">
            <bdi dir="ltr">{d.label.title}</bdi> · {t.labelDate}: <span dir="ltr">{fmtLabelDate(d.label.labelDate)}</span>
          </p>
          <div lang="en" dir="ltr" className="max-h-[28rem] overflow-auto whitespace-pre-line rounded-lg border border-border bg-surface p-4 text-start font-mono text-sm leading-relaxed" tabIndex={0} aria-label={d.label.section}>
            {d.label.text}
          </div>
          {d.label.truncated && <p className="mt-2 text-sm text-muted">{t.truncatedNote}</p>}
          <a href={dailyMedUrl(d.label.setId)} target="_blank" rel="noopener noreferrer" className="link mt-2 inline-flex min-h-[44px] items-center gap-1.5">
            {t.openLabel}
            <ExternalLink aria-hidden="true" className="h-4 w-4" />
          </a>
        </section>
      )}
    </div>
  );
}
