import { useTranslations } from "next-intl";

/** First focusable element of a page. The page's <main> needs id="main-content" and tabIndex={-1}. */
export function SkipLink() {
  const t = useTranslations("nav");
  return <a className="sf-skip" href="#main-content">{t("skip")}</a>;
}
