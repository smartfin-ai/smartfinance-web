import { useTranslations } from "next-intl";

import { Brand } from "@/components/Brand";
import { LocaleSwitcher } from "@/components/LocaleSwitcher";
import { SiteFooter } from "@/components/SiteFooter";
import { Link } from "@/i18n/routing";

export default function NotFound() {
  const t = useTranslations("p1");
  return <>
    <header className="sf-header sf-container">
      <Brand />
      <div className="sf-header-actions"><LocaleSwitcher /></div>
    </header>
    <main id="main-content" tabIndex={-1} className="sf-container sf-auth-flow">
      <section className="sf-card">
        <h1>{t("unavailable")}</h1>
        <p><Link href="/">{t("home")}</Link></p>
      </section>
    </main>
    <SiteFooter />
  </>;
}
