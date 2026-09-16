import { createNavigation } from "next-intl/navigation";
import { defineRouting } from "next-intl/routing";

export const locales = ["he", "en"] as const;
export type Locale = (typeof locales)[number];

export const routing = defineRouting({
  locales,
  defaultLocale: "he",
  localePrefix: "always",
});

export function directionFor(locale: string): "rtl" | "ltr" {
  return locale === "he" ? "rtl" : "ltr";
}

export const { Link, redirect, usePathname, useRouter, getPathname } = createNavigation(routing);
