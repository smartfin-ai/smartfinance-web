import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

export function OptionalLabel({ children }: { children: ReactNode }) {
  const t = useTranslations("p1");
  return <span>{children} <small className="sf-muted">{t("optional")}</small></span>;
}
