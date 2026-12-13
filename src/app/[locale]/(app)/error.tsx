"use client";

import { useTranslations } from "next-intl";

export default function AppError({ reset }: { reset: () => void }) {
  const t = useTranslations("p1");
  return (
    <section className="sf-card sf-state sf-state--error" role="alert">
      <p>{t("loadError")}</p>
      <button className="sf-button" onClick={reset}>{t("retry")}</button>
    </section>
  );
}
