import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";

import { LoadError } from "@/components/PageState";
import { WorkspaceSettings } from "@/components/WorkspaceSettings";
import { MembersSettings } from "@/components/MembersSettings";
import { createServerApi } from "@/lib/api";
import { pageTitle } from "@/lib/page-title";
import { readApi } from "@/lib/read-api";
import { createClient } from "@/lib/supabase/server";
import { workspaceContext, type WorkspaceParams } from "@/lib/workspaces";

export const generateMetadata = pageTitle("nav", "workspaceSettings");

export default async function SettingsPage({ params }: { params: WorkspaceParams }) {
  const context = await workspaceContext(params);
  if (!context) return <LoadError />;
  const { workspace, locale } = context;
  if (workspace.role !== "owner") notFound();
  const api = await createServerApi(locale);
  const [t, members, invites, auth] = await Promise.all([
    getTranslations("nav"),
    readApi(() => api.members.list(workspace.id)),
    readApi(() => api.invites.list(workspace.id)),
    createClient().then((client) => client.auth.getUser()),
  ]);
  return <>
    <header className="sf-page-head"><h1>{t("workspaceSettings")}</h1><p><bdi>{workspace.name}</bdi></p></header>
    <div className="sf-feature-grid">
      <WorkspaceSettings key={workspace.id} locale={locale} workspace={workspace} />
      {members.ok && auth.data.user ? <MembersSettings key={`${workspace.id}-members`} workspaceId={workspace.id}
        userId={auth.data.user.id} locale={locale} members={members.data} invites={invites.ok ? invites.data : undefined}
        timezone={workspace.timezone} /> : <LoadError />}
    </div>
  </>;
}
