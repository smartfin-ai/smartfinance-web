import type { CashflowForecast, DashboardSummary, Insight, Transaction } from "@smartfin-ai/sdk";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { Brand } from "@/components/Brand";
import { DashboardOverview } from "@/components/DashboardOverview";
import { InstallApp } from "@/components/InstallApp";
import { LocaleSwitcher } from "@/components/LocaleSwitcher";
import { SiteFooter } from "@/components/SiteFooter";
import { Link } from "@/i18n/routing";
import { demoMonths, monthBounds } from "@/lib/demo";
import { adjacentMonth, monthParam, monthRange } from "@/lib/ledger";
import { pageTitle } from "@/lib/page-title";

export const generateMetadata = pageTitle("dashboard", "demoNotice");

export default async function DemoPage({ params, searchParams }: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ month?: string | string[] }>;
}) {
  const [{ locale }, query] = await Promise.all([params, searchParams]);
  setRequestLocale(locale);
  const [t, home] = await Promise.all([getTranslations("dashboard"), getTranslations("home")]);
  const requested = monthParam(query.month);
  const month = requested && requested >= monthBounds.first && requested <= monthBounds.last ? requested : monthBounds.last;
  const { from, to } = monthRange(month);
  const trends = demoMonths.filter((entry) => entry.month <= month).map((entry) => ({
    month: entry.month + "-01", income: String(entry.income), expense: String(entry.expense), net: String(entry.net),
  }));
  const point = trends.at(-1)!;
  const current = month === monthBounds.last;
  const account = t("demoAccount");
  const examples = [
    { label: "demoSalary", amount: current ? "14850" : point.income, type: "income" },
    { label: "demoGroceries", amount: "570", type: "expense" },
    { label: "demoHousing", amount: "5200", type: "expense" },
  ] as const;
  const recent: Transaction[] = examples.map((item, index) => ({
    id: String(index), workspace_id: "demo", account_id: "demo-account", source: "manual",
    amount: item.amount, type: item.type, description: t(item.label), tags: [], version: 1,
    value_date: `${month}-0${8 - index}`, created_at: from, updated_at: from,
  }));
  const commitments: DashboardSummary["upcoming_commitments"] = [
    { rule_id: "demo-rule", due_date: "2026-12-19", type: "expense", amount: "240", account_id: "demo-account", description: t("demoInternet") },
    { rule_id: "demo-rule-2", due_date: "2026-12-27", type: "expense", amount: "330", account_id: "demo-account", description: t("demoInsurance") },
    { rule_id: "demo-rent", due_date: "2027-01-06", type: "expense", amount: "5200", account_id: "demo-account", description: t("demoHousing") },
    { rule_id: "demo-pay", due_date: "2027-01-08", type: "income", amount: "14850", account_id: "demo-account", description: t("demoSalary") },
  ];
  const upcoming = current ? commitments : commitments.map((item) => ({
    ...item, due_date: adjacentMonth(month, 1) + item.due_date.slice(7),
  })).sort((a, b) => a.due_date.localeCompare(b.due_date));
  const balance = String(demoMonths.find((entry) => entry.month === month)!.balance);
  const summary: DashboardSummary = {
    period_start: from, period_end: to, as_of: current ? "2026-12-14" : to, currency: "ILS",
    balance_total: balance,
    income: point.income, expense: point.expense, net: point.net, savings_rate: String(Number(point.net) / Number(point.income)), trends,
    budget: current ? { limit: "18000", spent: "12470", utilization: "0.6928", level: "ok" } : null,
    upcoming_commitments: upcoming,
    accounts: [{ account_id: "demo-account", name: account, type: "bank", balance }],
  };
  const forecast: CashflowForecast = {
    as_of: "2026-12-14", currency: "ILS", horizon_days: 30, opening_balance: String(demoMonths.at(-1)!.balance),
    ending_balance_known: "57700", ending_balance_total: "53569.90", min_balance_total: "39545.92",
    min_balance_date: "2027-01-07", points: [], commitments,
    assumptions: { method: "historic_daily_average", history_start: "2026-09-01", history_end: "2026-11-30",
      history_months: 3, months_with_data: 3, has_sufficient_history: true, avg_daily_variable_income: "0", avg_daily_variable_expense: "137.67" },
  };
  const insights: Insight[] = [{ type: "large_upcoming_charge", severity: "info", message_key: "insights.large_upcoming_charge",
    params: { amount: "5200", due_date: "2027-01-06" }, sources: [] }];

  return <>
    <header className="sf-shell-header"><div className="sf-header sf-container">
      <Brand /><div className="sf-header-actions"><LocaleSwitcher /><InstallApp /><Link className="sf-button" href="/login">{home("cta")}</Link></div>
    </div></header>
    <main id="main-content" tabIndex={-1} className="sf-container sf-demo">
      <p className="sf-demo-notice">{t("demoNotice")}</p>
      <DashboardOverview summary={summary} name={t("demoWorkspace")} locale={locale} forecast={forecast}
        insights={{ items: insights }} recent={recent} monthBounds={monthBounds} />
    </main>
    <SiteFooter />
  </>;
}
