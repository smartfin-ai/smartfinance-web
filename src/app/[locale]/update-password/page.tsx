import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";

import { Brand } from "@/components/Brand";
import { LocaleSwitcher } from "@/components/LocaleSwitcher";
import { UpdatePasswordForm } from "@/components/UpdatePasswordForm";
import { createClient } from "@/lib/supabase/server";

export default async function UpdatePasswordPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}/login?error=auth`);
  const t = await getTranslations("auth");
  return <main className="sf-container sf-auth-flow">
    <header className="sf-header"><Brand /><LocaleSwitcher /></header>
    <section className="sf-card"><h1>{t("updateTitle")}</h1><UpdatePasswordForm locale={locale} /></section>
  </main>;
}
