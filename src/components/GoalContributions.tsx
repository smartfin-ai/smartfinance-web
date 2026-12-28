"use client";

import type { Goal, GoalContribution } from "@smartfin-ai/sdk";
import { useFormatter, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { field, MutationForm } from "@/components/MutationForm";
import { OptionalLabel } from "@/components/OptionalLabel";
import { getBrowserApi } from "@/lib/api-client";

/** Contributions are read when the section is opened, and again whenever the saved amount changes. */
export function GoalContributions({ workspaceId, locale, goal, currency, timezone, today, canWrite }: {
  workspaceId: string; locale: string; goal: Goal; currency: string; timezone: string; today: string; canWrite: boolean;
}) {
  const t = useTranslations("planning");
  const common = useTranslations("p1");
  const format = useFormatter();
  const router = useRouter();
  const summary = useRef<HTMLElement>(null);
  const [open, setOpen] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [items, setItems] = useState<GoalContribution[]>();
  const [failed, setFailed] = useState(false);
  const { id: goalId, saved_amount: saved } = goal;

  useEffect(() => {
    if (!open) return;
    let current = true;
    getBrowserApi(locale).goals.listContributions(workspaceId, goalId).then(
      (result) => { if (current) { setItems(result); setFailed(false); } },
      () => { if (current) setFailed(true); },
    );
    return () => { current = false; };
  }, [open, attempt, saved, workspaceId, locale, goalId]);

  const money = (value: string) => format.number(Number(value), { style: "currency", currency });
  const day = (value: string) => format.dateTime(new Date(value), { dateStyle: "medium", timeZone: timezone });
  const changed = () => {
    setAttempt((value) => value + 1);
    router.refresh();
  };

  return <details className="sf-editor" onToggle={(event) => setOpen(event.currentTarget.open)}>
    <summary ref={summary}>{t("contributions")}<span className="sf-sr-only"> {goal.name}</span></summary>
    {canWrite && <MutationForm action={t("addContribution")} reset afterSave={changed} onSave={(data) => {
      const date = field(data, "date");
      return getBrowserApi(locale).goals.createContribution(workspaceId, goalId, {
        amount: field(data, "amount"),
        note: field(data, "note") || undefined,
        // Noon UTC stays on the chosen day in the workspace's time zone. Today's entries get the server time.
        contributed_at: date && date !== today ? `${date}T12:00:00Z` : undefined,
      });
    }}>
      <label>{common("amount")}<input name="amount" type="number" min="0.01" step="0.01" required /></label>
      <label>{common("date")}<input name="date" type="date" max={today} defaultValue={today} required /></label>
      <label><OptionalLabel>{common("note")}</OptionalLabel><input name="note" maxLength={200} /></label>
    </MutationForm>}
    {failed ? <div role="alert"><p className="sf-error">{common("loadError")}</p>
      <button className="sf-button sf-button--ghost" type="button" onClick={() => setAttempt((value) => value + 1)}>{common("retry")}</button>
    </div> : !items ? <p className="sf-muted" role="status">{common("loading")}</p>
      : !items.length ? <p className="sf-muted">{t("noContributions")}</p>
        : <ul className="sf-records">{items.map((item) => <li className="sf-member" key={item.id}>
          <div className="sf-record-heading">
            <div><strong><bdi>{money(item.amount)}</bdi></strong>
              <p className="sf-muted">{day(item.contributed_at)}{item.note && <> · <bdi>{item.note}</bdi></>}</p>
            </div>
            {canWrite && <MutationForm action={common("delete")}
              confirmation={t("deleteContribution", { amount: money(item.amount), date: day(item.contributed_at) })}
              onSave={() => getBrowserApi(locale).goals.deleteContribution(workspaceId, goalId, item.id)}
              afterSave={() => { summary.current?.focus(); changed(); }} />}
          </div>
        </li>)}</ul>}
  </details>;
}
