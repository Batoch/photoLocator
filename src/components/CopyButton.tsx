import { useEffect, useState, type ReactNode } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n";

/** Copies `value` and briefly shows a confirmation. */
export function CopyButton({ value, children, testId }: { value: string; children: ReactNode; testId?: string }) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(timer);
  }, [copied]);

  return (
    <Button
      variant="outline"
      size="sm"
      title={value}
      data-testid={testId}
      onClick={async () => {
        await navigator.clipboard.writeText(value);
        setCopied(true);
      }}
    >
      {copied ? <Check className="text-primary" /> : <Copy />}
      <span aria-live="polite">{copied ? t("copied") : children}</span>
    </Button>
  );
}
