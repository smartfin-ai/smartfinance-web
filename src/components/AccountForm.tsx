"use client";

import type { Account } from "@smartfin-ai/sdk";
import { useTranslations } from "next-intl";

import { MutationForm, field } from "@/components/MutationForm";
import { getBrowserApi } from "@/lib/api-client";

const accountTypes = ["bank", "credit", "cash"] as const;

export function AccountForm({ locale, workspaceId, account }: {
  locale: string;
  workspaceId: string;
  account?: Account;
}) {
  const t = useTranslations("p1");
  return (
    <MutationForm action={t(account ? "save" : "createAccount")} reset={!account} onSave={(data) => {
      const api = getBrowserApi(locale);
      const body = {
        name: field(data, "name"),
        type: field(data, "type") as Account["type"],
        opening_balance: field(data, "openingBalance"),
      };
      return account ? api.accounts.update(workspaceId, account.id, { ...body, version: account.version })
        : api.accounts.create(workspaceId, body);
    }}>
      <label>{t("name")}<input name="name" required maxLength={80} defaultValue={account?.name} /></label>
      <label>{t("type")}
        <select name="type" defaultValue={account?.type ?? "bank"}>
          {accountTypes.map((type) => <option key={type} value={type}>{t(type)}</option>)}
        </select>
      </label>
      <label>{t("openingBalance")}
        <input name="openingBalance" type="number" step="0.01" required dir="ltr" defaultValue={account?.opening_balance ?? "0"} />
      </label>
    </MutationForm>
  );
}

export function ArchiveAccount({ locale, account }: { locale: string; account: Account }) {
  const t = useTranslations("p1");
  return <MutationForm action={t("archive")} confirmation={t("confirmArchive", { name: account.name })}
    onSave={() => getBrowserApi(locale).accounts.archive(account.workspace_id, account.id)} />;
}
