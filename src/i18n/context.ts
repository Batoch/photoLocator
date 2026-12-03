import { createContext, useContext } from "react";
import type { Lang, MessageKey } from "./messages";

/** Message keys that have plural forms (`photoCount_one`, `photoCount_other` → `photoCount`). */
export type PluralKey = MessageKey extends infer K ? (K extends `${infer Base}_other` ? Base : never) : never;

export type Vars = Record<string, string | number>;

export interface I18n {
  lang: Lang;
  locale: string;
  setLang: (lang: Lang) => void;
  t: (key: MessageKey, vars?: Vars) => string;
  /** Plural form for `count`, with `{n}` replaced by the formatted count. */
  tn: (key: PluralKey, count: number) => string;
  formatDate: (date: Date) => string;
  formatNumber: (value: number, options?: Intl.NumberFormatOptions) => string;
}

export const I18nContext = createContext<I18n | null>(null);

export function useI18n(): I18n {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside <I18nProvider>");
  return ctx;
}
