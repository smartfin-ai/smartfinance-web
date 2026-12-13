import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";

import { LoadError } from "@/components/PageState";
import { WorkspaceSettings } from "@/components/WorkspaceSettings";
import { workspaceContext, type WorkspaceParams } from "@/lib/workspaces";

export default async function SettingsPage({ params }: { params: WorkspaceParams }) {
  const context = await workspaceContext(params);
  if (!context) return <LoadError />;
  const { workspace, locale } = context;
  if (workspace.role !== "owner") notFound();
  const t = await getTranslations("nav");
  return <><h1>{t("workspaceSettings")}</h1><WorkspaceSettings key={workspace.id} locale={locale} workspace={workspace} /></>;
}
