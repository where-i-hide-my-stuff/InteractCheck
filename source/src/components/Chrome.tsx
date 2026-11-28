import { useEffect, useState } from "react";
import * as Popover from "@radix-ui/react-popover";
import { Menu, SlidersHorizontal, X } from "lucide-react";
import { DATA } from "@/lib/data";
import { THEMES, THEME_SWATCH, usePrefs, type TextSize } from "@/lib/prefs";
import { Link, useRouter, type Page } from "@/lib/router";
import { cn } from "./ui";
import { fill } from "@/i18n/strings";

const NAV: Exclude<Page, "drug" | "notfound">[] = ["check", "library", "guide", "methods", "about", "feedback"];

function DisplaySettings() {
  const { t, theme, setTheme, size, setSize } = usePrefs();
  const storageOk = (() => {
    try {
      localStorage.setItem("ic-probe", "1");
      localStorage.removeItem("ic-probe");
      return true;
    } catch {
      return false;
    }
  })();
  const sizes: { id: TextSize; label: string }[] = [
    { id: "sm", label: "A−" },
    { id: "md", label: "A" },
    { id: "lg", label: "A+" },
  ];
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <button type="button" className="btn btn-ghost px-3" aria-label={t.settings}>
          <SlidersHorizontal aria-hidden="true" className="h-5 w-5" />
          <span className="hidden sm:inline">{t.settings}</span>
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={8}
          collisionPadding={16}
          className="z-50 max-h-[80vh] w-80 overflow-auto rounded-xl border border-border bg-surface p-4 text-text shadow-xl"
          dir={document.documentElement.dir as "ltr" | "rtl"}
        >
          <fieldset>
            <legend className="mb-2 text-sm font-semibold">{t.theme}</legend>
            <div className="grid gap-1.5">
              {THEMES.map((th) => (
                <label key={th} className={cn("flex min-h-[48px] cursor-pointer items-center gap-3 rounded-lg border px-3", theme === th ? "border-primary shadow-[inset_0_0_0_1px_var(--primary)]" : "border-border")}>
                  <input type="radio" name="theme" value={th} checked={theme === th} onChange={() => setTheme(th)} className="h-4 w-4 accent-[var(--primary)]" />
                  <span className="flex" aria-hidden="true">
                    {THEME_SWATCH[th].map((c, i) => (
                      <span key={i} className="-me-1 h-4 w-4 rounded-full border border-black/20" style={{ background: c }} />
                    ))}
                  </span>
                  {t.themes[th]}
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset className="mt-4">
            <legend className="mb-2 text-sm font-semibold">{t.textSize}</legend>
            <div className="grid grid-cols-3 gap-1.5" dir="ltr">
              {sizes.map((s) => (
                <label key={s.id} className={cn("flex min-h-[48px] cursor-pointer items-center justify-center rounded-lg border font-semibold", size === s.id ? "border-primary" : "border-border")}>
                  <input type="radio" name="size" value={s.id} checked={size === s.id} onChange={() => setSize(s.id)} className="sr-only" aria-label={t.textSizes[s.id]} />
                  <span aria-hidden="true" className={cn(s.id === "sm" && "text-sm", s.id === "lg" && "text-lg")}>{s.label}</span>
                </label>
              ))}
            </div>
          </fieldset>
          {!storageOk && <p className="mt-3 text-sm text-muted">{t.noStorage}</p>}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

export function Header() {
  const { t, lang, setLang } = usePrefs();
  const { route } = useRouter();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [route]);
  const current = route.page === "drug" ? "library" : route.page;
  return (
    <header className="no-print border-b border-border bg-surface">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-2 focus:z-50 focus:rounded focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-fg">
        {t.skip}
      </a>
      <div className="wrap flex min-h-[64px] items-center gap-2 sm:gap-3">
        <Link to={{ page: "check" }} className="me-auto flex min-h-[44px] min-w-0 items-center gap-2 no-underline">
          <span className="text-xl font-bold text-primary">{t.brand}</span>
          <span className="hidden text-sm text-muted sm:inline" lang={lang === "ar" ? "en" : "ar"}>{t.brandAlt}</span>
          <span className="hidden rounded border border-dashed border-muted px-1.5 text-xs text-muted sm:inline">{t.demoName}</span>
        </Link>
        <button type="button" className="btn btn-ghost px-3" onClick={() => setLang(lang === "ar" ? "en" : "ar")} aria-label={t.switchLangLabel} lang={lang === "ar" ? "en" : "ar"}>
          {t.switchLang}
        </button>
        <DisplaySettings />
        <button type="button" className="btn btn-ghost px-3 lg:hidden" aria-expanded={open} aria-controls="site-nav" onClick={() => setOpen((o) => !o)} aria-label={open ? t.closeMenu : t.menu}>
          {open ? <X aria-hidden="true" className="h-5 w-5" /> : <Menu aria-hidden="true" className="h-5 w-5" />}
        </button>
      </div>
      <nav id="site-nav" aria-label={t.menu} className={cn("border-t border-border lg:block", open ? "block" : "hidden")}>
        <ul className="wrap flex flex-col py-2 lg:flex-row lg:gap-1">
          {NAV.map((p) => (
            <li key={p}>
              <Link
                to={{ page: p }}
                aria-current={current === p ? "page" : undefined}
                className={cn(
                  "flex min-h-[44px] items-center rounded-md px-3 font-medium text-muted hover:text-text",
                  current === p && "bg-bg text-text shadow-[inset_0_-2px_0_var(--primary)]",
                )}
              >
                {t.nav[p]}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}

export function Footer() {
  const { t } = usePrefs();
  return (
    <footer className="mt-16 border-t border-border bg-surface">
      <div className="wrap grid gap-3 py-8 text-sm">
        <p className="font-semibold">{t.disclaimer}</p>
        <p>{t.emergency}</p>
        <p className="text-muted">{fill(t.dataDate, { date: DATA.meta.openfda_last_updated })} {t.privacy}</p>
        <p className="text-muted">
          {t.brand} · {t.brandAlt} · {t.footerNote}
        </p>
      </div>
    </footer>
  );
}

/** Short disclaimer strip at the top of every page (the footer has the full one). */
export function SafetyStrip() {
  const { t } = usePrefs();
  return (
    <div className="border-b border-border bg-bg">
      <p className="wrap py-2 text-sm">
        <strong>{t.disclaimer}</strong> <span className="text-muted">{t.emergency}</span>
      </p>
    </div>
  );
}
