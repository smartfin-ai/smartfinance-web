"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

import { getBrowserApi } from "@/lib/api-client";
import { collectPersonalData } from "@/lib/data-export";

const requests = ["access", "correct", "delete", "withdraw"] as const;

export function PrivacyControls({ locale, accountEmail }: { locale: string; accountEmail: string }) {
  const t = useTranslations("privacy");
  const [status, setStatus] = useState<"idle" | "busy" | "done" | "failed">("idle");
  const contact = t("controller.email");

  async function download() {
    setStatus("busy");
    try {
      const data = await collectPersonalData(getBrowserApi(locale));
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = `smartfinance-data-${data.exported_at.slice(0, 10)}.json`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      setStatus("done");
    } catch {
      setStatus("failed");
    }
  }

  return <div className="sf-stack sf-privacy-controls">
    <h3>{t("profile.exportTitle")}</h3>
    <p>{t("profile.exportCopy")}</p>
    <div className="sf-actions">
      <button type="button" className="sf-button sf-button--ghost" onClick={download} disabled={status === "busy"}>
        {t(status === "busy" ? "profile.exporting" : "profile.export")}
      </button>
    </div>
    <p role="status">{status === "done" && t("profile.exported")}</p>
    {status === "failed" && <p className="sf-error" role="alert">{t("profile.exportFailed")}</p>}
    <h3>{t("profile.requestTitle")}</h3>
    <p>{t("profile.requestCopy")} <a href={`mailto:${contact}`}><bdi>{contact}</bdi></a></p>
    <ul>{requests.map((key) => {
      const subject = encodeURIComponent(t(`profile.requests.${key}`));
      const body = encodeURIComponent(t("profile.requestBody", { email: accountEmail }));
      return <li key={key}><a href={`mailto:${contact}?subject=${subject}&body=${body}`}>{t(`profile.requests.${key}`)}</a></li>;
    })}</ul>
  </div>;
}
