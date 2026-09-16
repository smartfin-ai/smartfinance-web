import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { LocaleSwitcher } from "@/components/LocaleSwitcher";
import { SignOutButton } from "@/components/SignOutButton";
import { Link } from "@/i18n/routing";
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

  const t = await getTranslations("nav");
  return (
    <div className="sf-container">
      <header className="sf-header">
        <nav aria-label={t("main")} style={{ display: "flex", gap: 12 }}>
          <Link href="/dashboard">{t("dashboard")}</Link>
        </nav>
        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <span className="sf-muted">{user.email}</span>
          <LocaleSwitcher />
          <SignOutButton locale={locale} />
        </div>
      </header>
      <main style={{ marginBlockStart: 24 }}>{children}</main>
    </div>
  );
}
