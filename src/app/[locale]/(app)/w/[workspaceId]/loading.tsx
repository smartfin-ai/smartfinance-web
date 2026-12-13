import { getTranslations } from "next-intl/server";

export default async function Loading() {
  const t = await getTranslations("p1");
  return <section className="sf-card sf-state sf-skeleton" role="status">
    {t("loading")}<span aria-hidden="true" />
  </section>;
}
