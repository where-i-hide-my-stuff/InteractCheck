import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { CircleHelp, Info, OctagonAlert, TriangleAlert, type LucideIcon } from "lucide-react";
import { DATA, type ResultSeverity } from "@/lib/data";
import { usePrefs } from "@/lib/prefs";
import { fill } from "@/i18n/strings";

export const cn = (...c: ClassValue[]) => twMerge(clsx(c));

/* ---------- Severity: icon + word + line style, never colour alone ---------- */

export const SEV_ICON: Record<ResultSeverity, LucideIcon> = { major: OctagonAlert, moderate: TriangleAlert, minor: Info, none: CircleHelp };
export const SEV_TEXT: Record<ResultSeverity, string> = {
  major: "text-sev-major-text",
  moderate: "text-sev-moderate-text",
  minor: "text-sev-minor-text",
  none: "text-sev-none-text",
};
const SEV_ICON_COLOR: Record<ResultSeverity, string> = { major: "text-sev-major", moderate: "text-sev-moderate", minor: "text-sev-minor", none: "text-sev-none" };

export function SeverityBadge({ severity, long = false, className }: { severity: ResultSeverity; long?: boolean; className?: string }) {
  const { t } = usePrefs();
  const Icon = SEV_ICON[severity];
  return (
    <span className={cn("inline-flex items-center gap-1.5 font-semibold", SEV_TEXT[severity], className)}>
      <Icon aria-hidden="true" className={cn("h-[1.1em] w-[1.1em] shrink-0", SEV_ICON_COLOR[severity])} strokeWidth={2.25} />
      <span>{long ? t.sevLong[severity] : t.sev[severity]}</span>
    </span>
  );
}

/* ---------- Medicine name: generic first, always LTR, Arabic beside it ---------- */

export function DrugName({ id, showAr = true, className }: { id: string; showAr?: boolean; className?: string }) {
  const { lang } = usePrefs();
  const d = DATA.byId[id];
  if (!d) return null;
  return (
    <span className={className}>
      <bdi dir="ltr" lang="en" className="drug-name font-semibold">{d.generic}</bdi>
      {showAr && lang === "ar" && <span className="ms-1.5 font-normal text-muted">({d.ar})</span>}
    </span>
  );
}

/* ---------- Banner shown on every page that uses the dataset ---------- */

export function SampleBanner() {
  const { t } = usePrefs();
  return (
    <div role="note" className="border-b border-border bg-banner text-banner-fg">
      <div className="wrap flex flex-wrap items-center gap-x-3 gap-y-1 py-2 text-sm">
        <strong className="tracking-wide">{t.sampleBanner}</strong>
        <span>{fill(t.sampleBannerMore, { drugs: DATA.drugs.length, pairs: DATA.interactions.length })}</span>
      </div>
    </div>
  );
}

/* ---------- Polite live region for announcements ---------- */

const AnnounceCtx = createContext<(msg: string) => void>(() => {});
export const useAnnounce = () => useContext(AnnounceCtx);

export function AnnouncerProvider({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState("");
  const timer = useRef<number>();
  const announce = useCallback((m: string) => {
    // Clear first so repeating the same message is announced again.
    setMsg("");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setMsg(m), 60);
  }, []);
  return (
    <AnnounceCtx.Provider value={announce}>
      {children}
      <div aria-live="polite" aria-atomic="true" className="sr-only" data-testid="announcer">{msg}</div>
    </AnnounceCtx.Provider>
  );
}

export function PageTitle({ eyebrow, title, lead }: { eyebrow?: string; title: string; lead?: string }) {
  return (
    <header className="mb-8 max-w-prose">
      {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
      <h1 className="text-3xl font-bold leading-tight text-text sm:text-4xl">{title}</h1>
      {lead && <p className="mt-3 text-lg text-muted">{lead}</p>}
    </header>
  );
}
