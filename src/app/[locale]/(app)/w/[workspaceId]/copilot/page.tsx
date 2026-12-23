import { getFormatter, getTranslations } from "next-intl/server";

import { CopilotChat } from "@/components/CopilotChat";
import { InsightList } from "@/components/Insights";
import { LoadError } from "@/components/PageState";
import { createServerApi } from "@/lib/api";
import { listCategories } from "@/lib/categories";
import { pageTitle } from "@/lib/page-title";
import { readApi } from "@/lib/read-api";
import { workspaceContext, type WorkspaceParams } from "@/lib/workspaces";

export const generateMetadata = pageTitle("nav", "copilot");

export default async function CopilotPage({ params }: { params: WorkspaceParams }) {
  const [context, t, nav, dashboard, format] = await Promise.all([
    workspaceContext(params), getTranslations("copilot"), getTranslations("nav"), getTranslations("dashboard"), getFormatter(),
  ]);
  if (!context) return <LoadError />;
  const { workspace, locale } = context;
  const api = await createServerApi(locale);
  const [forecast, insights, categories] = await Promise.all([
    readApi(() => api.analytics.forecast(workspace.id, 30)),
    readApi(() => api.analytics.insights(workspace.id)),
    readApi(() => listCategories(api, workspace.id, locale)),
  ]);
  const money = (value: string) => format.number(Number(value), { style: "currency", currency: workspace.base_currency });
  const date = (value: string) => format.dateTime(new Date(value), { dateStyle: "medium", timeZone: "UTC" });
  return <>
    <header className="sf-page-head"><h1>{nav("copilot")}</h1><p className="sf-muted">{t("subtitle")}</p></header>
    <div className="sf-feature-grid">
      <section className="sf-card sf-panel"><h2>{t("conversation")}</h2>
        <CopilotChat key={workspace.id} workspaceId={workspace.id} locale={locale === "en" ? "en" : "he"} />
      </section>
      <section className="sf-card sf-panel" id="cashflow">
        <h2>{dashboard("forecastTitle")}</h2>
        {!forecast.ok ? <p className="sf-empty">{dashboard("dataUnavailable")}</p> : <>
          <p className="sf-muted">{dashboard("asOf", { date: date(forecast.data.as_of) })} · {dashboard("forecastSubtitle")}</p>
          <dl className="sf-forecast-totals">
            <div><dt>{t("opening")}</dt><dd><bdi>{money(forecast.data.opening_balance)}</bdi></dd></div>
            <div><dt>{dashboard("knownBalance")}</dt><dd><bdi>{money(forecast.data.ending_balance_known)}</bdi></dd></div>
            {forecast.data.assumptions.has_sufficient_history && <div><dt>{dashboard("estimatedBalance")}</dt><dd><bdi>{money(forecast.data.ending_balance_total)}</bdi></dd></div>}
          </dl>
          <p>{t("minimum", { amount: money(forecast.data.min_balance_total), date: date(forecast.data.min_balance_date) })}</p>
          <p className="sf-muted">{forecast.data.assumptions.has_sufficient_history
            ? dashboard("forecastHistory", { start: date(forecast.data.assumptions.history_start), end: date(forecast.data.assumptions.history_end) })
            : dashboard("forecastLimited")}</p>
          {forecast.data.commitments.length > 0 && <details className="sf-editor">
            <summary>{dashboard("upcoming")}</summary>
            <ul className="sf-commitments">{forecast.data.commitments.map((item) => <li key={`${item.rule_id}-${item.due_date}`}>
              <span>{item.description || dashboard(`txType.${item.type}`)} · {date(item.due_date)}</span><bdi>{money(item.amount)}</bdi>
            </li>)}</ul>
          </details>}
        </>}
      </section>
      <section className="sf-card sf-panel" id="insights">
        <h2>{dashboard("insightsTitle")}</h2>
        <InsightList items={insights.ok ? insights.data.items : undefined} workspaceId={workspace.id} currency={workspace.base_currency}
          categories={categories.ok ? Object.fromEntries(categories.data.map(({ id, name }) => [id, name])) : undefined} />
      </section>
    </div>
  </>;
}
