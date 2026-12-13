"use client";

import { ApiError } from "@smartfin-ai/sdk";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";

import { MutationForm } from "@/components/MutationForm";
import { getBrowserApi } from "@/lib/api-client";

export function AcceptInviteForm({ locale, token }: { locale: string; token: string }) {
  const t = useTranslations("workspace");
  const router = useRouter();
  return <MutationForm action={t("acceptInvite")} onSave={async () => {
    const api = getBrowserApi(locale);
    const existing = await api.workspaces.list().catch(() => []);
    const result = await api.raw.POST("/v1/invites/{token}/accept", { params: { path: { token } } });
    if (!result.response.ok) throw new ApiError(result.response.status, result.error, result.response.statusText);
    const workspaces = await api.workspaces.list().catch(() => []);
    const joined = workspaces.find((workspace) => !existing.some((previous) => previous.id === workspace.id));
    router.replace(joined ? `/${locale}/w/${joined.id}/dashboard` : `/${locale}/dashboard`);
    router.refresh();
  }} afterSave={() => undefined} />;
}
