import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";

import { LocaleSwitcher } from "@/components/LocaleSwitcher";
import { LoginForm } from "@/components/LoginForm";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function LoginPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) redirect(`/${locale}/dashboard`);

  const t = await getTranslations("auth");
  return (
    <main className="sf-container">
      <header className="sf-header">
        <strong>{t("title")}</strong>
        <LocaleSwitcher />
      </header>
      <section className="sf-card" style={{ marginBlockStart: 24 }}>
        <LoginForm locale={locale} />
      </section>
    </main>
  );
}
