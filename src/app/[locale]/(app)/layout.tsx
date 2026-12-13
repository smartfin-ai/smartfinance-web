import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { Brand } from "@/components/Brand";
import { InstallApp } from "@/components/InstallApp";
import { LocaleSwitcher } from "@/components/LocaleSwitcher";
import { SignOutButton } from "@/components/SignOutButton";
import { AppNav, WorkspaceSwitcher } from "@/components/AppNav";
import { CreateWorkspaceForm } from "@/components/CreateWorkspaceForm";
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

  const [t, workspaceText, result] = await Promise.all([
    getTranslations("nav"), getTranslations("workspace"), listWorkspaces(locale),
  ]);
  const workspaces = result.ok ? result.data : [];
  return (
    <>
      <a className="sf-skip" href="#main-content">{t("skip")}</a>
      <header className="sf-shell-header">
        <div className="sf-header sf-container">
          <Brand />
          <div className="sf-header-actions">
            <WorkspaceSwitcher workspaces={workspaces} />
            <details className="sf-account">
              <summary>{workspaceText("new")}</summary>
              <div className="sf-card sf-account-panel"><CreateWorkspaceForm locale={locale} /></div>
            </details>
            <LocaleSwitcher persist />
            <InstallApp />
            <details className="sf-account">
              <summary><span className="sf-avatar" aria-hidden="true" />{t("account")}</summary>
              <div className="sf-card sf-account-panel">
                {user.email && <bdi className="sf-muted">{user.email}</bdi>}
                <SignOutButton locale={locale} />
              </div>
            </details>
          </div>
        </div>
      </header>
      <div className="sf-container sf-shell">
        <AppNav workspaces={workspaces} />
        <main id="main-content" className="sf-main" tabIndex={-1}>{children}</main>
      </div>
    </>
  );
}
