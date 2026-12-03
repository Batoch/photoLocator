import { createContext, useContext } from "react";

export type ThemePreference = "system" | "light" | "dark";

export interface Theme {
  preference: ThemePreference;
  setPreference: (p: ThemePreference) => void;
  /** What is actually shown. */
  dark: boolean;
}

export const ThemeContext = createContext<Theme | null>(null);

export function useTheme(): Theme {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used inside <ThemeProvider>");
  return ctx;
}
