import { getFormatter, getTranslations } from "next-intl/server";

import { AccountForm, ArchiveAccount } from "@/components/AccountForm";
import { LoadError } from "@/components/PageState";
import { createServerApi } from "@/lib/api";
import { pageTitle } from "@/lib/page-title";
import { readApi } from "@/lib/read-api";
import { workspaceContext, type WorkspaceParams } from "@/lib/workspaces";

export const generateMetadata = pageTitle("nav", "accounts");

export default async function AccountsPage({ params, searchParams }: {
  params: WorkspaceParams;
  searchParams: Promise<{ new?: string | string[] }>;
}) {
  const [context, search, t, nav, format] = await Promise.all([
    workspaceContext(params), searchParams, getTranslations("p1"), getTranslations("nav"), getFormatter(),
  ]);
  if (!context) return <LoadError />;
  const { locale, workspace, canWrite } = context;
  const result = await readApi(async () => (await createServerApi(locale)).accounts.list(workspace.id));
  return <>
    <h1>{nav("accounts")}</h1>
    {canWrite && <details className="sf-card sf-panel sf-editor" id="new-account" open={search.new === "1" || undefined}>
      <summary>{t("createAccount")}</summary>
      <AccountForm key={workspace.id} locale={locale} workspaceId={workspace.id} />
    </details>}
    {!result.ok ? <LoadError /> : result.data.length === 0 ? <p className="sf-empty">{t("noAccounts")}</p>
      : <ul className="sf-records">
        {result.data.map((account) => (
          <li key={account.id} className="sf-card sf-panel">
            <div className="sf-record-heading">
              <div><h2><bdi>{account.name}</bdi></h2><p className="sf-muted">{t(account.type)}</p></div>
              <bdi className="sf-amount">{format.number(Number(account.balance), {
                style: "currency", currency: account.currency,
              })}</bdi>
            </div>
            {account.archived && <p className="sf-muted">{t("archived")}</p>}
            {canWrite && !account.archived && <details className="sf-editor">
              <summary>{t("edit")}<span className="sf-sr-only"> {account.name}</span></summary>
              <AccountForm key={account.version} locale={locale} workspaceId={workspace.id} account={account} />
              <ArchiveAccount locale={locale} account={account} />
            </details>}
          </li>
        ))}
      </ul>}
  </>;
}
