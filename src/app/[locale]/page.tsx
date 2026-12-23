import { getTranslations, setRequestLocale } from "next-intl/server";

import { LandingHero } from "@/components/LandingHero";
import { Brand } from "@/components/Brand";
import { InstallApp } from "@/components/InstallApp";
import { LocaleSwitcher } from "@/components/LocaleSwitcher";
import { SiteFooter } from "@/components/SiteFooter";
import { Link } from "@/i18n/routing";

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("home");

  return (
    <><div className="sf-landing">
      <header className="sf-container sf-landing-header">
        <Brand />
        <div className="sf-header-actions"><LocaleSwitcher /><InstallApp /><Link className="sf-button sf-button--ghost" href="/login">{t("cta")}</Link></div>
      </header>
      <main id="main-content" tabIndex={-1} className="sf-container">
        <LandingHero />
        <section className="sf-landing-benefits" aria-label={t("benefits")}>
          <article>
            <span aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M3 4v16h18M7 15l4-5 4 2 6-7m-5 0h5v5" /></svg></span>
            <div><h2>{t("overviewTitle")}</h2><p>{t("overviewCopy")}</p></div>
          </article>
          <article>
            <span aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M7 3v4m10-4v4M3 10h18m-13 5 3 3 5-5"/></svg></span>
            <div><h2>{t("planningTitle")}</h2><p>{t("planningCopy")}</p></div>
          </article>
          <article>
            <span aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2 20v-1a7 6 0 0 1 14 0v1M16 5a3.5 3.5 0 0 1 0 7m2 2q4 1 4 6"/></svg></span>
            <div><h2>{t("familyTitle")}</h2><p>{t("familyCopy")}</p></div>
          </article>
        </section>
      </main>
    </div>
    <SiteFooter /></>
  );
}
