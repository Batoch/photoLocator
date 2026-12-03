import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { I18nContext, type I18n, type Vars } from "./context";
import { LANGUAGES, messages, type Lang, type MessageKey } from "./messages";

const STORAGE_KEY = "lang";

function interpolate(text: string, vars?: Vars): string {
  return vars ? text.replace(/\{(\w+)\}/g, (match, name: string) => (name in vars ? String(vars[name]) : match)) : text;
}

function isLang(value: unknown): value is Lang {
  return typeof value === "string" && value in messages;
}

/** ?lang= in the URL, then the saved choice, then the browser languages, then English. */
function detectLang(): Lang {
  const fromUrl = new URLSearchParams(window.location.search).get("lang");
  if (isLang(fromUrl)) return fromUrl;
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (isLang(saved)) return saved;
  } catch {
    // storage unavailable (private mode, blocked cookies)
  }
  for (const l of navigator.languages ?? [navigator.language]) {
    const code = l.slice(0, 2).toLowerCase();
    if (isLang(code)) return code;
  }
  return "en";
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(detectLang);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = messages[lang].docTitle;
    document.querySelector('meta[name="description"]')?.setAttribute("content", messages[lang].metaDesc);
  }, [lang]);

  const value = useMemo<I18n>(() => {
    const locale = LANGUAGES.find((l) => l.code === lang)!.locale;
    const plural = new Intl.PluralRules(locale);
    const number = new Intl.NumberFormat(locale);
    const t: I18n["t"] = (key, vars) => interpolate(messages[lang][key], vars);
    return {
      lang,
      locale,
      setLang,
      t,
      tn: (key, count) => {
        const form = `${key}_${plural.select(count)}` as MessageKey;
        return t(form in messages[lang] ? form : (`${key}_other` as MessageKey), { n: number.format(count) });
      },
      formatDate: (date) =>
        date.toLocaleDateString(locale, {
          year: "numeric",
          month: "long",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }),
      formatNumber: (n, options) => new Intl.NumberFormat(locale, options).format(n),
    };
  }, [lang, setLang]);

  return <I18nContext value={value}>{children}</I18nContext>;
}
