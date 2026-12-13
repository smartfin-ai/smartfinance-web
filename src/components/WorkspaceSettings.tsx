"use client";

import type { Workspace } from "@smartfin-ai/sdk";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";

import { MutationForm, field } from "@/components/MutationForm";
import { getBrowserApi } from "@/lib/api-client";

export function WorkspaceSettings({ locale, workspace }: { locale: string; workspace: Workspace }) {
  const t = useTranslations("p1");
  const w = useTranslations("workspace");
  const router = useRouter();
  return (
    <div className="sf-stack">
      <section className="sf-card sf-panel">
        <MutationForm key={workspace.version} action={t("save")} onSave={(data) =>
          getBrowserApi(locale).workspaces.update(workspace.id, {
            name: field(data, "name"), timezone: field(data, "timezone"), version: workspace.version,
          })
        }>
          <label>{w("name")}<input name="name" defaultValue={workspace.name} required maxLength={80} /></label>
          <label>{w("timezone")}<input name="timezone" dir="ltr" defaultValue={workspace.timezone} required list="workspace-timezones" /></label>
          <datalist id="workspace-timezones">{Intl.supportedValuesOf("timeZone").map((zone) => <option key={zone} value={zone} />)}</datalist>
          <p className="sf-muted">{w("baseCurrency")} <bdi>{workspace.base_currency}</bdi></p>
        </MutationForm>
      </section>
      <section className="sf-card sf-panel">
        <MutationForm action={w("delete")} confirmation={w("confirmDelete", { name: workspace.name })}
          onSave={() => getBrowserApi(locale).workspaces.delete(workspace.id)}
          afterSave={() => { router.replace(`/${locale}/dashboard`); router.refresh(); }} />
      </section>
    </div>
  );
}
