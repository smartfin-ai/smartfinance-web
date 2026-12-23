import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";

import { Brand } from "@/components/Brand";
import { LocaleSwitcher } from "@/components/LocaleSwitcher";
import { SiteFooter } from "@/components/SiteFooter";
import { UpdatePasswordForm } from "@/components/UpdatePasswordForm";
import { pageTitle } from "@/lib/page-title";
import { createClient } from "@/lib/supabase/server";

export const generateMetadata = pageTitle("auth", "updateTitle");

export default async function UpdatePasswordPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}/login?error=auth`);
  const t = await getTranslations("auth");
  return <>
  <header className="sf-container sf-header"><Brand /><LocaleSwitcher /></header>
  <main id="main-content" tabIndex={-1} className="sf-container sf-auth-flow">
    <section className="sf-card"><h1>{t("updateTitle")}</h1><UpdatePasswordForm locale={locale} /></section>
  </main><SiteFooter /></>;
}
