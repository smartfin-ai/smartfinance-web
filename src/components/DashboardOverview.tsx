import type { CashflowForecast, DashboardSummary, Insight, Transaction } from "@smartfin-ai/sdk";
import { getFormatter, getTranslations } from "next-intl/server";

import { Suspense, type ReactNode } from "react";

import { Link } from "@/i18n/routing";
import { adjacentMonth, earliestDashboardMonth, ledgerHref, monthRange } from "@/lib/ledger";
import { MonthComparison } from "@/components/MonthComparison";
import { InsightList } from "@/components/Insights";

type PanelData<T> = T | Promise<T | undefined>;

async function PanelContent<T>({ data, children }: {
  data: PanelData<T>; children: (value: T | undefined) => ReactNode;
}) {
  return children(await data);
}

export async function DashboardOverview({ summary, name, locale, workspaceId, forecast, insights, recent, canWrite, monthBounds }: {
  summary: DashboardSummary;
  name: string;
  locale: string;
  workspaceId?: string;
  forecast: PanelData<CashflowForecast>;
  insights: PanelData<{ items: Insight[]; categories?: Record<string, string> }>;
  recent: PanelData<Transaction[]>;
  canWrite?: boolean;
  monthBounds?: { first: string; last: string };
}) {
  const [t, nav, form, csv, format] = await Promise.all([
    getTranslations("dashboard"), getTranslations("nav"), getTranslations("p1"), getTranslations("csvImport"), getFormatter(),
  ]);
  const money = (value: string, signDisplay?: "auto" | "always") =>
    format.number(Number(value), { style: "currency", currency: summary.currency, signDisplay });
  const date = (value: string, options: { dateStyle: "medium" } | { month: "short" | "long"; year?: "numeric" } = { dateStyle: "medium" }) =>
    format.dateTime(new Date(value), { ...options, timeZone: "UTC" });
  const month = summary.period_start.slice(0, 7);
  const root = workspaceId ? `/w/${workspaceId}` : "/demo";
  const dashboardPath = workspaceId ? `${root}/dashboard` : root;
  const monthHref = (period: string) => `${dashboardPath}?month=${period}`;
  const previousMonth = adjacentMonth(month, -1);
  const nextMonth = adjacentMonth(month, 1);
  const firstMonth = monthBounds?.first ?? earliestDashboardMonth;
  const lastMonth = monthBounds?.last ?? "9999-12";
  const hasAccount = summary.accounts.length > 0;
  const createAccount = `${root}/accounts?new=1#new-account`;
  const range = { from: summary.period_start, to: summary.period_end };
  const ledger = (filters: Parameters<typeof ledgerHref>[1]) => workspaceId
    ? ledgerHref(`${root}/transactions`, filters)
    : undefined;
  const metrics = [
    { key: "income", value: summary.income, mark: "↙", href: ledger({ ...range, type: "income" }) },
    { key: "expense", value: summary.expense, mark: "↗", href: ledger({ ...range, type: "expense" }) },
    { key: "net", value: summary.net, mark: "≋", href: ledger(range) },
  ] as const;
  const loading = <div className="sf-skeleton" role="status">{form("loading")}<span aria-hidden="true" /></div>;
  const budget = summary.budget;
  const scale = Math.max(1, ...summary.trends.flatMap((item) => [Number(item.income), Number(item.expense)]));
  function comparisonPeriod(period: string, amounts: Pick<DashboardSummary, "income" | "expense" | "net">) {
    return {
      month: period, label: date(period, { month: "short", year: "numeric" }),
      income: money(amounts.income), expense: money(amounts.expense), net: money(amounts.net),
    };
  }
  const earlier = summary.trends.filter((point) => point.month < summary.period_start)
    .map((point) => comparisonPeriod(point.month, point)).reverse();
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
          <div className="sf-dashboard-period">
            {previousMonth && previousMonth >= firstMonth
              ? <Link className="sf-button sf-button--ghost sf-month-arrow" href={monthHref(previousMonth)} aria-label={t("previousMonth")}>
                <span className="sf-arrow" dir="ltr" aria-hidden="true">‹</span>
              </Link> : <button type="button" className="sf-button sf-button--ghost sf-month-arrow" disabled aria-label={t("previousMonth")}>
                <span className="sf-arrow" dir="ltr" aria-hidden="true">‹</span>
              </button>}
            <form className="sf-overview-date" method="get" action={`/${locale}${dashboardPath}`}>
              <label className="sf-sr-only" htmlFor="dashboard-month">{t("month")}</label>
              <input id="dashboard-month" name="month" type="month" min={firstMonth}
                max={lastMonth} defaultValue={month} key={month} />
              <button type="submit" className="sf-button sf-button--ghost">{form("apply")}</button>
            </form>
            {nextMonth && nextMonth <= lastMonth
              ? <Link className="sf-button sf-button--ghost sf-month-arrow" href={monthHref(nextMonth)} aria-label={t("nextMonth")}>
                <span className="sf-arrow" dir="ltr" aria-hidden="true">›</span>
              </Link> : <button type="button" className="sf-button sf-button--ghost sf-month-arrow" disabled aria-label={t("nextMonth")}>
                <span className="sf-arrow" dir="ltr" aria-hidden="true">›</span>
              </button>}
          </div>
          {monthBounds && month < lastMonth &&
            <Link className="sf-overview-link" href={dashboardPath}>{t("backToLatest")}</Link>}
          {canWrite && <Link className="sf-button sf-dashboard-create" href={hasAccount ? `${root}/transactions?new=1#new-transaction` : createAccount}>
            <span aria-hidden="true">＋</span>{form(hasAccount ? "createTransaction" : "createAccount")}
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
              {key === "net" && summary.savings_rate !== null && <dd className="sf-savings-rate">
                {t("savingsRate", { rate: format.number(Number(summary.savings_rate), { style: "percent", maximumFractionDigits: 1 }) })}
              </dd>}
              {href && <dd className="sf-metric-source"><Link href={href} aria-label={t("metricSource", { metric: t(key) })}>
                <span className="sf-arrow" aria-hidden="true">↗</span>
              </Link></dd>}
            </div>
          ))}
        </dl>
      </section>

      {workspaceId && <nav className="sf-dashboard-shortcuts" aria-label={t("shortcuts")}>
        {canWrite && hasAccount && <Link href={createAccount}><span aria-hidden="true">＋</span>{form("createAccount")}</Link>}
        {canWrite && hasAccount && <Link href={`${root}/transactions?import=1#csv-import`}><span aria-hidden="true">↑</span>{csv("title")}</Link>}
        <Link href={`${root}/planning?month=${month}`}><span aria-hidden="true">◎</span>{nav("planning")}</Link>
        <Link href={`${root}/reports`}><span aria-hidden="true">▥</span>{nav("reports")}</Link>
      </nav>}

      <div className="sf-overview-grid">
        <section className="sf-card sf-overview-panel" aria-labelledby="trend-title">
          <div className="sf-overview-panel-heading">
            <div><h2 id="trend-title">{t("trendTitle")}</h2><p>{t("trendSubtitle")}</p></div>
            <div className="sf-chart-legend"><span>{form("income")}</span><span>{form("expense")}</span></div>
          </div>
          {summary.trends.length ? <><ul className="sf-month-chart">
            {summary.trends.map((point) => {
              const period = point.month.slice(0, 7);
              const href = ledger(monthRange(period)) ?? monthHref(period);
              const label = t("pointLabel", { month: date(point.month, { month: "short", year: "numeric" }),
                income: money(point.income), expense: money(point.expense) });
              const bars = <>
                <span className="sf-chart-bars" aria-hidden="true">
                  <i style={{ height: `${Math.max(0, Number(point.income)) / scale * 100}%` }} />
                  <i style={{ height: `${Math.max(0, Number(point.expense)) / scale * 100}%` }} />
                </span>
                <span className="sf-chart-month" aria-hidden="true">{date(point.month, { month: "short" })}</span>
              </>;
              return <li key={point.month} className={period === month ? "sf-chart-current" : undefined}>
                <Link href={href} aria-label={label} title={label}>{bars}</Link>
              </li>;
            })}
          </ul>
            <MonthComparison key={month} current={comparisonPeriod(summary.period_start, summary)}
              earlier={earlier} partial={summary.as_of < summary.period_end} />
            <details className="sf-trend-details">
              <summary>{t("trendDetails")}</summary>
              <div className="sf-table-scroll" tabIndex={0} role="region" aria-label={t("trendDetails")}>
                <table className="sf-table sf-trend-table">
                  <thead><tr><th scope="col">{t("month")}</th><th scope="col">{form("income")}</th>
                    <th scope="col">{form("expense")}</th><th scope="col">{t("net")}</th></tr></thead>
                  <tbody>{summary.trends.map((point) => <tr key={point.month}>
                    <th scope="row"><Link href={monthHref(point.month.slice(0, 7))}>
                      {date(point.month, { month: "short", year: "numeric" })}
                    </Link></th>
                    {(["income", "expense", "net"] as const).map((field) => (
                      <td key={field}>
                        <span aria-hidden="true">{field === "net" ? t("net") : form(field)}</span>
                        <bdi>{money(point[field])}</bdi>
                      </td>
                    ))}
                  </tr>)}</tbody>
                </table>
              </div>
            </details>
          </> : <p className="sf-empty">{t("noTrend")}</p>}
        </section>
        <section className="sf-card sf-overview-panel sf-overview-budget" aria-labelledby="budget-title">
          <div className="sf-overview-panel-heading">
            <div><h2 id="budget-title">{t("budgetTitle")}</h2><p>{t("monthlyBudget")}</p></div>
            <span className="sf-overview-icon" aria-hidden="true">◎</span>
          </div>
          {budget ? <>
            <div className={`sf-budget-visual sf-budget-meter--${budget.level}`}>
              <svg viewBox="0 0 120 120" aria-hidden="true">
                <circle cx="60" cy="60" r="52" fill="none" stroke="var(--sf-mint)" strokeWidth="10" />
                <circle cx="60" cy="60" r="52" fill="none" stroke="currentColor" strokeWidth="10"
                  pathLength="100" strokeDasharray={`${Math.min(100, Math.max(0, Number(budget.utilization) * 100))} 100`}
                  transform="rotate(-90 60 60)" />
              </svg>
              <strong className="sf-budget-percent"><bdi>{format.number(Number(budget.utilization), { style: "percent", maximumFractionDigits: 1 })}</bdi></strong>
            </div>
            <p id="overview-budget-amounts" className="sf-muted">{t("budgetAmounts", { spent: money(budget.spent), limit: money(budget.limit) })}</p>
            <meter className="sf-sr-only" min={0} max={1}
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
          <Suspense key={month} fallback={loading}>
            <PanelContent data={recent}>{(recent) => (
              <>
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
              </>
            )}</PanelContent>
          </Suspense>
        </section>
        <section className="sf-card sf-overview-panel" aria-labelledby="forecast-title">
          <Suspense key={month} fallback={loading}>
            <PanelContent data={forecast}>{(forecast) => (
              <>
                <div className="sf-overview-panel-heading">
                  <div><h2 id="forecast-title">{t("forecastTitle")}</h2><p>{t("forecastSubtitle")}
                    {forecast && <> · {t("asOf", { date: date(forecast.as_of) })}</>}</p></div>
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
              </>
            )}</PanelContent>
          </Suspense>
          {workspaceId && <Link className="sf-overview-link" href={`${root}/copilot#cashflow`}>{t("forecastDetails")} <span className="sf-arrow" aria-hidden="true">→</span></Link>}
        </section>
        <section className="sf-card sf-overview-panel" aria-labelledby="upcoming-title">
          <div className="sf-overview-panel-heading">
            <div><h2 id="upcoming-title">{t("upcoming")}</h2><p>{t("forecastSubtitle")} · {t("asOf", { date: date(summary.as_of) })}</p></div>
            {workspaceId && <Link className="sf-overview-link" href={`${root}/recurring`}>{nav("recurring")}</Link>}
          </div>
          {summary.upcoming_commitments.length === 0 ? <p className="sf-empty">{t("noUpcoming")}</p> : <ul className="sf-commitments">
            {summary.upcoming_commitments.slice(0, 5).map((commitment) => <li key={`${commitment.rule_id}-${commitment.due_date}`}>
              <div>
                <strong>{commitment.description || t(`txType.${commitment.type}`)}</strong>
                <time className="sf-muted" dateTime={commitment.due_date}>{date(commitment.due_date)}</time>
              </div>
              <bdi className="sf-amount">{commitment.type === "expense" ? money(`-${commitment.amount}`)
                : money(commitment.amount, commitment.type === "income" ? "always" : "auto")}</bdi>
            </li>)}
          </ul>}
        </section>
        <section className="sf-card sf-overview-panel" aria-labelledby="insights-title">
          <div className="sf-overview-panel-heading">
            <h2 id="insights-title">{t("insightsTitle")}</h2>
            {workspaceId && <Link className="sf-overview-link" href={`${root}/copilot#insights`}>{nav("copilot")}</Link>}
          </div>
          <Suspense key={month} fallback={loading}>
            <PanelContent data={insights}>{(insights) => (
              <>
                <InsightList items={insights?.items} workspaceId={workspaceId} currency={summary.currency} categories={insights?.categories} />
              </>
            )}</PanelContent>
          </Suspense>
        </section>
      </div>
      {hasAccount && <section className="sf-card sf-overview-panel" aria-labelledby="account-balances-title">
        <div className="sf-overview-panel-heading">
          <div><h2 id="account-balances-title">{t("accountBalances")}</h2><p>{t("asOf", { date: date(summary.as_of) })}</p></div>
          {workspaceId && <Link className="sf-overview-link" href={`${root}/accounts`}>{nav("accounts")} <span className="sf-arrow" aria-hidden="true">→</span></Link>}
        </div>
        <ul className="sf-account-balances">
          {summary.accounts.slice(0, 4).map((account) => <li key={account.account_id}>
            <div>
              <strong><bdi>{account.name}</bdi></strong>
              <small>{form(account.type)}</small>
            </div>
            <bdi className="sf-amount">{money(account.balance)}</bdi>
            {workspaceId && <Link className="sf-overview-link" href={ledger({ to: summary.as_of, account_id: account.account_id })!}>
              {t("allTransactions")}<span className="sf-sr-only"> {account.name}</span> <span className="sf-arrow" aria-hidden="true">→</span>
            </Link>}
          </li>)}
        </ul>
      </section>}
    </div>
  );
}
