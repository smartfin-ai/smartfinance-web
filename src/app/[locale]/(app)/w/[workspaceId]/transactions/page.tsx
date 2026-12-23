import { getFormatter, getTranslations } from "next-intl/server";

import { LoadError } from "@/components/PageState";
import { CsvImport } from "@/components/CsvImport";
import { TransactionForm } from "@/components/TransactionForm";
import { Link } from "@/i18n/routing";
import { createServerApi } from "@/lib/api";
import { listCategories } from "@/lib/categories";
import { ledgerHref, ledgerQuery, todayIn, transactionTypes } from "@/lib/ledger";
import { pageTitle } from "@/lib/page-title";
import { readApi } from "@/lib/read-api";
import { workspaceContext, type WorkspaceParams } from "@/lib/workspaces";

export const generateMetadata = pageTitle("nav", "transactions");

export default async function TransactionsPage({ params, searchParams }: {
  params: WorkspaceParams;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [context, search, t, nav, format] = await Promise.all([
    workspaceContext(params), searchParams, getTranslations("p1"), getTranslations("nav"), getFormatter(),
  ]);
  if (!context) return <LoadError />;
  const { workspace, locale, canWrite } = context;
  const path = `/w/${workspace.id}/transactions`;
  const query = ledgerQuery(search);
  const api = await createServerApi(locale);
  const [records, options] = await Promise.all([
    readApi(() => api.transactions.list(workspace.id, query)),
    readApi(async () => {
      const [accounts, categories] = await Promise.all([api.accounts.list(workspace.id), listCategories(api, workspace.id, locale)]);
      return { accounts, categories };
    }),
  ]);
  const totals = records.ok ? records.data.totals : undefined;
  const accounts = options.ok ? options.data.accounts : [];
  const categories = options.ok ? options.data.categories : [];
  const today = todayIn(workspace.timezone);
  const editor = { locale, workspaceId: workspace.id, accounts, categories, today };
  const hasAccount = accounts.some((account) => !account.archived);
  const money = (amount: string) => format.number(Number(amount), {
    style: "currency", currency: workspace.base_currency,
  });
  const names = new Map(accounts.map((account) => [account.id, account.name]));
  const categoryNames = new Map(categories.map((category) => [category.id, category.name]));

  return <>
    <h1>{nav("transactions")}</h1>
    {!options.ok && <LoadError />}
    {canWrite && options.ok && (hasAccount ? <details className="sf-card sf-panel sf-editor" id="new-transaction" open={search.new === "1" || undefined}>
      <summary>{t("createTransaction")}</summary>
      <TransactionForm key={workspace.id} {...editor} />
    </details> : <p className="sf-empty">{t("needAccount")}</p>)}
    {canWrite && hasAccount && <CsvImport key={workspace.id} workspaceId={workspace.id} locale={locale}
      accounts={accounts} currency={workspace.base_currency} open={search.import === "1" || undefined} />}
    <form className="sf-card sf-panel sf-form sf-filter" action={`/${locale}${path}`} method="get"
      key={ledgerHref(path, query)} aria-label={t("filters")}>
      <label>{t("from")}<input name="from" type="date" defaultValue={query.from} /></label>
      <label>{t("to")}<input name="to" type="date" defaultValue={query.to} /></label>
      {options.ok && <>
        <label>{t("sourceAccount")}
          <select name="account_id" defaultValue={query.account_id ?? ""}>
            <option value="">{t("all")}</option>
            {accounts.map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}
          </select>
        </label>
        <label>{t("category")}
          <select name="category_id" defaultValue={query.category_id ?? ""}>
            <option value="">{t("all")}</option>
            {categories.map((category) => <option key={category.id} value={category.id}>
              {category.name} · {t(category.kind)}
            </option>)}
          </select>
        </label>
      </>}
      <label>{t("type")}
        <select name="type" defaultValue={query.type ?? ""}>
          <option value="">{t("all")}</option>
          {transactionTypes.map((type) => <option key={type} value={type}>{t(type)}</option>)}
        </select>
      </label>
      <label>{t("search")}<input name="q" type="search" defaultValue={query.q} /></label>
      <label>{t("tagFilter")}<input name="tag" type="search" defaultValue={query.tag} /></label>
      <div className="sf-actions">
        <button type="submit">{t("apply")}</button>
        <Link href={path} className="sf-button sf-button--ghost">{t("clear")}</Link>
      </div>
    </form>
    {!records.ok ? <LoadError /> : <>
      {totals && <dl className="sf-grid" aria-label={t("totals")}>
        {(["income", "expense", "net"] as const).map((item) => (
          <div key={item} className="sf-card sf-metric">
            <dt>{t(item)}</dt><dd><bdi className="sf-amount">{money(totals[item])}</bdi></dd>
          </div>
        ))}
      </dl>}
      {records.data.items.length === 0 ? <p className="sf-empty">{t("noTransactions")}</p> : (
        <ul className="sf-records">
          {records.data.items.map((transaction) => (
            <li key={transaction.id} className="sf-card sf-panel">
              <div className="sf-record-heading">
                <div>
                  <h2><bdi>{transaction.description || t(transaction.type)}</bdi></h2>
                  <p className="sf-muted">
                    <time dateTime={transaction.value_date}>{format.dateTime(new Date(transaction.value_date), {
                      dateStyle: "medium", timeZone: "UTC",
                    })}</time> · {t(transaction.type)}
                  </p>
                  {transaction.note && <p className="sf-muted"><bdi>{transaction.note}</bdi></p>}
                  {!!transaction.tags.length && <p className="sf-tag-list">{transaction.tags.map((tag, index) => <bdi key={`${tag}-${index}`}>{tag}</bdi>)}</p>}
                  <p className="sf-muted">
                    <bdi>{names.get(transaction.account_id)}</bdi>
                    {transaction.counterparty_account_id && <> → <bdi>{names.get(transaction.counterparty_account_id)}</bdi></>}
                    {transaction.category_id && <> · <bdi>{categoryNames.get(transaction.category_id)}</bdi></>}
                  </p>
                </div>
                <bdi className="sf-amount">{money(transaction.amount)}</bdi>
              </div>
              {canWrite && options.ok && <details className="sf-editor">
                <summary>{t("edit")}<span className="sf-sr-only"> {transaction.description || t(transaction.type)}</span></summary>
                <TransactionForm key={transaction.version} {...editor} transaction={transaction} />
              </details>}
            </li>
          ))}
        </ul>
      )}
      {(query.cursor || records.data.next_cursor) && <nav className="sf-actions" aria-label={t("pagination")}>
        {query.cursor && <Link className="sf-button sf-button--ghost" href={ledgerHref(path, query)}>{t("firstPage")}</Link>}
        {records.data.next_cursor && <Link className="sf-button" href={ledgerHref(path, query, records.data.next_cursor)}>{t("nextPage")}</Link>}
      </nav>}
    </>}
  </>;
}
