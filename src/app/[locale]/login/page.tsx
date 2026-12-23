import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";

import { Brand } from "@/components/Brand";
import { InstallApp } from "@/components/InstallApp";
import { LocaleSwitcher } from "@/components/LocaleSwitcher";
import { LoginForm } from "@/components/LoginForm";
import { SiteFooter } from "@/components/SiteFooter";
import { authReturn } from "@/lib/auth-return";
import { pageTitle } from "@/lib/page-title";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export const generateMetadata = pageTitle("auth", "signinTitle");

export default async function LoginPage({ params, searchParams }: {
  params: Promise<{ locale: string }>; searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const [{ locale }, query] = await Promise.all([params, searchParams]);
  const next = authReturn(locale, query.next);
  setRequestLocale(locale);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) redirect(next);

  const t = await getTranslations("home");
  return (
    <>
      <header className="sf-header sf-container">
        <Brand />
        <div className="sf-header-actions"><LocaleSwitcher /><InstallApp /></div>
      </header>
      <main id="main-content" tabIndex={-1} className="sf-container sf-login">
        <div className="sf-login-intro">
          <p className="sf-eyebrow">{t("audience")}</p>
          <p className="sf-login-headline">{t("title")}</p>
          <p>{t("subtitle")}</p>
        </div>
        <section className="sf-card sf-login-card" aria-labelledby="login-title">
          <LoginForm locale={locale} next={next} callbackFailed={query.error === "auth"} />
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
