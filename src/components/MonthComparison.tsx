"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

type Period = { month: string; label: string; income: string; expense: string; net: string };

export function MonthComparison({ current, earlier, partial }: {
  current: Period; earlier: Period[]; partial: boolean;
}) {
  const t = useTranslations("dashboard");
  const label = useTranslations("home");
  const [month, setMonth] = useState("");
  const other = earlier.find((item) => item.month === month) ?? earlier[0];
  if (!other) return null;

  return (
    <details className="sf-comparison">
      <summary>{t("compare")}</summary>
      <label>
        {t("compareWith")}
        <select value={other.month} onChange={(event) => setMonth(event.target.value)}>
          {earlier.map((item) => <option key={item.month} value={item.month}>{item.label}</option>)}
        </select>
      </label>
      <div aria-live="polite" aria-atomic="true">
        <table className="sf-table">
          <thead>
            <tr><th scope="col">{t("month")}</th><th scope="col">{current.label}</th><th scope="col">{other.label}</th></tr>
          </thead>
          <tbody>
            {(["income", "expense", "net"] as const).map((key) =>
              <tr key={key}>
                <th scope="row">{label(key)}</th>
                <td><bdi>{current[key]}</bdi></td>
                <td><bdi>{other[key]}</bdi></td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {partial && <small className="sf-muted">{t("partial")}</small>}
    </details>
  );
}
