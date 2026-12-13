import { getTranslations } from "next-intl/server";

import { Link } from "@/i18n/routing";

export default async function WorkspaceNotFound() {
  const [t, nav] = await Promise.all([getTranslations("p1"), getTranslations("nav")]);
  return <section className="sf-card sf-state">
    <h1>{t("unavailable")}</h1>
    <Link className="sf-button" href="/dashboard">{nav("dashboard")}</Link>
  </section>;
}
