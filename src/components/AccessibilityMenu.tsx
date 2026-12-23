"use client";

import { useTranslations } from "next-intl";
import { useLayoutEffect, useSyncExternalStore } from "react";

import { closeOnEscape } from "@/components/HeaderMenu";
import { Link } from "@/i18n/routing";
import { type DisplayToken, readDisplay, saveDisplay, subscribeDisplay } from "@/lib/display-preferences";

const sizes = ["", "large", "larger"] as const;
const toggles = ["contrast", "links", "spacing", "still"] as const;

export function AccessibilityMenu() {
  const t = useTranslations("accessibility.menu");
  const display = useSyncExternalStore(subscribeDisplay, readDisplay, () => "");
  const active = display.split(" ");
  const size = sizes.find((item) => item && active.includes(item)) ?? "";
  useLayoutEffect(() => {
    if (display) document.documentElement.dataset.display = display;
    else delete document.documentElement.dataset.display;
  }, [display]);

  function toggle(token: DisplayToken, on: boolean) {
    saveDisplay(on ? [...active, token] : active.filter((item) => item !== token));
  }

  return <section aria-label={t("title")}><details className="sf-display-menu" onKeyDown={closeOnEscape}>
    <summary>
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="4.5" r="2" /><path d="M4.5 8.5 12 10l7.5-1.5M12 10v4.5m0 0L8.5 21M12 14.5l3.5 6.5" /></svg>
      <span className="sf-sr-only">{t("title")}</span>
    </summary>
    <div className="sf-card sf-display-panel">
      <fieldset>
        <legend>{t("size")}</legend>
        {sizes.map((item) => <label key={item}>
          <input type="radio" name="sf-text-size" checked={size === item}
            onChange={() => saveDisplay([...active.filter((token) => token !== "large" && token !== "larger"), item])} />
          {t(`sizes.${item || "regular"}`)}
        </label>)}
      </fieldset>
      <fieldset>
        <legend>{t("display")}</legend>
        {toggles.map((item) => <label key={item}>
          <input type="checkbox" checked={active.includes(item)} onChange={(event) => toggle(item, event.target.checked)} />
          {t(`options.${item}`)}
        </label>)}
      </fieldset>
      <button type="button" className="sf-button sf-button--ghost" onClick={() => saveDisplay([])}>{t("reset")}</button>
      <Link href="/accessibility" onClick={(event) => {
        const menu = event.currentTarget.closest("details");
        if (menu) menu.open = false;
      }}>{t("statement")}</Link>
    </div>
  </details></section>;
}
