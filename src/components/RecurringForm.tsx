"use client";

import type { Account, Category, RecurringRule } from "@smartfin-ai/sdk";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { field, MutationForm } from "@/components/MutationForm";
import { OptionalLabel } from "@/components/OptionalLabel";
import { getBrowserApi } from "@/lib/api-client";
import { transactionTypes } from "@/lib/ledger";

const frequencies = ["daily", "weekly", "monthly", "yearly"] as const;

export function RecurringForm({ workspaceId, locale, rule, accounts, categories, today }: {
  workspaceId: string; locale: string; rule?: RecurringRule; accounts: Account[]; categories: Category[]; today: string;
}) {
  const t = useTranslations("recurring");
  const common = useTranslations("p1");
  const [type, setType] = useState<RecurringRule["type"]>(rule?.type ?? "expense");
  const [account, setAccount] = useState("");
  const active = accounts.filter((item) => !item.archived);
  const api = () => getBrowserApi(locale).recurringRules;
  return <>
    <MutationForm action={rule ? common("save") : t("new")} reset={!rule} onSave={async (data) => {
      const amount = field(data, "amount");
      const category = field(data, "category");
      const end = field(data, "end");
      const description = field(data, "description");
      if (rule) {
        await api().update(workspaceId, rule.id, {
          amount, category_id: category || null, end_date: end || null, description: description || null, version: rule.version,
        });
      } else {
        await api().create(workspaceId, {
          account_id: field(data, "account"), counterparty_account_id: field(data, "destination") || undefined,
          amount, type, category_id: category || undefined, description: description || undefined,
          start_date: field(data, "start"), end_date: end || undefined,
          frequency: field(data, "frequency") as RecurringRule["frequency"], interval: Number(field(data, "interval")),
        });
        setType("expense");
        setAccount("");
      }
    }}>
      {!rule && <>
        <label>{common("type")}<select name="type" value={type} onChange={(event) => setType(event.target.value as RecurringRule["type"])}>
          {transactionTypes.map((item) => <option key={item} value={item}>{common(item)}</option>)}
        </select></label>
        <label>{common("sourceAccount")}<select name="account" required value={account} onChange={(event) => setAccount(event.target.value)}>
          <option value="">{common("chooseAccount")}</option>
          {active.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select></label>
        {type === "transfer" && <label>{common("destination")}<select name="destination" required key={account}>
          <option value="">{common("chooseAccount")}</option>
          {active.filter((item) => item.id !== account).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select></label>}
        <label>{t("frequency")}<select name="frequency" defaultValue="monthly">
          {frequencies.map((item) => <option key={item} value={item}>{t(item)}</option>)}
        </select></label>
        <label>{t("interval")}<input name="interval" type="number" min={1} max={365} defaultValue={1} required /></label>
        <label>{t("start")}<input name="start" type="date" required defaultValue={today} /></label>
      </>}
      <label><OptionalLabel>{common("description")}</OptionalLabel><input name="description" maxLength={200} defaultValue={rule?.description ?? ""} /></label>
      <label>{common("amount")}<input name="amount" type="number" min="0.01" step="0.01" required defaultValue={rule?.amount} /></label>
      {type !== "transfer" && <label><OptionalLabel>{common("category")}</OptionalLabel><select name="category" key={type} defaultValue={rule?.category_id ?? ""}>
        <option value="">{common("none")}</option>
        {categories.filter((item) => item.kind === type).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select></label>}
      <label><OptionalLabel>{t("end")}</OptionalLabel><input name="end" type="date" defaultValue={rule?.end_date ?? ""} /></label>
    </MutationForm>
    {rule && <>
      <MutationForm action={t(rule.paused ? "resume" : "pause")} onSave={() =>
        api().update(workspaceId, rule.id, { paused: !rule.paused, version: rule.version })} />
      <MutationForm action={t("cancel")} confirmation={t("confirmCancel")} onSave={() => api().delete(workspaceId, rule.id)} />
    </>}
  </>;
}
