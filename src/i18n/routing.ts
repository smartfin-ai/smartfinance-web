import { createNavigation } from "next-intl/navigation";
import { createElement, type ComponentProps } from "react";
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

const { Link: LocalizedLink, redirect, usePathname, useRouter, getPathname } = createNavigation(routing);

export { redirect, usePathname, useRouter, getPathname };

// Most links target dynamic, authenticated pages. Prefetching every transaction,
// month and menu item on sight triggers a burst of session checks in the proxy.
export function Link(props: ComponentProps<typeof LocalizedLink>) {
  return createElement(LocalizedLink, { prefetch: false, ...props });
}
