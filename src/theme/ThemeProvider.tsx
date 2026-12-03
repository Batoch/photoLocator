import { useEffect, useMemo, useSyncExternalStore, type ReactNode } from "react";
import { usePersistentState } from "@/hooks/usePersistentState";
import { ThemeContext, type Theme, type ThemePreference } from "./context";

// Keep in sync with the inline script in index.html, which applies the theme before the first paint.
const STORAGE_KEY = "theme";
const QUERY = "(prefers-color-scheme: dark)";

const isPreference = (v: unknown): v is ThemePreference => v === "system" || v === "light" || v === "dark";

function subscribe(onChange: () => void) {
  const mq = window.matchMedia(QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setPreference] = usePersistentState<ThemePreference>(STORAGE_KEY, "system", isPreference);
  const systemDark = useSyncExternalStore(subscribe, () => window.matchMedia(QUERY).matches);
  const dark = preference === "dark" || (preference === "system" && systemDark);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", dark);
    root.style.colorScheme = dark ? "dark" : "light";
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#121212" : "#ffffff");
  }, [dark]);

  const value = useMemo<Theme>(() => ({ preference, setPreference, dark }), [preference, setPreference, dark]);
  return <ThemeContext value={value}>{children}</ThemeContext>;
}
