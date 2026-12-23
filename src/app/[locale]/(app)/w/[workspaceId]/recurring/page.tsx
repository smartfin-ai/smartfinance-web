import { getFormatter, getTranslations } from "next-intl/server";

import { LoadError } from "@/components/PageState";
import { RecurringForm } from "@/components/RecurringForm";
import { createServerApi } from "@/lib/api";
import { listCategories } from "@/lib/categories";
import { todayIn } from "@/lib/ledger";
import { pageTitle } from "@/lib/page-title";
import { readApi } from "@/lib/read-api";
import { workspaceContext, type WorkspaceParams } from "@/lib/workspaces";

export const generateMetadata = pageTitle("nav", "recurring");

export default async function RecurringPage({ params }: { params: WorkspaceParams }) {
  const [context, t, nav, common, format] = await Promise.all([
    workspaceContext(params), getTranslations("recurring"), getTranslations("nav"), getTranslations("p1"), getFormatter(),
  ]);
  if (!context) return <LoadError />;
  const { workspace, canWrite, locale } = context;
  const api = await createServerApi(locale);
  const [rules, accounts, categories] = await Promise.all([
    readApi(() => api.recurringRules.list(workspace.id)),
    readApi(() => api.accounts.list(workspace.id)),
    readApi(() => listCategories(api, workspace.id, locale)),
  ]);
  const editor = accounts.ok && categories.ok ? {
    workspaceId: workspace.id, locale, accounts: accounts.data, categories: categories.data, today: todayIn(workspace.timezone),
  } : null;
  const renderEditor = canWrite && editor;
  const money = (value: string) => format.number(Number(value), { style: "currency", currency: workspace.base_currency });
  const date = (value: string) => format.dateTime(new Date(value), { dateStyle: "medium", timeZone: "UTC" });
  return <>
    <header className="sf-page-head"><h1>{nav("recurring")}</h1><p className="sf-muted">{t("subtitle")}</p></header>
    {canWrite && !editor && <LoadError />}
    {renderEditor && (renderEditor.accounts.some((item) => !item.archived) ? <details className="sf-card sf-editor">
      <summary>{t("new")}</summary><RecurringForm {...renderEditor} />
    </details> : <p className="sf-empty">{common("needAccount")}</p>)}
    {!rules.ok ? <LoadError /> : !rules.data.length ? <p className="sf-empty">{t("empty")}</p> : <ul className="sf-records">
      {rules.data.map((rule) => <li id={rule.id} key={rule.id} className="sf-card sf-panel">
        <div className="sf-record-heading">
          <div><h2><bdi>{rule.description || common(rule.type)}</bdi></h2>
            <p className="sf-muted">{t(rule.frequency)} · {rule.paused ? t("paused") : rule.next_run
              ? t("next", { date: date(rule.next_run) }) : t("ended")}</p>
          </div>
          <bdi className="sf-amount">{money(rule.amount)}</bdi>
        </div>
        {renderEditor && <details className="sf-editor"><summary>{common("edit")}<span className="sf-sr-only"> {rule.description || common(rule.type)}</span></summary>
          <RecurringForm key={rule.version} {...renderEditor} rule={rule} />
        </details>}
      </li>)}
    </ul>}
  </>;
}
