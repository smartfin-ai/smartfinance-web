"use client";

import type { Category } from "@smartfin-ai/sdk";
import { useTranslations } from "next-intl";

import { MutationForm, field } from "@/components/MutationForm";
import { getBrowserApi } from "@/lib/api-client";

export function CategoryForm({ locale, workspaceId, category }: {
  locale: string;
  workspaceId: string;
  category?: Category;
}) {
  const t = useTranslations("p1");
  return <>
    <MutationForm action={t(category ? "save" : "createCategory")} reset={!category} onSave={(data) => {
      const api = getBrowserApi(locale);
      const name = field(data, "name");
      return category ? api.categories.update(workspaceId, category.id, { name })
        : api.categories.create(workspaceId, { name, kind: field(data, "kind") as Category["kind"] });
    }}>
      <label>{t("name")}<input name="name" required maxLength={60} defaultValue={category?.name} /></label>
      {!category && <label>{t("type")}
        <select name="kind">
          <option value="income">{t("income")}</option>
          <option value="expense">{t("expense")}</option>
        </select>
      </label>}
    </MutationForm>
    {category && <MutationForm action={t("delete")} confirmation={t("confirmDelete", { name: category.name })}
      onSave={() => getBrowserApi(locale).categories.delete(workspaceId, category.id)} />}
  </>;
}
