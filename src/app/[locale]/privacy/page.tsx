import type { Metadata } from "next";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";

import { Brand } from "@/components/Brand";
import { LocaleSwitcher } from "@/components/LocaleSwitcher";
import { SiteFooter } from "@/components/SiteFooter";
import { Link } from "@/i18n/routing";
import { privacyAuthorityUrl, privacyVersion } from "@/lib/privacy";

type Section = { id: string; title: string; body: string[]; items: string[] };

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const [t, app] = await Promise.all([
    getTranslations({ locale, namespace: "privacy" }), getTranslations({ locale, namespace: "app" }),
  ]);
  return { title: `${t("title")} | ${app("name")}` };
}

export default async function PrivacyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, format] = await Promise.all([getTranslations("privacy"), getFormatter()]);
  const sections = t.raw("sections") as Section[];
  const email = t("controller.email");

  return <>
    <header className="sf-header sf-container">
      <Brand />
      <div className="sf-header-actions"><LocaleSwitcher /><Link href="/">{t("back")}</Link></div>
    </header>
    <main className="sf-container sf-legal">
      <h1>{t("title")}</h1>
      <p className="sf-muted">{t("updated", {
        date: format.dateTime(new Date(privacyVersion), { dateStyle: "long", timeZone: "UTC" }),
      })}</p>
      <p>{t("intro")}</p>
      <section aria-labelledby="controller">
        <h2 id="controller">{t("controller.title")}</h2>
        <dl>
          <div><dt>{t("controller.nameLabel")}</dt><dd>{t("controller.name")}</dd></div>
          <div><dt>{t("controller.emailLabel")}</dt>
            <dd>{email.includes("@") ? <a href={`mailto:${email}`}><bdi>{email}</bdi></a> : email}</dd></div>
        </dl>
      </section>
      {sections.map((section) => <section key={section.id} aria-labelledby={section.id}>
        <h2 id={section.id}>{section.title}</h2>
        {section.body.map((text) => <p key={text}>{text}</p>)}
        {section.items.length > 0 && <ul>{section.items.map((text) => <li key={text}>{text}</li>)}</ul>}
        {section.id === "complaint" && <p><a href={privacyAuthorityUrl}>{t("authorityLink")}</a></p>}
      </section>)}
    </main>
    <SiteFooter />
  </>;
}
