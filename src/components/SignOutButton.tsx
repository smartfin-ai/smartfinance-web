"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";

import { createClient } from "@/lib/supabase/client";

export function SignOutButton({ locale }: { locale: string }) {
  const t = useTranslations("auth");
  const router = useRouter();

  async function signOut() {
    await createClient().auth.signOut();
    router.replace(`/${locale}/login`);
    router.refresh();
  }

  return (
    <button type="button" className="sf-button sf-button--ghost" onClick={signOut}>
      {t("signOut")}
    </button>
  );
}
