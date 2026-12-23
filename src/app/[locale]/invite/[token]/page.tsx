import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";

import { AcceptInviteForm } from "@/components/AcceptInviteForm";
import { Brand } from "@/components/Brand";
import { LocaleSwitcher } from "@/components/LocaleSwitcher";
import { SiteFooter } from "@/components/SiteFooter";
import { Link } from "@/i18n/routing";
import { validInviteToken } from "@/lib/auth-return";
import { pageTitle } from "@/lib/page-title";
import { createClient } from "@/lib/supabase/server";

const inviteTitle = pageTitle("workspace", "inviteTitle");

export async function generateMetadata(props: { params: Promise<{ locale: string }> }) {
  return { ...await inviteTitle(props), robots: { index: false, follow: false }, referrer: "no-referrer" as const };
}

export default async function InvitePage({ params }: { params: Promise<{ locale: string; token: string }> }) {
  const { locale, token } = await params;
  if (!validInviteToken(token)) notFound();
  const [t, auth, client] = await Promise.all([getTranslations("workspace"), getTranslations("auth"), createClient()]);
  const { data: { user } } = await client.auth.getUser();
  return <>
  <header className="sf-container sf-header"><Brand /><LocaleSwitcher /></header>
  <main id="main-content" tabIndex={-1} className="sf-container sf-auth-flow">
    <section className="sf-card sf-stack">
      <h1>{t("inviteTitle")}</h1>
      {user ? <>
        <p>{t("inviteAccount", { email: user.email ?? "" })}</p>
        <AcceptInviteForm locale={locale} token={token} />
      </> : <Link className="sf-button" href={`/login?next=${encodeURIComponent(`/${locale}/invite/${token}`)}`}>{auth("signinAction")}</Link>}
    </section>
  </main><SiteFooter /></>;
}
