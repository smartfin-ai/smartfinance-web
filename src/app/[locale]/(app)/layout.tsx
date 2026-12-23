import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { Brand } from "@/components/Brand";
import { HeaderMenu } from "@/components/HeaderMenu";
import { InstallApp } from "@/components/InstallApp";
import { LocaleSwitcher } from "@/components/LocaleSwitcher";
import { PrivacyGate } from "@/components/PrivacyGate";
import { SiteFooter } from "@/components/SiteFooter";
import { SignOutButton } from "@/components/SignOutButton";
import { AppNav, WorkspaceSwitcher } from "@/components/AppNav";
import { CreateWorkspaceForm } from "@/components/CreateWorkspaceForm";
import { Link } from "@/i18n/routing";
import { listWorkspaces } from "@/lib/workspaces";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AppLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}/login`);
  if (!user.user_metadata.privacy_version) return <PrivacyGate locale={locale} />;

  const [t, workspaceText, result] = await Promise.all([
    getTranslations("nav"), getTranslations("workspace"), listWorkspaces(locale),
  ]);
  const workspaces = result.ok ? result.data : [];
  return (
    <>
      <header className="sf-shell-header">
        <div className="sf-app-header sf-container">
          <Brand />
          <HeaderMenu kind="user" label={t("account")}>
            {user.email && <bdi className="sf-account-email">{user.email}</bdi>}
            <Link className="sf-button sf-button--ghost" href="/profile">{t("profile")}</Link>
            <LocaleSwitcher persist />
            <InstallApp />
            <SignOutButton locale={locale} />
          </HeaderMenu>
          <div className="sf-workspace-toolbar">
            <WorkspaceSwitcher workspaces={workspaces} />
            <HeaderMenu kind="workspace" label={workspaceText("new")}><CreateWorkspaceForm locale={locale} /></HeaderMenu>
          </div>
        </div>
      </header>
      <div className="sf-container sf-shell">
        <AppNav workspaces={workspaces} />
        <main id="main-content" className="sf-main" tabIndex={-1}>{children}</main>
      </div>
      <SiteFooter />
    </>
  );
}
