import { getFormatter, getTranslations } from "next-intl/server";

import { LoadError } from "@/components/PageState";
import { TransactionForm } from "@/components/TransactionForm";
import { Link } from "@/i18n/routing";
import { createServerApi } from "@/lib/api";
import { listCategories } from "@/lib/categories";
import { todayIn } from "@/lib/ledger";
import { pageTitle } from "@/lib/page-title";
import { readApi } from "@/lib/read-api";
import { workspaceContext } from "@/lib/workspaces";

export const generateMetadata = pageTitle("nav", "transactionDetails");

export default async function TransactionDetail({ params }: {
  params: Promise<{ locale: string; workspaceId: string; transactionId: string }>;
}) {
  const [context, { transactionId }, t, nav, format] = await Promise.all([
    workspaceContext(params), params, getTranslations("p1"), getTranslations("nav"), getFormatter(),
  ]);
  if (!context) return <LoadError />;
  const { workspace, locale, canWrite } = context;
  const api = await createServerApi(locale);
  const [record, accounts, categories] = await Promise.all([
    readApi(() => api.transactions.get(workspace.id, transactionId)),
    readApi(() => api.accounts.list(workspace.id)),
    readApi(() => listCategories(api, workspace.id, locale)),
  ]);
  const path = `/w/${workspace.id}/transactions`;
  if (!record.ok) return <><Link href={path}>{nav("transactions")}</Link><LoadError /></>;
  const transaction = record.data;
  const date = format.dateTime(new Date(transaction.value_date), { dateStyle: "long", timeZone: "UTC" });
  const money = format.number(Number(transaction.amount), { style: "currency", currency: workspace.base_currency });
  return <>
    <header className="sf-page-head">
      <Link href={path}>{nav("transactions")}</Link>
      <h1><bdi>{transaction.description || t(transaction.type)}</bdi></h1>
      <p className="sf-muted">{date} · <bdi>{money}</bdi></p>
    </header>
    <section className="sf-card sf-panel">
      <h2>{t("sourceAccount")}</h2>
      <p><bdi>{accounts.ok ? accounts.data.find((item) => item.id === transaction.account_id)?.name : ""}</bdi></p>
      {transaction.note && <p><bdi>{transaction.note}</bdi></p>}
      {!!transaction.tags.length && <p className="sf-tag-list">{transaction.tags.map((tag, index) => <bdi key={`${tag}-${index}`}>{tag}</bdi>)}</p>}
      {canWrite && accounts.ok && categories.ok && <details className="sf-editor">
        <summary>{t("edit")}</summary>
        <TransactionForm key={transaction.version} locale={locale} workspaceId={workspace.id}
          accounts={accounts.data} categories={categories.data} today={todayIn(workspace.timezone)} transaction={transaction} />
      </details>}
    </section>
  </>;
}
