import { ApiError, NetworkError, type DashboardSummary, type Me } from "@smartfin-ai/sdk";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";

import { CreateWorkspaceForm } from "@/components/CreateWorkspaceForm";
import { createServerApi } from "@/lib/api";

type Loaded =
  | { kind: "ok"; me: Me; summary: DashboardSummary | null }
  | { kind: "error"; code: string; message: string };

async function load(locale: string): Promise<Loaded> {
  try {
    const api = await createServerApi(locale);
    const me = await api.me.get();
    const first = me.workspaces[0];
    const summary = first ? await api.analytics.dashboard(first.workspace_id) : null;
    return { kind: "ok", me, summary };
  } catch (error) {
    if (error instanceof ApiError) return { kind: "error", code: error.code, message: error.message };
    if (error instanceof NetworkError) return { kind: "error", code: "network", message: "" };
    throw error;
  }
}

export default async function DashboardPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, format, loaded] = await Promise.all([
    getTranslations("dashboard"),
    getFormatter(),
    load(locale),
  ]);

  if (loaded.kind === "error") {
    return (
      <>
        <h1>{t("title")}</h1>
        <section className="sf-card sf-state sf-state--error" role="alert">
          <h2>{t("loadErrorTitle")}</h2>
          <p className="sf-error">{t("apiError", { code: loaded.code })}</p>
          {loaded.message && <p className="sf-muted">{loaded.message}</p>}
        </section>
      </>
    );
  }

  const { me, summary } = loaded;
  if (!summary) {
    return (
      <>
        <h1>{t("title")}</h1>
        <section className="sf-card sf-state">
          <h2>{t("workspaceTitle")}</h2>
          <p className="sf-muted">{t("noWorkspace")}</p>
          <CreateWorkspaceForm locale={locale} />
        </section>
      </>
    );
  }

  const money = (value: string) =>
    format.number(Number(value), { style: "currency", currency: summary.currency });
  const date = (value: string) => format.dateTime(new Date(value), { dateStyle: "medium" });
  const workspace = me.workspaces[0];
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
            workspace: workspace?.name ?? "",
            start: date(summary.period_start),
            end: date(summary.period_end),
          })}
        </p>
      </header>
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
