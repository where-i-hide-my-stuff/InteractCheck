import { useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Search } from "lucide-react";
import { DATA } from "@/lib/data";
import { createSearch, type SearchHit } from "@/lib/search";
import { usePrefs } from "@/lib/prefs";
import { Link } from "@/lib/router";
import { cn } from "./ui";

const search = createSearch(DATA.drugs);

/**
 * ARIA 1.2 combobox: input[role=combobox] + listbox with aria-activedescendant.
 * Arrow keys move, Enter picks, Escape closes. Result count goes to a live region.
 */
export function DrugCombobox({ onPick, inList }: { onPick: (id: string) => void; inList: string[] }) {
  const { t, lang } = usePrefs();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const uid = useId();
  const listId = `${uid}-list`;
  const optId = (i: number) => `${uid}-opt-${i}`;

  const hits: SearchHit[] = useMemo(() => search(q), [q]);
  const show = open && q.trim().length >= 2;

  const pick = (h: SearchHit | undefined) => {
    if (!h) return;
    onPick(h.drug.id);
    setQ("");
    setActive(0);
    setOpen(false);
    input.current?.focus();
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((a) => (hits.length ? (a + 1) % hits.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setOpen(true);
      setActive((a) => (hits.length ? (a - 1 + hits.length) % hits.length : 0));
    } else if (e.key === "Enter") {
      if (show && hits.length) {
        e.preventDefault();
        pick(hits[active]);
      }
    } else if (e.key === "Escape") {
      if (show) {
        e.preventDefault();
        setOpen(false);
      } else setQ("");
    } else if (e.key === "Home" && show) {
      e.preventDefault();
      setActive(0);
    } else if (e.key === "End" && show) {
      e.preventDefault();
      setActive(Math.max(0, hits.length - 1));
    }
  };

  return (
    <div className="relative">
      <label htmlFor={`${uid}-input`} className="mb-2 block font-semibold">{t.searchLabel}</label>
      <div className="relative">
        <Search aria-hidden="true" className="pointer-events-none absolute start-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
        <input
          ref={input}
          id={`${uid}-input`}
          type="text"
          role="combobox"
          aria-expanded={show}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={show && hits.length ? optId(active) : undefined}
          aria-describedby={`${uid}-count`}
          autoComplete="off"
          spellCheck={false}
          maxLength={60}
          value={q}
          placeholder={t.searchPlaceholder}
          onChange={(e) => {
            setQ(e.target.value);
            setActive(0);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => window.setTimeout(() => setOpen(false), 120)}
          onKeyDown={onKey}
          className="min-h-[56px] w-full rounded-lg border border-border bg-surface pe-4 ps-12 text-lg text-text shadow-sm transition-colors placeholder:text-muted focus:border-primary focus:outline-none focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-focus"
        />
      </div>
      <p id={`${uid}-count`} className="sr-only" aria-live="polite">
        {show ? t.resultsCount(hits.length) : ""}
      </p>
      <ul
        id={listId}
        role="listbox"
        aria-label={t.searchLabel}
        hidden={!show || hits.length === 0}
        className="absolute inset-x-0 top-full z-30 mt-2 max-h-80 overflow-auto rounded-lg border border-border bg-surface p-1 shadow-lg"
      >
        {hits.map((h, i) => {
          const already = inList.includes(h.drug.id);
          return (
            <li
              key={h.drug.id}
              id={optId(i)}
              role="option"
              aria-selected={i === active}
              aria-disabled={already || undefined}
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => setActive(i)}
              onClick={() => pick(h)}
              className={cn(
                "flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-md px-3 py-2",
                i === active && "bg-bg outline outline-2 outline-primary",
                already && "opacity-70",
              )}
            >
              <span className="min-w-0">
                <bdi dir="ltr" className="font-semibold">{h.drug.generic}</bdi>
                {lang === "ar" && <span className="ms-2 text-muted">{h.drug.ar}</span>}
                {h.matchedBrand && (
                  <span className="ms-2 text-sm text-muted">
                    · <bdi dir="ltr">{t.brandOf(h.matchedBrand)}</bdi>
                  </span>
                )}
              </span>
              <span className="shrink-0 text-sm text-muted">{already ? t.inList : h.drug.class[lang]}</span>
            </li>
          );
        })}
      </ul>
      {show && hits.length === 0 && (
        <div className="absolute inset-x-0 top-full z-30 mt-2 rounded-lg border border-border bg-surface p-4 text-sm shadow-lg">
          <p>{t.noMatch}</p>
          <Link to={{ page: "library" }} className="link mt-2 inline-block">{t.browseList}</Link>
        </div>
      )}
    </div>
  );
}
