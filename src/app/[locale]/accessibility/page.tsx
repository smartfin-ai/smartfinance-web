import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";

import { Brand } from "@/components/Brand";
import { LocaleSwitcher } from "@/components/LocaleSwitcher";
import { SiteFooter } from "@/components/SiteFooter";
import { accessibilityContact, accessibilityReviewed } from "@/lib/accessibility";
import { pageTitle } from "@/lib/page-title";

export const generateMetadata = pageTitle("accessibility", "title");

const adjustments = ["keyboard", "structure", "forms", "charts", "contrast", "zoom", "motion", "language"] as const;
const usage = ["menu", "skip", "tab", "escape", "enlarge"] as const;

export default async function AccessibilityPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, format] = await Promise.all([getTranslations("accessibility"), getFormatter()]);
  const { name, email, phone } = accessibilityContact;

  return <>
    <header className="sf-shell-header"><div className="sf-header sf-container">
      <Brand /><div className="sf-header-actions"><LocaleSwitcher /></div>
    </div></header>
    <main id="main-content" tabIndex={-1} className="sf-container sf-statement">
      <h1>{t("title")}</h1>
      <p>{t("intro")}</p>
      <h2>{t("standardTitle")}</h2>
      <p>{t("standard")}</p>
      <h2>{t("adjustmentsTitle")}</h2>
      <ul>{adjustments.map((key) => <li key={key}>{t(`adjustments.${key}`)}</li>)}</ul>
      <h2>{t("usageTitle")}</h2>
      <ul>{usage.map((key) => <li key={key}>{t(`usage.${key}`)}</li>)}</ul>
      <h2>{t("testingTitle")}</h2>
      <p>{t("testing")}</p>
      <h2>{t("limitsTitle")}</h2>
      <p>{t("limits")}</p>
      {(email || phone) && <>
        <h2>{t("contactTitle")}</h2>
        <p>{t("contact")}</p>
        <ul>
          {name && <li>{t("contactName")} <bdi>{name}</bdi></li>}
          {email && <li>{t("contactEmail")} <a href={`mailto:${email}`}><bdi>{email}</bdi></a></li>}
          {phone && <li>{t("contactPhone")} <a href={`tel:${phone.replace(/[^+\d]/g, "")}`}><bdi dir="ltr">{phone}</bdi></a></li>}
        </ul>
      </>}
      <p className="sf-muted">{t("updated", {
        date: format.dateTime(new Date(accessibilityReviewed), { dateStyle: "long", timeZone: "UTC" }),
      })}</p>
    </main>
    <SiteFooter />
  </>;
}
