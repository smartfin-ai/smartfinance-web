import { getFormatter, getTranslations } from "next-intl/server";

import { LoadError } from "@/components/PageState";
import { createServerApi } from "@/lib/api";
import { readApi } from "@/lib/read-api";
import { workspaceContext, type WorkspaceParams } from "@/lib/workspaces";

export default async function DashboardPage({ params, searchParams }: {
  params: WorkspaceParams;
  searchParams: Promise<{ month?: string | string[] }>;
}) {
  const [context, query, t, common, format] = await Promise.all([
    workspaceContext(params), searchParams, getTranslations("dashboard"), getTranslations("p1"), getFormatter(),
  ]);
  if (!context) return <LoadError />;
  const { workspace, locale } = context;
  const month = typeof query.month === "string" && /^[0-9]{4}-(0[1-9]|1[0-2])$/.test(query.month)
    && !query.month.startsWith("0000") ? query.month : undefined;
  const result = await readApi(async () => (await createServerApi(locale)).analytics.dashboard(workspace.id, month));
  if (!result.ok) return <><h1>{t("title")}</h1><LoadError /></>;
  const summary = result.data;
  const money = (value: string) =>
    format.number(Number(value), { style: "currency", currency: summary.currency });
  const date = (value: string) => format.dateTime(new Date(value), { dateStyle: "medium", timeZone: "UTC" });
  const budget = summary.budget;
  const budgetRatio = budget ? Number(budget.spent) / Number(budget.limit) : NaN;
  const metrics = [
    { key: "balance", value: summary.balance_total, symbol: "◈" },
    { key: "income", value: summary.income, symbol: "↓" },
    { key: "expense", value: summary.expense, symbol: "↑" },
    { key: "net", value: summary.net, symbol: "=" },
  ] as const;

  return (
    <>
      <header className="sf-dashboard-heading">
        <h1>{t("title")}</h1>
        <p className="sf-muted">
          {t("period", {
            workspace: workspace.name,
            start: date(summary.period_start),
            end: date(summary.period_end),
          })}
        </p>
      </header>
      <form className="sf-form sf-filter" method="get" action={`/${locale}/w/${workspace.id}/dashboard`}>
        <label htmlFor="dashboard-month">{t("month")}</label>
        <input id="dashboard-month" name="month" type="month" defaultValue={summary.period_start.slice(0, 7)} />
        <button type="submit">{common("apply")}</button>
      </form>
      <dl className="sf-grid">
        {metrics.map(({ key, value, symbol }) => (
          <div className={`sf-card sf-metric sf-metric--${key}`} key={key}>
            <dt><span className="sf-metric-icon" aria-hidden="true">{symbol}</span>{t(key)}</dt>
            <dd><bdi className="sf-amount">{money(value)}</bdi></dd>
          </div>
        ))}
      </dl>
      <div className="sf-dashboard-panels">
        <section className="sf-card sf-panel" aria-labelledby="upcoming-title">
          <h2 id="upcoming-title">{t("upcoming")}</h2>
          {summary.upcoming_commitments.length === 0 ? (
            <p className="sf-empty">{t("noUpcoming")}</p>
          ) : (
            <ul className="sf-commitments">
              {summary.upcoming_commitments.map((c) => (
                <li key={`${c.rule_id}-${c.due_date}`}>
                  <div>
                    <strong>{t(`txType.${c.type}`)}</strong>
                    <time className="sf-muted" dateTime={c.due_date}>{date(c.due_date)}</time>
                  </div>
                  <bdi className="sf-amount">{money(c.amount)}</bdi>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="sf-card sf-panel" aria-labelledby="budget-title">
          <h2 id="budget-title">{t("budgetTitle")}</h2>
          {budget ? (
            <>
              <p className={`sf-budget-status sf-budget-status--${budget.level}`}>
                {t(`budgetLevel.${budget.level}`)}
              </p>
              <p className="sf-muted" id="budget-description">
                {t("budgetAmounts", { spent: money(budget.spent), limit: money(budget.limit) })}
              </p>
              {Number(budget.limit) > 0 && Number.isFinite(budgetRatio) && (
                <meter
                  className={`sf-budget-meter sf-budget-meter--${budget.level}`}
                  value={Math.min(1, Math.max(0, budgetRatio))}
                  min={0}
                  max={1}
                  aria-labelledby="budget-title"
                  aria-describedby="budget-description"
                />
              )}
            </>
          ) : (
            <p className="sf-empty">{t("noBudget")}</p>
          )}
        </section>
      </div>
    </>
  );
}
