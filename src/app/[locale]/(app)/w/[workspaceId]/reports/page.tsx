import { getTranslations } from "next-intl/server";

import { LoadError } from "@/components/PageState";
import { ReportsForm } from "@/components/ReportsForm";
import { createServerApi } from "@/lib/api";
import { todayIn } from "@/lib/ledger";
import { pageTitle } from "@/lib/page-title";
import { readApi } from "@/lib/read-api";
import { workspaceContext, type WorkspaceParams } from "@/lib/workspaces";

export const generateMetadata = pageTitle("nav", "reports");

export default async function ReportsPage({ params }: { params: WorkspaceParams }) {
  const [context, t, nav] = await Promise.all([workspaceContext(params), getTranslations("reports"), getTranslations("nav")]);
  if (!context) return <LoadError />;
  const { workspace, locale } = context;
  const accounts = await readApi(async () => (await createServerApi(locale)).accounts.list(workspace.id));
  return <>
    <header className="sf-page-head"><h1>{nav("reports")}</h1><p className="sf-muted">{t("subtitle")}</p></header>
    {accounts.ok ? <ReportsForm key={workspace.id} workspaceId={workspace.id} locale={locale === "en" ? "en" : "he"}
      workspaceName={workspace.name} currency={workspace.base_currency} timezone={workspace.timezone}
      accounts={accounts.data} today={todayIn(workspace.timezone)} /> : <LoadError />}
  </>;
}
