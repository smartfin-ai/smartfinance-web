import { useTranslations } from "next-intl";

import { Link } from "@/i18n/routing";

export function SiteFooter() {
  const t = useTranslations("privacy");
  return <footer className="sf-site-footer sf-container">
    <nav aria-label={t("footerLabel")}>
      <Link href="/privacy">{t("link")}</Link>
    </nav>
  </footer>;
}
