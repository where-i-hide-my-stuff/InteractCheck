import { useState, type FormEvent } from "react";
import { DATA, type ResultSeverity, type Term } from "@/lib/data";
import { normalize } from "@/lib/search";
import { usePrefs } from "@/lib/prefs";
import { Link } from "@/lib/router";
import { PageTitle, SeverityBadge, cn } from "@/components/ui";
import { FEEDBACK_EMAIL } from "@/i18n/strings";

export function Guide() {
  const { t } = usePrefs();
  const levels: ResultSeverity[] = ["major", "moderate", "minor", "none"];
  const terms: Term[] = ["cyp450", "qt", "serotonin", "additive"];
  return (
    <div className="wrap py-10">
      <PageTitle title={t.guideTitle} lead={t.guideLead} />
      <section aria-labelledby="levels-h" className="mb-12">
        <h2 id="levels-h" className="mb-4 text-xl font-bold">{t.levels}</h2>
        <ul className="grid gap-3">
          {levels.map((l) => (
            <li key={l} className="grid items-center gap-3 rounded-xl border border-border bg-surface p-4 sm:grid-cols-[12rem_7rem_1fr]">
              <SeverityBadge severity={l} long />
              <span className="flex items-center gap-2 text-sm text-muted">
                <span aria-hidden="true" className={cn("pair-line inline-block w-12 flex-none", `sev-${l}`)} />
                {t.sevLine[l]}
              </span>
              <p>{t.levelText[l]}</p>
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="terms-h">
        <h2 id="terms-h" className="mb-4 text-xl font-bold">{t.glossary}</h2>
        <dl className="grid gap-6 sm:grid-cols-2">
          {terms.map((k) => {
            const g = t.glossaryItems[k];
            return (
              <div key={k} id={`term-${k}`} className="border-s-2 border-secondary ps-4">
                <dt className="font-bold">{g.title}</dt>
                <dd className="mt-1">{g.body}</dd>
                <dd className="mt-2 text-sm text-muted">{g.example}</dd>
              </div>
            );
          })}
        </dl>
      </section>
    </div>
  );
}

export function Methods() {
  const { t } = usePrefs();
  return (
    <div className="wrap py-10">
      <PageTitle title={t.methodsTitle} />
      <div className="grid max-w-prose gap-8">
        {t.methods.map((m) => (
          <section key={m.h}>
            <h2 className="mb-2 text-xl font-bold">{m.h}</h2>
            <p>{m.p}</p>
          </section>
        ))}
        <section>
          <h2 className="mb-2 text-xl font-bold">{t.sourcesTitle}</h2>
          <ul className="grid gap-1">
            {t.sources.map((s) => (
              <li key={s.url}>
                <a href={s.url} target="_blank" rel="noopener noreferrer" className="link inline-flex min-h-[44px] items-center">{s.name}</a>
              </li>
            ))}
          </ul>
          <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
            <dt className="text-muted">openFDA</dt>
            <dd dir="ltr" className="text-start">{DATA.meta.openfda_last_updated}</dd>
            <dt className="text-muted">{t.retrieved}</dt>
            <dd dir="ltr" className="text-start">{DATA.meta.retrieved}</dd>
          </dl>
          <p className="mt-4 text-sm text-muted">{t.updateNote}</p>
        </section>
      </div>
    </div>
  );
}

export function About() {
  const { t } = usePrefs();
  return (
    <div className="wrap py-10">
      <PageTitle title={t.aboutTitle} />
      <div className="grid max-w-prose gap-4">
        {t.about.map((p) => (
          <p key={p}>{p}</p>
        ))}
        <section className="mt-4 rounded-xl border border-border bg-surface p-5">
          <h2 className="mb-2 text-lg font-bold">{t.aboutDisclaimerTitle}</h2>
          <p className="font-semibold">{t.disclaimer}</p>
          <p className="mt-2">{t.emergency}</p>
        </section>
      </div>
    </div>
  );
}

const DRUG_WORDS = DATA.drugs.flatMap((d) => [d.generic, d.ar, ...d.brands]).map(normalize);

export function Feedback() {
  const { t } = usePrefs();
  const [name, setName] = useState("");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [link, setLink] = useState<string | null>(null);
  const configured = FEEDBACK_EMAIL.includes("@");
  const n = normalize(msg);
  const mentionsDrug = n.length > 0 && DRUG_WORDS.some((w) => w.length > 3 && n.includes(w));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!msg.trim()) {
      setError(t.messageRequired);
      setLink(null);
      document.getElementById("fb-msg")?.focus();
      return;
    }
    if (!configured) return;
    const body = (name.trim() ? `${name.trim()}:\n\n` : "") + msg.trim();
    setLink(`mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent("InteractCheck feedback")}&body=${encodeURIComponent(body)}`);
  };

  return (
    <div className="wrap py-10">
      <PageTitle title={t.feedbackTitle} lead={t.feedbackLead} />
      {!configured && (
        <p role="note" className="mb-6 max-w-prose rounded-lg border border-dashed border-sev-moderate px-4 py-3 font-medium">
          {t.notConfigured}
        </p>
      )}
      <form onSubmit={submit} noValidate className="grid w-full max-w-xl gap-5">
        <div className="grid min-w-0 gap-1.5">
          <label htmlFor="fb-name" className="font-semibold">{t.name}</label>
          <input id="fb-name" autoComplete="name" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} className="min-h-[48px] w-full min-w-0 rounded-lg border border-field bg-surface px-4 focus:border-primary focus:outline-none focus-visible:outline-[3px] focus-visible:outline-focus" />
        </div>
        <div className="grid min-w-0 gap-1.5">
          <label htmlFor="fb-msg" className="font-semibold">{t.message}</label>
          <textarea
            id="fb-msg"
            rows={6}
            maxLength={2000}
            required
            aria-required="true"
            aria-invalid={!!error}
            aria-describedby="fb-msg-err fb-msg-warn"
            value={msg}
            onChange={(e) => {
              setMsg(e.target.value);
              if (error && e.target.value.trim()) setError("");
            }}
            onBlur={() => !msg.trim() && msg.length > 0 && setError(t.messageRequired)}
            className={cn("w-full min-w-0 rounded-lg border bg-surface px-4 py-3 focus:border-primary focus:outline-none focus-visible:outline-[3px] focus-visible:outline-focus", error ? "border-sev-major" : "border-field")}
          />
          <p id="fb-msg-err" className="min-h-[1.25rem] text-sm font-medium text-sev-major-text" aria-live="polite">{error}</p>
          <p id="fb-msg-warn" className="text-sm font-medium text-sev-moderate-text" aria-live="polite">{mentionsDrug ? t.healthWarning : ""}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" className="btn btn-primary" disabled={!configured}>{t.sendEmail}</button>
          <span className="text-sm text-muted">{t.emailNote}</span>
        </div>
        {link && (
          <a href={link} className="btn btn-ghost justify-self-start">{t.sendEmail} →</a>
        )}
      </form>
    </div>
  );
}

export function NotFound() {
  const { t } = usePrefs();
  return (
    <div className="wrap py-16">
      <PageTitle title={t.notFoundTitle} lead={t.notFoundText} />
      <Link to={{ page: "check" }} className="btn btn-primary">{t.home}</Link>
    </div>
  );
}
