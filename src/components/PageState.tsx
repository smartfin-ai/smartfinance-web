import { getTranslations } from "next-intl/server";

export async function LoadError() {
  const t = await getTranslations("p1");
  return <section className="sf-card sf-state sf-state--error" role="alert">{t("loadError")}</section>;
}
