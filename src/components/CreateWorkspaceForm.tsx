"use client";

import type { WorkspaceCreate } from "@smartfin-ai/sdk";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";

import { MutationForm, field } from "@/components/MutationForm";
import { getBrowserApi } from "@/lib/api-client";

export function CreateWorkspaceForm({ locale }: { locale: string }) {
  const t = useTranslations("workspace");
  const router = useRouter();
  return (
    <MutationForm action={t("create")} reset onSave={async (data) => {
      const workspace = await getBrowserApi(locale).workspaces.create({
        name: field(data, "name"),
        type: field(data, "type") as WorkspaceCreate["type"],
        base_currency: field(data, "currency").toUpperCase(),
      });
      router.push(`/${locale}/w/${workspace.id}/dashboard`);
      router.refresh();
    }} afterSave={() => {
      const menu = document.activeElement?.closest("details");
      if (menu) menu.open = false;
    }}>
      <label>{t("name")}<input name="name" required maxLength={80} /></label>
      <label>{t("type")}
        <select name="type" defaultValue="personal">
          <option value="personal">{t("typePersonal")}</option>
          <option value="family">{t("typeFamily")}</option>
        </select>
      </label>
      <label>{t("currency")}
        <input name="currency" dir="ltr" required pattern="[A-Za-z]{3}" defaultValue="ILS" />
      </label>
    </MutationForm>
  );
}
