import { getFormatter, getTranslations } from "next-intl/server";

import { GoalContributions } from "@/components/GoalContributions";
import { BudgetForm, GoalForm } from "@/components/PlanningForms";
import { LoadError } from "@/components/PageState";
import { Link } from "@/i18n/routing";
import { createServerApi } from "@/lib/api";
import { listCategories } from "@/lib/categories";
import { ledgerHref, monthParam, monthRange, todayIn } from "@/lib/ledger";
import { pageTitle } from "@/lib/page-title";
import { readApi } from "@/lib/read-api";
import { workspaceContext, type WorkspaceParams } from "@/lib/workspaces";

export const generateMetadata = pageTitle("nav", "planning");

export default async function PlanningPage({ params, searchParams }: {
  params: WorkspaceParams; searchParams: Promise<{ month?: string | string[] }>;
}) {
  const [context, query, t, nav, common, dashboard, format] = await Promise.all([
    workspaceContext(params), searchParams, getTranslations("planning"), getTranslations("nav"),
    getTranslations("p1"), getTranslations("dashboard"), getFormatter(),
  ]);
  if (!context) return <LoadError />;
  const { workspace, locale, canWrite } = context;
  const today = todayIn(workspace.timezone);
  const month = monthParam(query.month) ?? today.slice(0, 7);
  const api = await createServerApi(locale);
  const [budgets, goals, categories] = await Promise.all([
    readApi(() => api.budgets.list(workspace.id, month)),
    readApi(() => api.goals.list(workspace.id)),
    readApi(() => listCategories(api, workspace.id, locale)),
  ]);
  const scope = { workspaceId: workspace.id, locale };
  const money = (value: string) => format.number(Number(value), { style: "currency", currency: workspace.base_currency });
  const date = (value: string) => format.dateTime(new Date(value), { dateStyle: "medium", timeZone: "UTC" });
  const meter = (value: string) => Math.max(0, Math.min(1, Number(value)));
  const budgetName = (categoryId?: string | null) => categoryId
    ? categories.ok && categories.data.find((item) => item.id === categoryId)?.name || t("categoryBudget")
    : t("overall");
  const base = `/w/${workspace.id}`;
  return <>
    <header className="sf-page-head"><h1>{nav("planning")}</h1><p className="sf-muted">{t("subtitle")}</p></header>
    <div className="sf-feature-grid">
      <section aria-labelledby="budgets-title">
        <div className="sf-section-head">
          <h2 id="budgets-title">{t("budgets")}</h2>
          <form method="get" className="sf-overview-date">
            <label className="sf-sr-only" htmlFor="budget-month">{dashboard("month")}</label>
            <input name="month" id="budget-month" type="month" defaultValue={month} key={month} />
            <button className="sf-button sf-button--ghost" type="submit">{common("apply")}</button>
          </form>
        </div>
        {!budgets.ok && <LoadError />}
        {canWrite && categories.ok && <details className="sf-card sf-editor"><summary>{t("newBudget")}</summary>
          <BudgetForm key={month} {...scope} month={month} categories={categories.data} />
        </details>}
        {canWrite && !categories.ok && <LoadError />}
        {budgets.ok && (!budgets.data.length ? <p className="sf-empty">{dashboard("noBudget")}</p> : <ul className="sf-records">
          {budgets.data.map(({ budget, spent, remaining, level, utilization, projected_spend }) =>
            <li id={budget.id} key={budget.id} className="sf-card sf-panel">
              <div className="sf-record-heading">
                <h2>{budgetName(budget.category_id)}</h2>
                <span className={`sf-budget-status sf-budget-status--${level}`}>{dashboard(`budgetLevel.${level}`)}</span>
              </div>
              <p>{dashboard("budgetAmounts", { spent: money(spent), limit: money(budget.limit) })}</p>
              <meter className={`sf-budget-meter sf-budget-meter--${level}`} aria-label={budgetName(budget.category_id)} min={0} max={1} value={meter(utilization)} />
              <p className="sf-muted">{t("remaining", { value: money(remaining) })} · {t("projected", { value: money(projected_spend) })}</p>
              <Link className="sf-overview-link" href={ledgerHref(`${base}/transactions`, {
                ...monthRange(month), type: "expense", category_id: budget.category_id ?? undefined,
              })}>{dashboard("allTransactions")}<span className="sf-sr-only"> {budgetName(budget.category_id)}</span></Link>
              {canWrite && <details className="sf-editor"><summary>{common("edit")}<span className="sf-sr-only"> {budgetName(budget.category_id)}</span></summary>
                <BudgetForm key={budget.version} {...scope} month={month} categories={[]} budget={budget} />
              </details>}
            </li>)}
        </ul>)}
      </section>
      <section aria-labelledby="goals-title">
        <div className="sf-section-head"><h2 id="goals-title">{t("goals")}</h2></div>
        {canWrite && <details className="sf-card sf-editor"><summary>{t("newGoal")}</summary><GoalForm {...scope} /></details>}
        {!goals.ok ? <LoadError /> : !goals.data.length ? <p className="sf-empty">{t("noGoals")}</p> : <ul className="sf-records">
          {goals.data.map(({ goal, progress_ratio, required_per_month, remaining_amount, achieved, on_track }) =>
            <li id={goal.id} key={goal.id} className="sf-card sf-panel">
              <div className="sf-record-heading"><h2><bdi>{goal.name}</bdi></h2>
                <span className="sf-budget-status">{format.number(Number(progress_ratio), { style: "percent", maximumFractionDigits: 0 })}</span>
              </div>
              <p>{t("goalAmounts", { saved: money(goal.saved_amount), target: money(goal.target_amount) })}</p>
              <meter className="sf-budget-meter" aria-label={goal.name} min={0} max={1} value={meter(progress_ratio)} />
              <p className="sf-muted">{t("remaining", { value: money(remaining_amount) })} · {t("goalDue", { date: date(goal.target_date) })}</p>
              <p>{achieved ? t("achieved") : t("requiredMonthly", { value: money(required_per_month) })}</p>
              {on_track !== null && !achieved && <p className="sf-muted">{t(on_track ? "onTrack" : "offTrack")}</p>}
              <GoalContributions {...scope} goal={goal} currency={workspace.base_currency} timezone={workspace.timezone}
                today={today} canWrite={canWrite} />
              {canWrite && <details className="sf-editor"><summary>{common("edit")}<span className="sf-sr-only"> {goal.name}</span></summary>
                <GoalForm key={goal.version} {...scope} goal={goal} />
              </details>}
            </li>)}
        </ul>}
      </section>
    </div>
  </>;
}
