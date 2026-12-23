"use client";

import { useTranslations } from "next-intl";

import { MutationForm } from "@/components/MutationForm";
import { Link } from "@/i18n/routing";
import { privacyConsent } from "@/lib/privacy";
import { createClient } from "@/lib/supabase/client";

export function PrivacyConsentForm() {
  const t = useTranslations("privacy");
  return <MutationForm action={t("gate.action")} onSave={async () => {
    const { error } = await createClient().auth.updateUser({ data: privacyConsent() });
    if (error) throw error;
  }}>
    <label className="sf-consent">
      <input name="privacy" type="checkbox" required />
      <span>{t.rich("notice.consent", {
        // Opens in a new tab so that this step is not lost.
        link: (chunks) => <Link href="/privacy" target="_blank">{chunks}</Link>,
      })}</span>
    </label>
  </MutationForm>;
}
