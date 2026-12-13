import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";

import { Brand } from "@/components/Brand";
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

  const t = await getTranslations("home");
  return (
    <>
      <header className="sf-header sf-container">
        <Brand />
        <LocaleSwitcher />
      </header>
      <main className="sf-container sf-login">
        <div className="sf-login-intro">
          <p className="sf-eyebrow">{t("audience")}</p>
          <p className="sf-login-headline">{t("title")}</p>
          <p>{t("subtitle")}</p>
        </div>
        <section className="sf-card sf-login-card" aria-labelledby="login-title">
          <LoginForm locale={locale} />
        </section>
      </main>
    </>
  );
}
