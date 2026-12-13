import type { CashflowForecast, DashboardSummary, Insight, Transaction } from "@smartfin-ai/sdk";
import { getFormatter, getTranslations } from "next-intl/server";

import { Link } from "@/i18n/routing";
import { ledgerHref, monthRange } from "@/lib/ledger";
import { InsightList } from "@/components/Insights";

export async function DashboardOverview({ summary, name, locale, workspaceId, forecast, insights, recent, canWrite, categories }: {
  summary: DashboardSummary;
  name: string;
  locale: string;
  workspaceId?: string;
  forecast?: CashflowForecast;
  insights?: Insight[];
  recent?: Transaction[];
  canWrite?: boolean;
  categories?: Record<string, string>;
}) {
  const [t, nav, form, format] = await Promise.all([
    getTranslations("dashboard"), getTranslations("nav"), getTranslations("p1"), getFormatter(),
  ]);
  const money = (value: string, signDisplay?: "auto" | "always") =>
    format.number(Number(value), { style: "currency", currency: summary.currency, signDisplay });
  const date = (value: string, options: { dateStyle: "medium" } | { month: "short" | "long"; year?: "numeric" } = { dateStyle: "medium" }) =>
    format.dateTime(new Date(value), { ...options, timeZone: "UTC" });
  const month = summary.period_start.slice(0, 7);
  const root = workspaceId ? `/w/${workspaceId}` : "/demo";
  const range = { from: summary.period_start, to: summary.period_end };
  const ledger = (filters: Parameters<typeof ledgerHref>[1]) => workspaceId
    ? ledgerHref(`${root}/transactions`, filters)
    : undefined;
  const metrics = [
    { key: "income", value: summary.income, mark: "↙", href: ledger({ ...range, type: "income" }) },
    { key: "expense", value: summary.expense, mark: "↗", href: ledger({ ...range, type: "expense" }) },
    { key: "net", value: summary.net, mark: "≋", href: ledger(range) },
  ] as const;
  const budget = summary.budget;
  const scale = Math.max(1, ...summary.trends.flatMap((item) => [Number(item.income), Number(item.expense)]));
  const accounts = new Map(summary.accounts.map((account) => [account.account_id, account.name]));

  return (
    <div className="sf-overview">
      <header className="sf-overview-header">
        <div>
          <p className="sf-overview-workspace"><i aria-hidden="true" /><bdi>{name}</bdi></p>
          <h1>{t("title")}</h1>
          <p className="sf-muted">{t("dateRange", { start: date(summary.period_start), end: date(summary.period_end) })}</p>
        </div>
        <div className="sf-overview-actions">
          <form className="sf-overview-date" method="get" action={`/${locale}${root}${workspaceId ? "/dashboard" : ""}`}>
            <label className="sf-sr-only" htmlFor="dashboard-month">{t("month")}</label>
            <input id="dashboard-month" name="month" type="month" min={workspaceId ? "0001-01" : "2026-07"}
              max={workspaceId ? "9999-12" : "2026-12"} defaultValue={month} key={month} />
            <button type="submit" className="sf-button sf-button--ghost">{form("apply")}</button>
          </form>
          {canWrite && <Link className="sf-button" href={`${root}/transactions?new=1#new-transaction`}>
            <span aria-hidden="true">＋</span>{form("createTransaction")}
          </Link>}
        </div>
      </header>

      <section className="sf-overview-primary" aria-label={t("overview")}>
        <div className="sf-balance-hero">
          <div className="sf-balance-sweep" aria-hidden="true" />
          <div className="sf-balance-label"><span className="sf-overview-icon" aria-hidden="true">◈</span>{t("balance")}</div>
          <strong className="sf-balance-number"><bdi>{money(summary.balance_total)}</bdi></strong>
          <div className="sf-balance-footer">
            <span>{t("asOf", { date: date(summary.as_of) })}</span>
            {workspaceId && <Link href={`${root}/accounts`}>{nav("accounts")} <span className="sf-arrow" aria-hidden="true">↗</span></Link>}
          </div>
        </div>
        <dl className="sf-overview-metrics">
          {metrics.map(({ key, value, mark, href }) => (
            <div className={`sf-card sf-overview-metric sf-overview-metric--${key}`} key={key}>
              <dt><span className="sf-overview-icon" aria-hidden="true">{mark}</span>{t(key)}</dt>
              <dd><bdi>{money(value)}</bdi></dd>
              {href && <Link href={href} className="sf-metric-source" aria-label={t("metricSource", { metric: t(key) })}>
                <span className="sf-arrow" aria-hidden="true">↗</span>
              </Link>}
            </div>
          ))}
        </dl>
      </section>

      <div className="sf-overview-grid">
        <section className="sf-card sf-overview-panel" aria-labelledby="trend-title">
          <div className="sf-overview-panel-heading">
            <div><h2 id="trend-title">{t("trendTitle")}</h2><p>{t("trendSubtitle")}</p></div>
            <div className="sf-chart-legend"><span>{form("income")}</span><span>{form("expense")}</span></div>
          </div>
          {summary.trends.length ? <ul className="sf-month-chart">
            {summary.trends.map((point) => {
              const period = point.month.slice(0, 7);
              const href = ledger(monthRange(period));
              const label = t("pointLabel", { month: date(point.month, { month: "long", year: "numeric" }),
                income: money(point.income), expense: money(point.expense) });
              const bars = <>
                <span className="sf-chart-bars" aria-hidden="true">
                  <i style={{ height: `${Math.max(0, Number(point.income)) / scale * 100}%` }} />
                  <i style={{ height: `${Math.max(0, Number(point.expense)) / scale * 100}%` }} />
                </span>
                <span className="sf-chart-month" aria-hidden="true">{date(point.month, { month: "short" })}</span>
              </>;
              return <li key={point.month} className={period === month ? "sf-chart-current" : undefined}>
                {href ? <Link href={href} aria-label={label} title={label}>{bars}</Link>
                  : <div className="sf-chart-point" title={label}><span className="sf-sr-only">{label}</span>{bars}</div>}
              </li>;
            })}
          </ul> : <p className="sf-empty">{t("noTrend")}</p>}
        </section>
        <section className="sf-card sf-overview-panel sf-overview-budget" aria-labelledby="budget-title">
          <div className="sf-overview-panel-heading">
            <div><h2 id="budget-title">{t("budgetTitle")}</h2><p>{t("monthlyBudget")}</p></div>
            <span className="sf-overview-icon" aria-hidden="true">◎</span>
          </div>
          {budget ? <>
            <strong className="sf-budget-percent"><bdi>{format.number(Number(budget.utilization), { style: "percent", maximumFractionDigits: 1 })}</bdi></strong>
            <p id="overview-budget-amounts" className="sf-muted">{t("budgetAmounts", { spent: money(budget.spent), limit: money(budget.limit) })}</p>
            <meter className={`sf-budget-meter sf-budget-meter--${budget.level}`} min={0} max={1}
              aria-labelledby="budget-title" aria-describedby="overview-budget-amounts"
              value={Math.min(1, Math.max(0, Number(budget.utilization)))} />
            <span className={`sf-budget-status sf-budget-status--${budget.level}`}>{t(`budgetLevel.${budget.level}`)}</span>
          </> : <p className="sf-empty">{t("noBudget")}</p>}
          {workspaceId && <Link className="sf-overview-link" href={`${root}/planning?month=${month}`}>{t("budgetDetails")} <span className="sf-arrow" aria-hidden="true">→</span></Link>}
        </section>
        <section className="sf-card sf-overview-panel" aria-labelledby="recent-title">
          <div className="sf-overview-panel-heading">
            <div><h2 id="recent-title">{t("recent")}</h2><p>{t("recentPeriod")}</p></div>
            {workspaceId && <Link className="sf-overview-link" href={ledger(range)!}>{t("allTransactions")} <span className="sf-arrow" aria-hidden="true">→</span></Link>}
          </div>
          {!recent ? <p className="sf-empty">{t("dataUnavailable")}</p> : recent.length === 0 ? <p className="sf-empty">{form("noTransactions")}</p> :
            <ul className="sf-overview-list">
              {recent.map((transaction) => <li key={transaction.id}>
                <span className={`sf-overview-icon sf-overview-icon--${transaction.type}`} aria-hidden="true">{transaction.type === "income" ? "↙" : transaction.type === "expense" ? "↗" : "⇄"}</span>
                <div>
                  {workspaceId ? <Link href={`${root}/transactions/${transaction.id}`}><bdi>{transaction.description || t(`txType.${transaction.type}`)}</bdi></Link>
                    : <strong><bdi>{transaction.description || t(`txType.${transaction.type}`)}</bdi></strong>}
                  <small><bdi>{accounts.get(transaction.account_id)}</bdi>{accounts.has(transaction.account_id) && " · "}{date(transaction.value_date)}</small>
                </div>
                <bdi>{transaction.type === "expense" ? money(`-${transaction.amount}`)
                  : money(transaction.amount, transaction.type === "income" ? "always" : "auto")}</bdi>
              </li>)}
            </ul>}
        </section>
        <section className="sf-card sf-overview-panel" aria-labelledby="forecast-title">
          <div className="sf-overview-panel-heading">
            <div><h2 id="forecast-title">{t("forecastTitle")}</h2><p>{t("forecastSubtitle")}</p></div>
            <span className="sf-overview-icon" aria-hidden="true">✦</span>
          </div>
          {forecast ? <>
            <div className="sf-forecast-totals">
              <div><small>{t("knownBalance")}</small><strong><bdi>{money(forecast.ending_balance_known)}</bdi></strong></div>
              {forecast.assumptions.has_sufficient_history && <div><small>{t("estimatedBalance")}</small><strong><bdi>{money(forecast.ending_balance_total)}</bdi></strong></div>}
            </div>
            <p className="sf-muted">{forecast.assumptions.has_sufficient_history
              ? t("forecastHistory", { start: date(forecast.assumptions.history_start), end: date(forecast.assumptions.history_end) })
              : t("forecastLimited")}</p>
          </> : <p className="sf-empty">{t("dataUnavailable")}</p>}
          {workspaceId && <Link className="sf-overview-link" href={`${root}/copilot#cashflow`}>{t("forecastDetails")} <span className="sf-arrow" aria-hidden="true">→</span></Link>}
        </section>
        <section className="sf-card sf-overview-panel" aria-labelledby="upcoming-title">
          <div className="sf-overview-panel-heading">
            <div><h2 id="upcoming-title">{t("upcoming")}</h2><p>{t("forecastSubtitle")}</p></div>
            {workspaceId && <Link className="sf-overview-link" href={`${root}/recurring`}>{nav("recurring")}</Link>}
          </div>
          {summary.upcoming_commitments.length === 0 ? <p className="sf-empty">{t("noUpcoming")}</p> : <ul className="sf-commitments">
            {summary.upcoming_commitments.slice(0, 5).map((commitment) => <li key={`${commitment.rule_id}-${commitment.due_date}`}>
              <div>
                <strong>{commitment.description || t(`txType.${commitment.type}`)}</strong>
                <time className="sf-muted" dateTime={commitment.due_date}>{date(commitment.due_date)}</time>
              </div>
              <bdi className="sf-amount">{money(commitment.amount)}</bdi>
            </li>)}
          </ul>}
        </section>
        <section className="sf-card sf-overview-panel" aria-labelledby="insights-title">
          <div className="sf-overview-panel-heading">
            <h2 id="insights-title">{t("insightsTitle")}</h2>
            {workspaceId && <Link className="sf-overview-link" href={`${root}/copilot#insights`}>{nav("copilot")}</Link>}
          </div>
          <InsightList items={insights?.slice(0, 3)} workspaceId={workspaceId} currency={summary.currency} categories={categories} />
        </section>
      </div>
    </div>
  );
}
