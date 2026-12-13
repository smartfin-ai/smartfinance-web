import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";

import { Brand } from "@/components/Brand";
import { InstallApp } from "@/components/InstallApp";
import { LocaleSwitcher } from "@/components/LocaleSwitcher";
import { Link } from "@/i18n/routing";

const previewTrend = [[53, 35], [67, 43], [61, 46], [79, 50], [73, 49], [96, 60]];

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, dashboard, format] = await Promise.all([getTranslations("home"), getTranslations("dashboard"), getFormatter()]);
  const money = (amount: number) => format.number(amount, { style: "currency", currency: "ILS", maximumFractionDigits: 0 });

  return (
    <div className="sf-landing">
      <header className="sf-container sf-landing-header">
        <Brand />
        <div className="sf-header-actions"><LocaleSwitcher /><InstallApp /><Link className="sf-button sf-button--ghost" href="/login">{t("cta")}</Link></div>
      </header>
      <main className="sf-container">
        <section className="sf-landing-hero" aria-labelledby="home-title">
          <div className="sf-landing-copy">
            <p className="sf-landing-eyebrow"><i aria-hidden="true" />{t("audience")}</p>
            <h1 id="home-title">{t("headline")} <em>{t("headlineAccent")}</em></h1>
            <p>{t("subtitle")}</p>
            <div className="sf-actions">
              <Link href="/demo" className="sf-button sf-button--lime">{t("demo")} <span className="sf-arrow" aria-hidden="true">→</span></Link>
              <Link href="/login" className="sf-button sf-button--on-dark">{t("cta")}</Link>
            </div>
          </div>
          <figure className="sf-landing-figure">
            <figcaption><span className="sf-landing-preview-mark" aria-hidden="true">◈</span>{t("preview")}<span className="sf-landing-indicator" aria-hidden="true" /></figcaption>
            <div className="sf-landing-balance">
              <span>{dashboard("balance")}</span>
              <strong><bdi>{money(48620)}</bdi></strong>
            </div>
            <div className="sf-landing-chart" aria-hidden="true">
              {previewTrend.map(([income, expense]) => <div key={income}>
                <i style={{ height: `${income}%` }} /><i style={{ height: `${expense}%` }} />
              </div>)}
            </div>
            <dl className="sf-landing-fig-values">
              <div><dt>{dashboard("income")}</dt><dd><bdi>{money(18850)}</bdi></dd></div>
              <div><dt>{dashboard("expense")}</dt><dd><bdi>{money(12470)}</bdi></dd></div>
            </dl>
          </figure>
        </section>
        <section className="sf-landing-benefits" aria-label={t("benefits")}>
          <article><span aria-hidden="true">◫</span><div><h2>{t("overviewTitle")}</h2><p>{t("overviewCopy")}</p></div></article>
          <article><span aria-hidden="true">◎</span><div><h2>{t("planningTitle")}</h2><p>{t("planningCopy")}</p></div></article>
          <article><span aria-hidden="true">◇</span><div><h2>{t("familyTitle")}</h2><p>{t("familyCopy")}</p></div></article>
        </section>
      </main>
    </div>
  );
}
