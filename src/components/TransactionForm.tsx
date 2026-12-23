"use client";

import type { Account, Category, Transaction, TransactionCreate } from "@smartfin-ai/sdk";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { MutationForm, field } from "@/components/MutationForm";
import { OptionalLabel } from "@/components/OptionalLabel";
import { getBrowserApi } from "@/lib/api-client";
import { createTransactionAttempts, transactionTypes } from "@/lib/ledger";

export function TransactionForm({ locale, workspaceId, accounts, categories, today, transaction }: {
  locale: string;
  workspaceId: string;
  accounts: Account[];
  categories: Category[];
  today: string;
  transaction?: Transaction;
}) {
  const t = useTranslations("p1");
  const [type, setType] = useState<Transaction["type"]>(transaction?.type ?? "expense");
  const [source, setSource] = useState(transaction?.account_id ?? "");
  const [destination, setDestination] = useState(transaction?.counterparty_account_id ?? "");
  const [attempts] = useState(() => createTransactionAttempts());
  const transfer = type === "transfer";
  const sourceAccounts = accounts.filter((account) => !account.archived || account.id === transaction?.account_id);
  const destinations = accounts.filter((account) => account.id !== source
    && (!account.archived || account.id === transaction?.counterparty_account_id));
  const availableCategories = categories.filter((category) =>
    category.kind === type || category.id === transaction?.category_id);

  return <>
    <MutationForm action={t(transaction ? "save" : "createTransaction")} reset={!transaction} onSave={async (data) => {
      const api = getBrowserApi(locale);
      const values = {
        account_id: field(data, "account"),
        amount: field(data, "amount"),
        value_date: field(data, "date"),
      };
      const counterparty = transfer ? field(data, "destination") : undefined;
      const category = transfer ? transaction?.category_id : field(data, "category");
      const description = field(data, "description");
      const note = field(data, "note");
      const tags = field(data, "tags").split(",").map((tag) => tag.trim()).filter(Boolean);
      if (transaction) {
        await api.transactions.update(workspaceId, transaction.id, {
          ...values,
          version: transaction.version,
          category_id: category || null,
          counterparty_account_id: counterparty,
          description: description || null,
          note: note || null,
          tags,
        });
        return;
      }
      const body: TransactionCreate = {
        ...values,
        type,
        category_id: category || undefined,
        counterparty_account_id: counterparty,
        description: description || undefined,
        note: note || undefined,
        tags,
      };
      await api.transactions.create(workspaceId, body, attempts.keyFor(body));
      attempts.complete(body);
      setType("expense");
      setSource("");
      setDestination("");
    }}>
      {transaction ? <p>{t("type")} · {t(type)}</p> : <label>{t("type")}
        <select name="type" value={type} onChange={(event) => {
          setType(event.target.value as Transaction["type"]);
          setDestination("");
        }}>
          {transactionTypes.map((item) => <option key={item} value={item}>{t(item)}</option>)}
        </select>
      </label>}
      <label>{t("sourceAccount")}
        <select name="account" required value={source} onChange={(event) => {
          setSource(event.target.value);
          if (event.target.value === destination) setDestination("");
        }}>
          <option value="">{t("chooseAccount")}</option>
          {sourceAccounts.map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}
        </select>
      </label>
      {transfer && <label>{t("destination")}
        <select name="destination" required value={destination} onChange={(event) => setDestination(event.target.value)}>
          <option value="">{t("chooseAccount")}</option>
          {destinations.map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}
        </select>
      </label>}
      {transfer && destinations.length === 0 && <p className="sf-muted">{t("transferAccounts")}</p>}
      {!transfer && <label><OptionalLabel>{t("category")}</OptionalLabel>
        <select key={type} name="category" defaultValue={transaction?.category_id ?? ""}>
          <option value="">{t("none")}</option>
          {availableCategories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
        </select>
      </label>}
      <label>{t("amount")}
        <input type="number" name="amount" dir="ltr" min="0.01" step="0.01" required defaultValue={transaction?.amount} />
      </label>
      <label>{t("date")}<input type="date" name="date" required defaultValue={transaction?.value_date ?? today} /></label>
      <label><OptionalLabel>{t("description")}</OptionalLabel><input name="description" maxLength={200} defaultValue={transaction?.description ?? ""} /></label>
      <label><OptionalLabel>{t("note")}</OptionalLabel><textarea name="note" maxLength={1000} defaultValue={transaction?.note ?? ""} /></label>
      <label><OptionalLabel>{t("tags")}</OptionalLabel><input name="tags" defaultValue={transaction?.tags.join(", ") ?? ""} /></label>
    </MutationForm>
    {transaction && <MutationForm action={t("delete")} confirmation={t("confirmTransactionDelete")}
      onSave={() => getBrowserApi(locale).transactions.delete(workspaceId, transaction.id)} />}
  </>;
}
