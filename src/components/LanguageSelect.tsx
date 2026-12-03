import { LANGUAGES, useI18n, type Lang } from "@/i18n";

export function LanguageSelect() {
  const { lang, setLang, t } = useI18n();
  return (
    <select
      className="ml-auto h-8 cursor-pointer rounded-md border border-border bg-background px-2 text-xs text-foreground"
      aria-label={t("language")}
      data-testid="select-language"
      value={lang}
      onChange={(e) => setLang(e.target.value as Lang)}
    >
      {LANGUAGES.map((l) => (
        <option key={l.code} value={l.code} lang={l.code}>
          {l.label}
        </option>
      ))}
    </select>
  );
}
