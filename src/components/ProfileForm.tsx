"use client";

import type { Me } from "@smartfin-ai/sdk";
import { useTranslations } from "next-intl";

import { MutationForm, field } from "@/components/MutationForm";
import { OptionalLabel } from "@/components/OptionalLabel";
import { locales, usePathname, useRouter, type Locale } from "@/i18n/routing";
import { getBrowserApi } from "@/lib/api-client";

export function ProfileForm({ locale, profile }: { locale: string; profile: Pick<Me, "display_name" | "locale"> }) {
  const t = useTranslations("p1");
  const language = useTranslations("locale");
  const router = useRouter();
  const pathname = usePathname();
  return (
    <MutationForm action={t("save")} onSave={async (data) => {
      const saved = await getBrowserApi(locale).me.update({
        display_name: field(data, "name"),
        locale: field(data, "locale") as Locale,
      });
      if (saved.locale !== locale) router.replace(pathname, { locale: saved.locale });
    }}>
      <label><OptionalLabel>{t("displayName")}</OptionalLabel><input name="name" autoComplete="name" defaultValue={profile.display_name ?? ""} maxLength={80} /></label>
      <label>{t("preferredLocale")}
        <select name="locale" defaultValue={profile.locale}>
          {locales.map((item) => <option key={item} value={item} lang={item}>{language(item)}</option>)}
        </select>
      </label>
    </MutationForm>
  );
}
