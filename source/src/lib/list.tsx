import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { addToList } from "./match";

/**
 * The user's medicine list. Kept in memory only (React state): it is never written to
 * storage, logged or sent anywhere, as the brief requires.
 */
interface ListState {
  ids: string[];
  add: (id: string) => "added" | "duplicate" | "full";
  remove: (id: string) => void;
  clear: () => void;
  /** Bumped when the user presses "Check": triggers the results view and its animation. */
  checkedAt: number;
  check: () => void;
  checkedIds: string[];
}

const Ctx = createContext<ListState | null>(null);

export function ListProvider({ children }: { children: ReactNode }) {
  const [ids, setIds] = useState<string[]>([]);
  const [checkedIds, setCheckedIds] = useState<string[]>([]);
  const [checkedAt, setCheckedAt] = useState(0);

  const add = useCallback(
    (id: string) => {
      const r = addToList(ids, id);
      if (r.status === "added") setIds(r.list);
      return r.status;
    },
    [ids],
  );
  const remove = useCallback((id: string) => setIds((cur) => cur.filter((x) => x !== id)), []);
  const clear = useCallback(() => {
    setIds([]);
    setCheckedIds([]);
  }, []);
  const check = useCallback(() => {
    setCheckedIds(ids);
    setCheckedAt(Date.now());
  }, [ids]);

  const value = useMemo(() => ({ ids, add, remove, clear, checkedAt, check, checkedIds }), [ids, add, remove, clear, checkedAt, check, checkedIds]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useList(): ListState {
  const v = useContext(Ctx);
  if (!v) throw new Error("useList must be used inside ListProvider");
  return v;
}
