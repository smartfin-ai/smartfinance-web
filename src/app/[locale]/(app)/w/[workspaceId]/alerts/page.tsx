import { getFormatter, getTranslations } from "next-intl/server";

import { AlertActions } from "@/components/AlertActions";
import { InsightList } from "@/components/Insights";
import { LoadError } from "@/components/PageState";
import { Link } from "@/i18n/routing";
import { createServerApi } from "@/lib/api";
import { listCategories } from "@/lib/categories";
import { pageTitle } from "@/lib/page-title";
import { readApi } from "@/lib/read-api";
import { workspaceContext, type WorkspaceParams } from "@/lib/workspaces";

export const generateMetadata = pageTitle("nav", "alerts");

export default async function AlertsPage({ params, searchParams }: {
  params: WorkspaceParams; searchParams: Promise<{ unread?: string | string[] }>;
}) {
  const [context, query, t, nav, format] = await Promise.all([
    workspaceContext(params), searchParams, getTranslations("alerts"), getTranslations("nav"), getFormatter(),
  ]);
  if (!context) return <LoadError />;
  const { workspace, locale } = context;
  const unread = query.unread === "1";
  const api = await createServerApi(locale);
  const [alerts, categories] = await Promise.all([
    readApi(() => api.alerts.list(workspace.id, { unread_only: unread || undefined })),
    readApi(() => listCategories(api, workspace.id, locale)),
  ]);
  const names = categories.ok ? Object.fromEntries(categories.data.map(({ id, name }) => [id, name])) : undefined;
  const path = `/w/${workspace.id}/alerts`;
  return <>
    <header className="sf-page-head"><h1>{nav("alerts")}</h1></header>
    <nav className="sf-actions" aria-label={nav("alerts")}>
      <Link className={`sf-button ${unread ? "sf-button--ghost" : ""}`} aria-current={unread ? undefined : "page"} href={path}>{t("all")}</Link>
      <Link className={`sf-button ${unread ? "" : "sf-button--ghost"}`} aria-current={unread ? "page" : undefined} href={`${path}?unread=1`}>{t("unread")}</Link>
    </nav>
    {!alerts.ok ? <LoadError /> : !alerts.data.items.length ? <p className="sf-empty">{t("empty")}</p> :
      <ul className="sf-records">{alerts.data.items.map((alert) => <li key={alert.id} className="sf-card sf-panel">
        <div className="sf-record-heading">
          <time dateTime={alert.created_at} className="sf-muted">{format.dateTime(new Date(alert.created_at), {
            dateStyle: "medium", timeStyle: "short", timeZone: workspace.timezone,
          })}</time>
          {!alert.read && <span className="sf-budget-status">{t("unread")}</span>}
        </div>
        <InsightList items={[{ ...alert, sources: alert.sources ?? [] }]} workspaceId={workspace.id} currency={workspace.base_currency} categories={names} />
        <AlertActions workspaceId={workspace.id} locale={locale} id={alert.id} read={alert.read} />
      </li>)}</ul>}
  </>;
}
