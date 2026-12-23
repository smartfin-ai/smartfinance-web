"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";

import { MutationForm } from "@/components/MutationForm";
import { createClient } from "@/lib/supabase/client";

export function UpdatePasswordForm({ locale }: { locale: string }) {
  const t = useTranslations("auth");
  const router = useRouter();
  return <MutationForm action={t("updateAction")} onSave={async (data) => {
    const { auth } = createClient();
    const { error } = await auth.updateUser({ password: String(data.get("password") ?? "") });
    if (error) throw error;
    // Whoever may have held the old password loses their open sessions. The new password is already saved.
    await auth.signOut({ scope: "others" }).catch(() => undefined);
  }} afterSave={() => router.replace(`/${locale}/dashboard`)}>
    <label>{t("updateTitle")}<input name="password" type="password" dir="ltr" autoComplete="new-password" required minLength={8} aria-describedby="password-hint" /></label>
    <small className="sf-muted" id="password-hint">{t("passwordHint")}</small>
  </MutationForm>;
}
