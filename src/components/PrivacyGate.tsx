import { getTranslations } from "next-intl/server";

import { Brand } from "@/components/Brand";
import { LocaleSwitcher } from "@/components/LocaleSwitcher";
import { PrivacyConsentForm } from "@/components/PrivacyConsentForm";
import { SignOutButton } from "@/components/SignOutButton";
import { SiteFooter } from "@/components/SiteFooter";

/** Shown once instead of the app to accounts with no recorded consent, such as a first Google sign-in. */
export async function PrivacyGate({ locale }: { locale: string }) {
  const t = await getTranslations("privacy");
  const email = t("controller.email");
  return <>
    <header className="sf-container sf-header">
      <Brand />
      <div className="sf-header-actions"><LocaleSwitcher /><SignOutButton locale={locale} /></div>
    </header>
    <main id="main-content" tabIndex={-1} className="sf-container sf-auth-flow">
      <section className="sf-card sf-privacy-gate">
        <h1>{t("gate.title")}</h1>
        <p>{t("gate.copy")}</p>
        <p>{t("notice.summary")}</p>
        <p>{t("notice.controller", { name: t("controller.name"), email })}</p>
        <PrivacyConsentForm />
        <p className="sf-muted">{t("gate.decline")} <a href={`mailto:${email}`}><bdi>{email}</bdi></a></p>
      </section>
    </main>
    <SiteFooter />
  </>;
}
