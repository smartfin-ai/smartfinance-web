import { ApiError, NetworkError, type DashboardSummary, type Me } from "@smartfinanceai/sdk";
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
  const t = await getTranslations("dashboard");
  const format = await getFormatter();
  const loaded = await load(locale);

  if (loaded.kind === "error") {
    return (
      <section className="sf-card" role="alert">
        <h1>{t("title")}</h1>
        <p className="sf-error">{t("apiError", { code: loaded.code })}</p>
        {loaded.message && <p className="sf-muted">{loaded.message}</p>}
      </section>
    );
  }

  const { me, summary } = loaded;
  if (!summary) {
    return (
      <section className="sf-card">
        <h1>{t("title")}</h1>
        <p>{t("noWorkspace")}</p>
        <CreateWorkspaceForm locale={locale} />
      </section>
    );
  }

  const money = (value: string) =>
    format.number(Number(value), { style: "currency", currency: summary.currency });
  const workspace = me.workspaces[0];

  return (
    <section>
      <h1>{t("title")}</h1>
      <p className="sf-muted">
        {t("period", {
          workspace: workspace?.name ?? "",
          start: format.dateTime(new Date(summary.period_start), { dateStyle: "medium" }),
          end: format.dateTime(new Date(summary.period_end), { dateStyle: "medium" }),
        })}
      </p>
      <div className="sf-grid">
        <div className="sf-card">
          <div className="sf-muted">{t("balance")}</div>
          <strong className="sf-amount">{money(summary.balance_total)}</strong>
        </div>
        <div className="sf-card">
          <div className="sf-muted">{t("income")}</div>
          <strong className="sf-amount">{money(summary.income)}</strong>
        </div>
        <div className="sf-card">
          <div className="sf-muted">{t("expense")}</div>
          <strong className="sf-amount">{money(summary.expense)}</strong>
        </div>
        <div className="sf-card">
          <div className="sf-muted">{t("net")}</div>
          <strong className="sf-amount">{money(summary.net)}</strong>
        </div>
      </div>
      {summary.budget && (
        <p>
          {t("budgetUsage", {
            spent: money(summary.budget.spent),
            limit: money(summary.budget.limit),
            level: t(`budgetLevel.${summary.budget.level}`),
          })}
        </p>
      )}
      <h2>{t("upcoming")}</h2>
      {summary.upcoming_commitments.length === 0 ? (
        <p className="sf-muted">{t("noUpcoming")}</p>
      ) : (
        <ul>
          {summary.upcoming_commitments.map((c) => (
            <li key={`${c.rule_id}-${c.due_date}`}>
              {format.dateTime(new Date(c.due_date), { dateStyle: "medium" })} ·{" "}
              <span className="sf-amount">{money(c.amount)}</span> · {t(`txType.${c.type}`)}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
