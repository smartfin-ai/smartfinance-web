"use client";

import { useTranslations } from "next-intl";

import { MutationForm } from "@/components/MutationForm";
import { getBrowserApi } from "@/lib/api-client";

export function AlertActions({ workspaceId, locale, id, read }: {
  workspaceId: string; locale: string; id: string; read: boolean;
}) {
  const t = useTranslations("alerts");
  return <div className="sf-actions">
    {!read && <MutationForm action={t("markRead")} onSave={() => getBrowserApi(locale).alerts.update(workspaceId, id, { read: true })} />}
    <MutationForm action={t("dismiss")} onSave={() => getBrowserApi(locale).alerts.update(workspaceId, id, { dismissed: true })} />
  </div>;
}
