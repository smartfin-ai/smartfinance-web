import { useTranslations } from "next-intl";

import { Link } from "@/i18n/routing";

export function SiteFooter() {
  const t = useTranslations("accessibility");
  return <footer className="sf-site-footer">
    <nav className="sf-container" aria-label={t("footer")}>
      <Link href="/accessibility">{t("title")}</Link>
    </nav>
  </footer>;
}
