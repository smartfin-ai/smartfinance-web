"use client";

import type { Account, Job, ReportRequest, TransactionPage } from "@smartfin-ai/sdk";
import { useFormatter, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { field } from "@/components/MutationForm";
import { getBrowserApi } from "@/lib/api-client";
import { reportFileUrl } from "@/lib/report-download";
import { useFocusReturn } from "@/lib/use-focus-return";

export function ReportsForm({ workspaceId, locale, currency, timezone, workspaceName, accounts, today }: {
  workspaceId: string; locale: "he" | "en"; currency: string; timezone: string; workspaceName: string; accounts: Account[]; today: string;
}) {
  const t = useTranslations("reports");
  const common = useTranslations("p1");
  const format = useFormatter();
  const router = useRouter();
  const [preview, setPreview] = useState<{ request: ReportRequest; page: TransactionPage }>();
  const [kind, setKind] = useState<ReportRequest["kind"]>("transactions");
  const [job, setJob] = useState<Job>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pending = useRef<AbortController | null>(null);
  useFocusReturn(busy);
  useEffect(() => () => { pending.current?.abort(); }, []);
  const api = () => getBrowserApi(locale);
  const money = (value: string) => format.number(Number(value), { style: "currency", currency });

  async function showPreview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const start = field(fields, "start");
    const end = field(fields, "end");
    if (start > end) { setError(t("invalidRange")); return; }
    const accountId = kind === "transactions" ? field(fields, "account") || undefined : undefined;
    const request = { start, end, kind, locale, format: field(fields, "format") as ReportRequest["format"], account_id: accountId };
    setBusy(true);
    setError("");
    setJob(undefined);
    setPreview(undefined);
    try {
      const page = await api().transactions.list(workspaceId, { from: start, to: end, account_id: accountId, limit: 5 });
      setPreview({ request, page });
    } catch {
      setError(t("previewError"));
    } finally {
      setBusy(false);
    }
  }

  async function generate() {
    if (!preview || busy) return;
    const controller = new AbortController();
    pending.current = controller;
    setBusy(true);
    setError("");
    try {
      const queued = await api().reports.request(workspaceId, preview.request);
      if (controller.signal.aborted) return;
      setJob(queued);
      const result = await api().jobs.waitFor(workspaceId, queued.id, { signal: controller.signal });
      if (controller.signal.aborted) return;
      setJob(result);
      router.refresh();
    } catch {
      if (!controller.signal.aborted) setError(t("generateError"));
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  return <div className="sf-feature-grid">
    <section className="sf-card sf-panel">
      <h2>{t("new")}</h2>
      <form className="sf-form" onSubmit={showPreview} onChange={() => { setPreview(undefined); setJob(undefined); setError(""); }}>
        <fieldset className="sf-fields" disabled={busy}>
          <label>{t("kind")}<select name="kind" value={kind} onChange={(event) => setKind(event.target.value as ReportRequest["kind"])}>
            <option value="transactions">{t("transactions")}</option><option value="monthly_summary">{t("summary")}</option>
          </select></label>
          <label>{common("from")}<input name="start" type="date" defaultValue={`${today.slice(0, 7)}-01`} required /></label>
          <label>{common("to")}<input name="end" type="date" defaultValue={today} required /></label>
          {kind === "transactions" && <label>{common("sourceAccount")}<select name="account">
            <option value="">{common("all")}</option>{accounts.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </select></label>}
          <label>{t("format")}<select name="format">
            <option value="csv">{t("csv")}</option><option value="xlsx">{t("xlsx")}</option><option value="pdf">{t("pdf")}</option>
          </select></label>
          <button type="submit">{t("preview")}</button>
        </fieldset>
      </form>
    </section>
    <section className="sf-card sf-panel" aria-busy={busy}>
      <h2>{t("preview")}</h2>
      {error && <p className="sf-error" role="alert">{error}</p>}
      {!preview ? <p className="sf-empty">{busy ? common("loading") : t("previewEmpty")}</p> : <>
        <p><bdi>{workspaceName}</bdi> · <bdi>{currency}</bdi> · <bdi>{timezone}</bdi></p>
        <p className="sf-muted"><bdi>{preview.request.start}</bdi> — <bdi>{preview.request.end}</bdi></p>
        {preview.page.totals && <dl className="sf-forecast-totals">
          {(["income", "expense", "net"] as const).map((key) => <div key={key}>
            <dt>{common(key)}</dt><dd><bdi>{money(preview.page.totals![key])}</bdi></dd>
          </div>)}
        </dl>}
        {preview.request.kind === "transactions" && <ul className="sf-commitments">
          {preview.page.items.map((item) => <li key={item.id}>
            <bdi>{item.description || common(item.type)}</bdi><bdi>{money(item.amount)}</bdi>
          </li>)}
        </ul>}
        <div className="sf-actions">
          <button type="button" className="sf-button" onClick={generate} disabled={busy}>{t("generate")}</button>
          {job?.result?.download_url && <a className="sf-button sf-button--ghost" href={reportFileUrl(job.result.download_url)} rel="noreferrer">{t("download")}</a>}
        </div>
      </>}
      <div role="status">{!preview ? "" : busy ? t("preparing") : job ? t(`status.${job.status}`) : t("previewReady")}</div>
    </section>
  </div>;
}
