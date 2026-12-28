"use client";

import { ApiError, type Budget, type Category, type Goal } from "@smartfin-ai/sdk";
import { useTranslations } from "next-intl";

import { field, FormError, MutationForm } from "@/components/MutationForm";
import { OptionalLabel } from "@/components/OptionalLabel";
import { getBrowserApi } from "@/lib/api-client";

type Scope = { workspaceId: string; locale: string };

export function BudgetForm({ workspaceId, locale, month, categories, budget }: Scope & {
  month: string; categories: Category[]; budget?: Budget;
}) {
  const t = useTranslations("planning");
  const common = useTranslations("p1");
  const api = () => getBrowserApi(locale).budgets;
  return <>
    <MutationForm action={budget ? common("save") : t("newBudget")} reset={!budget} onSave={async (data) => {
      const limit = field(data, "limit");
      if (budget) await api().update(workspaceId, budget.id, { limit, version: budget.version });
      else await api().create(workspaceId, { limit, month, category_id: field(data, "category") || undefined });
    }}>
      {!budget && <label>{common("category")}<select name="category">
        <option value="">{t("overall")}</option>
        {categories.filter((item) => item.kind === "expense").map((item) =>
          <option key={item.id} value={item.id}>{item.name}</option>)}
      </select></label>}
      <label>{t("limit")}<input name="limit" type="number" min="0.01" step="0.01" required defaultValue={budget?.limit} /></label>
    </MutationForm>
    {budget && <MutationForm action={common("delete")} confirmation={t("deleteBudget")}
      onSave={() => api().delete(workspaceId, budget.id)} />}
  </>;
}

export function GoalForm({ workspaceId, locale, goal }: Scope & { goal?: Goal }) {
  const t = useTranslations("planning");
  const common = useTranslations("p1");
  const api = () => getBrowserApi(locale).goals;
  return <>
    <MutationForm action={goal ? common("save") : t("newGoal")} reset={!goal} onSave={async (data) => {
      const values = {
        name: field(data, "name"), target_date: field(data, "date"), target_amount: field(data, "target"),
        saved_amount: field(data, "saved") || "0",
      };
      const monthly = field(data, "monthly");
      if (goal) {
        try {
          await api().update(workspaceId, goal.id, { ...values, planned_monthly_contribution: monthly || null, version: goal.version });
        } catch (error) {
          const belowContributions = error instanceof ApiError && error.message === "saved amount is below recorded contributions";
          throw belowContributions ? new FormError(t("savedBelowContributions")) : error;
        }
      }
      else await api().create(workspaceId, { ...values, planned_monthly_contribution: monthly || undefined });
    }}>
      <label>{common("name")}<input name="name" maxLength={80} required defaultValue={goal?.name} /></label>
      <label>{t("targetAmount")}<input name="target" type="number" min="0.01" step="0.01" required defaultValue={goal?.target_amount} /></label>
      <label><OptionalLabel>{t("savedAmount")}</OptionalLabel><input name="saved" type="number" min="0" step="0.01" defaultValue={goal?.saved_amount} /></label>
      <label>{t("targetDate")}<input name="date" type="date" required defaultValue={goal?.target_date} /></label>
      <label><OptionalLabel>{t("monthlyContribution")}</OptionalLabel><input name="monthly" type="number" min="0" step="0.01" defaultValue={goal?.planned_monthly_contribution ?? ""} /></label>
    </MutationForm>
    {goal && <MutationForm action={common("delete")} confirmation={common("confirmDelete", { name: goal.name })}
      onSave={() => api().delete(workspaceId, goal.id)} />}
  </>;
}
