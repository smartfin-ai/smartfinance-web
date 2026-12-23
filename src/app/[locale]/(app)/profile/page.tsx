import { getTranslations } from "next-intl/server";

import { LoadError } from "@/components/PageState";
import { ProfileForm } from "@/components/ProfileForm";
import { createServerApi } from "@/lib/api";
import { pageTitle } from "@/lib/page-title";
import { readApi } from "@/lib/read-api";

export const generateMetadata = pageTitle("nav", "profile");

export default async function ProfilePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const [t, result] = await Promise.all([
    getTranslations("nav"), readApi(async () => (await createServerApi(locale)).me.get()),
  ]);
  return <>
    <h1>{t("profile")}</h1>
    {result.ok ? <section className="sf-card sf-panel sf-editor">
      <ProfileForm key={locale} locale={locale}
        profile={{ display_name: result.data.display_name, locale: result.data.locale }} />
    </section> : <LoadError />}
  </>;
}
