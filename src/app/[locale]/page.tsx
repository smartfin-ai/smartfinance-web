import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";

import { Brand } from "@/components/Brand";
import { LocaleSwitcher } from "@/components/LocaleSwitcher";
import { Link } from "@/i18n/routing";

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, dashboard, format] = await Promise.all([
    getTranslations("home"),
    getTranslations("dashboard"),
    getFormatter(),
  ]);
  const money = (amount: number) => format.number(amount, {
    style: "currency", currency: "ILS", maximumFractionDigits: 0,
  });

  return (
    <>
      <header className="sf-header sf-container">
        <Brand />
        <LocaleSwitcher />
      </header>
      <main className="sf-container sf-home">
        <section className="sf-hero" aria-labelledby="home-title">
          <div>
            <p className="sf-eyebrow">{t("audience")}</p>
            <h1 id="home-title">{t("title")}</h1>
            <p className="sf-hero-copy">{t("subtitle")}</p>
            <Link className="sf-button" href="/login">
              {t("cta")} <span className="sf-arrow" aria-hidden="true">→</span>
            </Link>
          </div>
          <div className="sf-preview-stage">
            <figure className="sf-preview">
              <figcaption>{t("preview")}</figcaption>
              <div className="sf-preview-balance">
                <span>{dashboard("balance")}</span>
                <strong><bdi>{money(24680)}</bdi></strong>
              </div>
              <dl className="sf-preview-chart">
                <div>
                  <dt>{dashboard("income")}</dt>
                  <dd><bdi>{money(12600)}</bdi><span className="sf-preview-bar" aria-hidden="true" /></dd>
                </div>
                <div>
                  <dt>{dashboard("expense")}</dt>
                  <dd><bdi>{money(8400)}</bdi><span className="sf-preview-bar sf-preview-bar--expense" aria-hidden="true" /></dd>
                </div>
              </dl>
            </figure>
          </div>
        </section>
        <section className="sf-benefits" aria-label={t("benefits")}>
          <article><h2>{t("overviewTitle")}</h2><p>{t("overviewCopy")}</p></article>
          <article><h2>{t("planningTitle")}</h2><p>{t("planningCopy")}</p></article>
          <article><h2>{t("familyTitle")}</h2><p>{t("familyCopy")}</p></article>
        </section>
      </main>
    </>
  );
}
