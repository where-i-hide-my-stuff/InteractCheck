import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { STRINGS, type Lang, type Strings } from "@/i18n/strings";

export type Theme = "light" | "dark" | "contrast";
export type TextSize = "sm" | "md" | "lg";

/** localStorage that never throws (private windows, blocked site data). */
export const storage = {
  get<T>(key: string): T | null {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? null : (JSON.parse(raw) as T);
    } catch {
      return null;
    }
  },
  set(key: string, value: unknown): void {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* storage blocked: settings just won't be remembered */
    }
  },
};

const isTheme = (v: unknown): v is Theme => v === "light" || v === "dark" || v === "contrast";
const isSize = (v: unknown): v is TextSize => v === "sm" || v === "md" || v === "lg";

function initialTheme(): Theme {
  const saved = storage.get<unknown>("ic-theme");
  if (isTheme(saved)) return saved;
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

interface Prefs {
  lang: Lang;
  t: Strings;
  setLang: (l: Lang) => void;
  theme: Theme;
  setTheme: (t: Theme) => void;
  size: TextSize;
  setSize: (s: TextSize) => void;
}

const Ctx = createContext<Prefs | null>(null);

export function PrefsProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(() => (storage.get<unknown>("ic-lang") === "en" ? "en" : "ar"));
  const [theme, setTheme] = useState<Theme>(initialTheme);
  const [size, setSize] = useState<TextSize>(() => {
    const s = storage.get<unknown>("ic-text");
    return isSize(s) ? s : "md";
  });

  useEffect(() => {
    const el = document.documentElement;
    el.lang = lang;
    el.dir = STRINGS[lang].dir;
    storage.set("ic-lang", lang);
  }, [lang]);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "light" ? "#1B4965" : theme === "dark" ? "#0F1A22" : "#000000");
    storage.set("ic-theme", theme);
  }, [theme]);
  useEffect(() => {
    document.documentElement.dataset.text = size;
    storage.set("ic-text", size);
  }, [size]);

  const value = useMemo(() => ({ lang, t: STRINGS[lang], setLang, theme, setTheme, size, setSize }), [lang, theme, size]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePrefs(): Prefs {
  const v = useContext(Ctx);
  if (!v) throw new Error("usePrefs must be used inside PrefsProvider");
  return v;
}
