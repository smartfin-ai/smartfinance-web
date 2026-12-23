import { getTranslations } from "next-intl/server";

import { DashboardOverview } from "@/components/DashboardOverview";
import { LoadError } from "@/components/PageState";
import { createServerApi } from "@/lib/api";
import { listCategories } from "@/lib/categories";
import { earliestDashboardMonth, monthParam } from "@/lib/ledger";
import { pageTitle } from "@/lib/page-title";
import { readApi } from "@/lib/read-api";
import { workspaceContext, type WorkspaceParams } from "@/lib/workspaces";

export const generateMetadata = pageTitle("nav", "dashboard");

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
  const summaryRequest = readApi(() => api.analytics.dashboard(workspace.id, selectedMonth));
  const forecast = readApi(() => api.analytics.forecast(workspace.id, 30))
    .then((result) => result.ok ? result.data : undefined);
  const insights = readApi(() => api.analytics.insights(workspace.id)).then(async (result) => {
    if (!result.ok) return undefined;
    const items = result.data.items.slice(0, 3);
    if (!items.some((item) => item.params.category_id)) return { items };
    const categories = await readApi(() => listCategories(api, workspace.id, locale));
    return {
      items,
      categories: categories.ok ? Object.fromEntries(categories.data.map(({ id, name }) => [id, name])) : undefined,
    };
  });

  const summary = await summaryRequest;
  if (!summary.ok) return <><h1>{t("title")}</h1><LoadError /></>;
  const recent = readApi(() => api.transactions.list(workspace.id, {
    from: summary.data.period_start, to: summary.data.period_end, limit: 5,
  })).then((result) => result.ok ? result.data.items : undefined);
  return <DashboardOverview summary={summary.data} name={workspace.name} locale={locale} workspaceId={workspace.id}
    forecast={forecast} insights={insights} recent={recent} canWrite={canWrite} />;
}
