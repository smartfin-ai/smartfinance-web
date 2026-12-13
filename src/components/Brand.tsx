import { Link } from "@/i18n/routing";
import { useTranslations } from "next-intl";

export function Brand() {
  const t = useTranslations("home");
  return (
    <Link className="sf-brand" href="/">
      <span className="sf-brand-mark" aria-hidden="true"><i /><i /><i /></span>
      <bdi>{t("brand")}</bdi>
    </Link>
  );
}
