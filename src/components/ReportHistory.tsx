"use client";

import type { GeneratedReport } from "@smartfin-ai/sdk";
import { useFormatter, useTranslations } from "next-intl";
import { useState } from "react";

import { getBrowserApi } from "@/lib/api-client";
import { reportFileUrl } from "@/lib/report-download";
import { useFocusReturn } from "@/lib/use-focus-return";

export function ReportHistory({ workspaceId, locale, timezone, reports }: {
  workspaceId: string; locale: string; timezone: string; reports: GeneratedReport[];
}) {
  const t = useTranslations("reports");
  const format = useFormatter();
  const [busy, setBusy] = useState("");
  const [failed, setFailed] = useState("");
  useFocusReturn(Boolean(busy));
  const date = (value: string, timeZone = "UTC") => format.dateTime(new Date(value), { dateStyle: "medium", timeZone });

  /** Links are valid for a few minutes, so each download asks for a new one. */
  async function download(report: GeneratedReport) {
    if (!report.job_id || busy) return;
    setBusy(report.id);
    setFailed("");
    try {
      const url = (await getBrowserApi(locale).jobs.get(workspaceId, report.job_id)).result?.download_url;
      if (url) window.location.assign(reportFileUrl(url));
      else setFailed(report.id);
    } catch {
      setFailed(report.id);
    } finally {
      setBusy("");
    }
  }

  return <section className="sf-card sf-panel" aria-labelledby="report-history">
    <h2 id="report-history">{t("history")}</h2>
    {!reports.length ? <p className="sf-empty">{t("noHistory")}</p> : <ul className="sf-records">{reports.map((report) => {
      const name = t(report.kind === "monthly_summary" ? "summary" : "transactions");
      const period = `${date(report.period_start)} – ${date(report.period_end)}`;
      return <li className="sf-member" key={report.id}>
        <div className="sf-record-heading">
          <div><strong>{name} · {t(report.format)}</strong>
            <p className="sf-muted"><bdi>{period}</bdi></p>
            <p className="sf-muted">{t("createdOn", { date: date(report.created_at, timezone) })}</p>
          </div>
          {report.job_status === "succeeded" ? <button className="sf-button sf-button--ghost" type="button"
            disabled={Boolean(busy)} onClick={() => download(report)}>
            {busy === report.id ? t("downloading") : t("download")}<span className="sf-sr-only"> {name} {period}</span>
          </button> : report.job_status && <span className="sf-muted">{t(`status.${report.job_status}`)}</span>}
        </div>
        {failed === report.id && <p className="sf-error" role="alert">{t("downloadError")}</p>}
      </li>;
    })}</ul>}
  </section>;
}
