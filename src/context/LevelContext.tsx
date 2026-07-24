import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { getStoredLevel, LEVEL_STORAGE_KEY, type Level } from "../lib/level";

interface LevelContextValue {
  level: Level;
  setLevel: (level: Level) => void;
}

const LevelContext = createContext<LevelContextValue | null>(null);

export function LevelProvider({ children }: { children: ReactNode }) {
  const [level, setLevelState] = useState<Level>(getStoredLevel());

  const setLevel = (next: Level) => {
    setLevelState(next);
    try {
      window.localStorage.setItem(LEVEL_STORAGE_KEY, next);
    } catch {
      // ignore storage errors (e.g. private browsing) — level still works for this session
    }
  };

  const value = useMemo(() => ({ level, setLevel }), [level]);

  return <LevelContext.Provider value={value}>{children}</LevelContext.Provider>;
}

/** Read/set the student's current level from anywhere in the app.
 *  Defaults to "beginner" and persists across visits via localStorage. */
export function useLevel() {
  const ctx = useContext(LevelContext);
  if (!ctx) throw new Error("useLevel must be used inside <LevelProvider>");
  return ctx;
}
