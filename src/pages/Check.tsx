import { useRef } from "react";
import { X } from "lucide-react";
import { DATA } from "@/lib/data";
import { MAX_DRUGS, MIN_DRUGS } from "@/lib/match";
import { useList } from "@/lib/list";
import { usePrefs } from "@/lib/prefs";
import { DrugCombobox } from "@/components/Combobox";
import { Results } from "@/components/Results";
import { cn, useAnnounce } from "@/components/ui";

const EXAMPLES: string[][] = [
  ["warfarin", "aspirin", "omeprazole"],
  ["sertraline", "tramadol"],
  ["simvastatin", "clarithromycin", "metformin"],
];

export default function Check() {
  const { t, lang } = usePrefs();
  const { ids, add, remove, clear, check, checkedIds, checkedAt } = useList();
  const announce = useAnnounce();
  const trayRef = useRef<HTMLUListElement>(null);

  const onPick = (id: string) => {
    const name = DATA.byId[id].generic;
    const status = add(id);
    announce(status === "added" ? t.added(name) : status === "duplicate" ? t.duplicate(name) : t.full(MAX_DRUGS));
  };

  const onRemove = (id: string, index: number) => {
    remove(id);
    announce(t.removed(DATA.byId[id].generic));
    // Keep keyboard focus in the tray: next chip, or previous, or the search box.
    window.setTimeout(() => {
      const buttons = trayRef.current?.querySelectorAll<HTMLButtonElement>("button[data-remove]");
      const next = buttons?.[Math.min(index, (buttons?.length ?? 1) - 1)];
      (next ?? document.querySelector<HTMLInputElement>('input[role="combobox"]'))?.focus();
    }, 0);
  };

  const loadExample = (ex: string[]) => {
    clear();
    // Add after clear has applied.
    window.setTimeout(() => ex.forEach((id) => add(id)), 0);
  };

  const full = ids.length >= MAX_DRUGS;
  const canCheck = ids.length >= MIN_DRUGS;

  return (
    <div className="wrap py-10 sm:py-14">
      <section aria-labelledby="hero-h" className="max-w-3xl">
        <h1 id="hero-h" className="text-3xl font-bold leading-tight sm:text-[2.6rem]">{t.heroTitle}</h1>
        <p className="mt-4 max-w-prose text-lg text-muted">{t.heroLead}</p>

        <div className="mt-8 rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-7">
          <DrugCombobox onPick={onPick} inList={ids} />
          {full && <p className="mt-2 text-sm font-medium text-sev-moderate-text" role="status">{t.full(MAX_DRUGS)}</p>}

          <div className="mt-6">
            <div className="mb-2 flex items-baseline justify-between gap-3">
              <h2 className="font-semibold">{t.myList}</h2>
              <span className="text-sm tabular-nums text-muted" aria-live="polite">{t.listCount(ids.length, MAX_DRUGS)}</span>
            </div>
            {ids.length === 0 ? (
              <p className="rounded-lg border border-dashed border-border px-4 py-5 text-muted">{t.listEmpty}</p>
            ) : (
              <ul ref={trayRef} className="flex flex-wrap gap-2" aria-label={t.myList}>
                {ids.map((id, i) => {
                  const d = DATA.byId[id];
                  return (
                    <li key={id} className="chip pe-1">
                      <bdi dir="ltr" className="font-semibold">{d.generic}</bdi>
                      {lang === "ar" && <span className="text-sm text-muted">{d.ar}</span>}
                      <button
                        type="button"
                        data-remove={id}
                        onClick={() => onRemove(id, i)}
                        aria-label={t.remove(d.generic)}
                        className="-me-1 ms-0.5 inline-flex h-11 w-11 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface hover:text-text active:scale-95"
                      >
                        <X aria-hidden="true" className="h-4 w-4" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              className={cn("btn btn-accent px-6 text-lg")}
              disabled={!canCheck}
              aria-describedby={!canCheck ? "need-two" : undefined}
              onClick={check}
            >
              {t.check}
            </button>
            {!canCheck && <span id="need-two" className="text-sm text-muted">{t.needTwo}</span>}
            {ids.length > 0 && (
              <button type="button" className="btn btn-ghost ms-auto" onClick={clear}>
                {t.clearList}
              </button>
            )}
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted">{t.tryExample}</span>
          {EXAMPLES.map((ex) => (
            <button key={ex.join()} type="button" onClick={() => loadExample(ex)} className="inline-flex min-h-[44px] items-center rounded-full border border-border bg-surface px-3 transition-colors hover:border-primary active:scale-[0.98]">
              <bdi dir="ltr">{ex.map((id) => DATA.byId[id].generic).join(" + ")}</bdi>
            </button>
          ))}
        </div>
        <p className="mt-4 text-sm text-muted">{t.privacy}</p>
      </section>

      {checkedAt > 0 && checkedIds.length >= MIN_DRUGS && <Results ids={checkedIds} checkedAt={checkedAt} />}
    </div>
  );
}
