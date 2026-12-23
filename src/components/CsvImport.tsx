"use client";

import { ApiError, type Account, type Schemas } from "@smartfin-ai/sdk";
import { useFormatter, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { field } from "@/components/MutationForm";
import { getBrowserApi } from "@/lib/api-client";
import { useFocusReturn } from "@/lib/use-focus-return";

const pageSize = 40;
const columns = ["date", "amount", "description", "category"] as const;
const rowErrors: Record<string, string> = { "invalid date": "invalidDate", "invalid amount": "invalidAmount", "amount is zero": "zeroAmount" };

export function CsvImport({ workspaceId, locale, accounts, currency, open }: {
  workspaceId: string; locale: string; accounts: Account[]; currency: string; open?: boolean;
}) {
  const t = useTranslations("csvImport");
  const common = useTranslations("p1");
  const errors = useTranslations("errors");
  const format = useFormatter();
  const router = useRouter();
  const [preview, setPreview] = useState<Schemas["ImportPreview"]>();
  const [page, setPage] = useState(0);
  const [skipped, setSkipped] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const pending = useRef<AbortController | null>(null);
  useFocusReturn(busy);
  useEffect(() => () => { pending.current?.abort(); }, []);
  const api = () => getBrowserApi(locale);

  function resetPreview() {
    setPreview(undefined);
    setPage(0);
    setSkipped([]);
    setError("");
    setMessage("");
  }

  function showError(error: unknown) {
    setError(error instanceof ApiError && errors.has(error.code) ? errors(error.code) : t("failed"));
  }

  async function prepare(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const fields = new FormData(event.currentTarget);
    const file = fields.get("file");
    if (!(file instanceof File) || file.size === 0 || file.size > 5 * 1024 * 1024) { setError(t("invalidFile")); return; }
    const account_id = field(fields, "account_id");
    const mapping = JSON.stringify(Object.fromEntries(columns.flatMap((key) => {
      const header = field(fields, key);
      return header ? [[key, header]] : [];
    })));
    const data = new FormData();
    data.set("file", file);
    data.set("account_id", account_id);
    data.set("mapping", mapping);
    resetPreview();
    setBusy(true);
    try {
      const response = await api().raw.POST("/v1/workspaces/{workspaceId}/transactions/import", {
        params: { path: { workspaceId } }, body: { file: file.name, account_id, mapping },
        bodySerializer: () => data,
      });
      if (!response.data) throw new ApiError(response.response.status, response.error, response.response.statusText);
      setPreview(response.data);
    } catch (error) {
      showError(error);
    } finally {
      setBusy(false);
    }
  }

  async function commit() {
    if (!preview || busy) return;
    const controller = new AbortController();
    pending.current = controller;
    setBusy(true);
    setError("");
    setMessage(t("importing"));
    try {
      const response = await api().raw.POST("/v1/workspaces/{workspaceId}/transactions/import/{previewId}/commit", {
        params: { path: { workspaceId, previewId: preview.preview_id } }, body: { skip_row_numbers: skipped },
      });
      if (!response.data) throw new ApiError(response.response.status, response.error, response.response.statusText);
      if (controller.signal.aborted) return;
      const result = await api().jobs.waitFor(workspaceId, response.data.id, { signal: controller.signal });
      if (controller.signal.aborted) return;
      setMessage("");
      if (result.status === "failed") { setError(t("failed")); return; }
      setPreview(undefined);
      setMessage(t("imported", { count: result.result?.created_count ?? 0 }));
      router.refresh();
    } catch (error) {
      if (!controller.signal.aborted) {
        showError(error);
        setMessage("");
      }
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  return <details className="sf-card sf-editor" id="csv-import" open={open}>
    <summary>{t("title")}</summary>
    <form className="sf-form" onChange={resetPreview} onSubmit={prepare} aria-busy={busy}>
      <fieldset className="sf-fields" disabled={busy}>
        <label>{common("sourceAccount")}<select name="account_id" required>
          <option value="">{common("chooseAccount")}</option>
          {accounts.filter((account) => !account.archived).map(({ id, name }) => <option value={id} key={id}>{name}</option>)}
        </select></label>
        <label>{t("file")}<input name="file" type="file" accept=".csv,text/csv" required /></label>
        <p className="sf-muted">{t("formatHint")}</p>
        <details><summary>{t("mapping")}</summary>
          <div className="sf-fields">{columns.map((key) => <label key={key}>{t(`columns.${key}`)}<input name={key} placeholder={key} /></label>)}</div>
        </details>
        <button type="submit">{t("preview")}</button>
      </fieldset>
    </form>
    {error && <p className="sf-error" role="alert">{error}</p>}
    <div role="status">{message || (preview && t("counts", preview.counts))}</div>
    {preview && <section className="sf-stack" aria-label={t("preview")}>
      <div className="sf-table-scroll" tabIndex={0} role="region" aria-label={t("preview")}>
        <table className="sf-table"><thead><tr>
          <th scope="col">{t("row")}</th><th scope="col">{t("statusLabel")}</th><th scope="col">{common("date")}</th>
          <th scope="col">{common("amount")}</th><th scope="col">{common("description")}</th><th scope="col">{t("include")}</th>
        </tr></thead><tbody>
          {preview.rows.slice(page * pageSize, (page + 1) * pageSize).map((row) => <tr key={row.row_number}>
            <td>{row.row_number}</td><td>{t(`status.${row.status}`)}
              {row.errors?.map((key) => <span className="sf-row-error" key={key}>{t(`rowErrors.${rowErrors[key] ?? "generic"}`)}</span>)}</td>
            <td><bdi>{row.transaction?.value_date}</bdi></td>
            <td><bdi>{row.transaction ? format.number(Number(row.transaction.amount), { style: "currency", currency }) : ""}</bdi></td>
            <td><bdi>{row.transaction?.description}</bdi></td>
            <td>{row.status === "ok" && <input type="checkbox" aria-label={t("includeRow", { row: row.row_number })}
              disabled={busy} checked={!skipped.includes(row.row_number)} onChange={(event) => {
                const { checked } = event.target;
                setSkipped((previous) => checked ? previous.filter((item) => item !== row.row_number) : [...previous, row.row_number]);
              }} />}</td>
          </tr>)}
        </tbody></table>
      </div>
      <div className="sf-actions">
        {page > 0 && <button type="button" className="sf-button sf-button--ghost" onClick={() => setPage(page - 1)}>{t("previous")}</button>}
        {(page + 1) * pageSize < preview.rows.length && <button type="button" className="sf-button sf-button--ghost" onClick={() => setPage(page + 1)}>{common("nextPage")}</button>}
        <button type="button" className="sf-button" disabled={busy || skipped.length === preview.counts.ok} onClick={commit}>
          {t("commit", { count: preview.counts.ok - skipped.length })}
        </button>
      </div>
    </section>}
  </details>;
}
