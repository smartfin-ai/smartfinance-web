import type { Metadata, Viewport } from "next";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { directionFor, routing } from "@/i18n/routing";
import { AccessibilityMenu } from "@/components/AccessibilityMenu";
import { AppInstallProvider } from "@/components/InstallApp";
import { SkipLink } from "@/components/SkipLink";

import "../globals.css";

export const viewport: Viewport = { themeColor: "#141738" };

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "app" });
  return { title: { default: `${t("name")} · ${t("tagline")}`, template: `%s · ${t("name")}` }, description: t("tagline"), icons: { apple: "/icons/app-192.png" } };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  return (
    <html lang={locale} dir={directionFor(locale)}>
      <body>
        <NextIntlClientProvider>
          <SkipLink />
          <AccessibilityMenu />
          <AppInstallProvider>{children}</AppInstallProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
