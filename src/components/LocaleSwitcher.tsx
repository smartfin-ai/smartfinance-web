"use client";

import { useLocale, useTranslations } from "next-intl";

import { locales, usePathname, useRouter } from "@/i18n/routing";

export function LocaleSwitcher({ persist = false }: { persist?: boolean }) {
  const t = useTranslations("locale");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();

  return (
    <label className="sf-locale">
      <span className="sf-sr-only">{t("label")}</span>
      <select
        title={t("switchHint")}
        value={locale}
        onChange={async (event) => {
          const next = event.target.value === "en" ? "en" : "he";
          const url = new URL(window.location.href);
          const destination = url.searchParams.get("next");
          if (destination?.startsWith(`/${locale}/`)) {
            url.searchParams.set("next", `/${next}${destination.slice(locale.length + 1)}`);
          }
          if (persist) {
            await import("@/lib/api-client")
              .then(({ getBrowserApi }) => getBrowserApi(locale).me.update({ locale: next }))
              .catch(() => undefined);
          }
          router.replace(`${pathname}${url.search}${url.hash}`, { locale: next, scroll: false });
        }}
      >
        {locales.map((code) => (
          <option key={code} value={code} lang={code}>
            {t(code)}
          </option>
        ))}
      </select>
    </label>
  );
}
