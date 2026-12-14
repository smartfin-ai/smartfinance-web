import { getTranslations } from "next-intl/server";

import { DashboardOverview } from "@/components/DashboardOverview";
import { LoadError } from "@/components/PageState";
import { createServerApi } from "@/lib/api";
import { earliestDashboardMonth, monthParam } from "@/lib/ledger";
import { readApi } from "@/lib/read-api";
import { workspaceContext, type WorkspaceParams } from "@/lib/workspaces";

export default async function DashboardPage({ params, searchParams }: {
  params: WorkspaceParams;
  searchParams: Promise<{ month?: string | string[] }>;
}) {
  const [context, query, t] = await Promise.all([workspaceContext(params), searchParams, getTranslations("dashboard")]);
  if (!context) return <LoadError />;
  const { workspace, locale, canWrite } = context;
  const api = await createServerApi(locale);
  const requestedMonth = monthParam(query.month);
  const selectedMonth = requestedMonth && requestedMonth >= earliestDashboardMonth ? requestedMonth : undefined;
  const summaryPromise = readApi(() => api.analytics.dashboard(workspace.id, selectedMonth));
  const [summary, forecast, insights, recent, categories] = await Promise.all([
    summaryPromise,
    readApi(() => api.analytics.forecast(workspace.id, 30)),
    readApi(() => api.analytics.insights(workspace.id)),
    summaryPromise.then((result) => result.ok ? readApi(() => api.transactions.list(workspace.id, {
      from: result.data.period_start, to: result.data.period_end, limit: 5,
    })) : undefined),
    readApi(() => api.categories.list(workspace.id)),
  ]);
  if (!summary.ok) return <><h1>{t("title")}</h1><LoadError /></>;
  return <DashboardOverview summary={summary.data} name={workspace.name} locale={locale} workspaceId={workspace.id}
    forecast={forecast.ok ? forecast.data : undefined} insights={insights.ok ? insights.data.items : undefined}
    recent={recent?.ok ? recent.data.items : undefined} canWrite={canWrite}
    categories={categories.ok ? Object.fromEntries(categories.data.map(({ id, name }) => [id, name])) : undefined} />;
}
