import { getTranslations, setRequestLocale } from "next-intl/server";

import { LocaleSwitcher } from "@/components/LocaleSwitcher";
import { Link } from "@/i18n/routing";

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("home");

  return (
    <main className="sf-container">
      <header className="sf-header">
        <strong>{t("brand")}</strong>
        <LocaleSwitcher />
      </header>
      <section className="sf-card" style={{ marginBlockStart: 24 }}>
        <h1>{t("title")}</h1>
        <p className="sf-muted">{t("subtitle")}</p>
        <p>
          <Link className="sf-button" href="/login">
            {t("cta")}
          </Link>
        </p>
      </section>
    </main>
  );
}
