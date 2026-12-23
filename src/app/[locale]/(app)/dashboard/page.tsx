import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";

import { CreateWorkspaceForm } from "@/components/CreateWorkspaceForm";
import { LoadError } from "@/components/PageState";
import { pageTitle } from "@/lib/page-title";
import { listWorkspaces } from "@/lib/workspaces";

export const generateMetadata = pageTitle("nav", "dashboard");

export default async function DashboardEntry({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const result = await listWorkspaces(locale);
  if (!result.ok) return <LoadError />;
  const workspace = result.data[0];
  if (workspace) redirect(`/${locale}/w/${workspace.id}/dashboard`);

  const t = await getTranslations("dashboard");
  return <>
    <h1>{t("title")}</h1>
    <section className="sf-card sf-state">
      <h2>{t("workspaceTitle")}</h2>
      <p className="sf-muted">{t("noWorkspace")}</p>
      <CreateWorkspaceForm locale={locale} />
    </section>
  </>;
}
