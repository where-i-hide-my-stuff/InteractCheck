import { createContext, useCallback, useContext, useEffect, useState, type AnchorHTMLAttributes, type ReactNode } from "react";

export type Page = "check" | "library" | "drug" | "guide" | "methods" | "about" | "feedback" | "notfound";
export interface Route {
  page: Page;
  /** Medicine id on the drug page. */
  param?: string;
}

// Normal builds use real paths (/library/warfarin). The single-file preview uses #library and #drug-warfarin.
const HASH = import.meta.env.VITE_ROUTER === "hash";
const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");
const PAGES: Page[] = ["library", "guide", "methods", "about", "feedback"];

export function parse(raw: string): Route {
  const s = raw.replace(/^\/|\/$/g, "");
  if (s === "" || s === "check") return { page: "check" };
  if (HASH && s.startsWith("drug-")) return { page: "drug", param: s.slice(5) };
  const [first, second] = s.split("/");
  if (first === "library" && second) return { page: "drug", param: second };
  if ((PAGES as string[]).includes(first) && !second) return { page: first as Page };
  return { page: "notfound" };
}

const read = (): Route => parse(HASH ? window.location.hash.slice(1) : window.location.pathname.slice(BASE.length));

export function href(r: Route): string {
  if (HASH) return r.page === "check" ? "#check" : r.page === "drug" ? `#drug-${r.param}` : `#${r.page}`;
  if (r.page === "check") return `${BASE}/`;
  if (r.page === "drug") return `${BASE}/library/${r.param}`;
  return `${BASE}/${r.page}`;
}

const RouterCtx = createContext<{ route: Route; go: (r: Route) => void }>({ route: { page: "check" }, go: () => {} });

export function RouterProvider({ children }: { children: ReactNode }) {
  const [route, setRoute] = useState<Route>(read);
  useEffect(() => {
    const sync = () => setRoute(read());
    window.addEventListener(HASH ? "hashchange" : "popstate", sync);
    return () => window.removeEventListener(HASH ? "hashchange" : "popstate", sync);
  }, []);
  const go = useCallback((r: Route) => {
    if (HASH) window.location.hash = href(r).slice(1);
    else {
      window.history.pushState(null, "", href(r));
      setRoute(r);
    }
    window.scrollTo(0, 0);
  }, []);
  return <RouterCtx.Provider value={{ route, go }}>{children}</RouterCtx.Provider>;
}

export const useRouter = () => useContext(RouterCtx);

export function Link({ to, onClick, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { to: Route }) {
  const { go } = useRouter();
  return (
    <a
      href={href(to)}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        go(to);
      }}
      {...rest}
    />
  );
}
