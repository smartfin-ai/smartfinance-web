import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

/** Builds a page's generateMetadata. The locale layout appends the app name. */
export function pageTitle(namespace: string, key: string) {
  return async ({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> => {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace });
    return { title: t(key) };
  };
}
