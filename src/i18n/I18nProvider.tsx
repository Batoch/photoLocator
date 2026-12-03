import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { I18nContext, type I18n } from "./context";
import { LANGUAGES, messages, type Lang } from "./messages";

const STORAGE_KEY = "lang";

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
    return {
      lang,
      setLang,
      t: (key) => messages[lang][key],
      formatDate: (date) =>
        date.toLocaleDateString(locale, {
          year: "numeric",
          month: "long",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }),
    };
  }, [lang, setLang]);

  return <I18nContext value={value}>{children}</I18nContext>;
}
