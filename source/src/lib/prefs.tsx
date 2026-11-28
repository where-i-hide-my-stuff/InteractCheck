import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { STRINGS, type Lang, type Strings } from "@/i18n/strings";

export const THEMES = ["clinical", "teal", "violet", "sage", "sand", "contrast"] as const;
export type Theme = (typeof THEMES)[number];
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

const isTheme = (v: unknown): v is Theme => typeof v === "string" && (THEMES as readonly string[]).includes(v);
const isSize = (v: unknown): v is TextSize => v === "sm" || v === "md" || v === "lg";

function initialTheme(): Theme {
  // Light themes only: first visit always gets Clinical Blue.
  const saved = storage.get<unknown>("ic-theme");
  return isTheme(saved) ? saved : "clinical";
}

/** Brand (30%) colour per theme, used for the browser bar and the theme swatches. */
export const THEME_SWATCH: Record<Theme, [string, string, string]> = {
  clinical: ["#f6f5f4", "#1b4965", "#2d7f70"],
  teal: ["#faf8f5", "#163b46", "#7b3f6e"],
  violet: ["#f6f5f4", "#4a4678", "#2d7f70"],
  sage: ["#f4f6f2", "#2a4a33", "#1f4e79"],
  sand: ["#f8f4ee", "#1e3a5f", "#2d7f70"],
  contrast: ["#ffffff", "#000000", "#0b4fd6"],
};
const THEME_BRAND = Object.fromEntries(Object.entries(THEME_SWATCH).map(([k, v]) => [k, v[1]])) as Record<Theme, string>;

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
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_BRAND[theme]);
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
