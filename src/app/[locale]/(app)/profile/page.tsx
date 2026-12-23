import { getTranslations } from "next-intl/server";

import { LoadError } from "@/components/PageState";
import { PrivacyControls } from "@/components/PrivacyControls";
import { ProfileForm } from "@/components/ProfileForm";
import { Link } from "@/i18n/routing";
import { createServerApi } from "@/lib/api";
import { pageTitle } from "@/lib/page-title";
import { readApi } from "@/lib/read-api";

export const generateMetadata = pageTitle("nav", "profile");

export default async function ProfilePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const [t, privacy, result] = await Promise.all([
    getTranslations("nav"), getTranslations("privacy"), readApi(async () => (await createServerApi(locale)).me.get()),
  ]);
  return <>
    <h1>{t("profile")}</h1>
    {result.ok ? <section className="sf-card sf-panel sf-editor">
      <ProfileForm key={locale} locale={locale}
        profile={{ display_name: result.data.display_name, locale: result.data.locale }} />
    </section> : <LoadError />}
    <section className="sf-card sf-panel" aria-labelledby="privacy-title">
      <h2 id="privacy-title">{privacy("profile.title")}</h2>
      <p>{privacy("profile.copy")}</p>
      <p><Link href="/privacy">{privacy("link")}</Link></p>
      {result.ok && <PrivacyControls locale={locale} accountEmail={result.data.email} />}
    </section>
  </>;
}
