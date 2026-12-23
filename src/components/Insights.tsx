import type { Insight } from "@smartfin-ai/sdk";
import { getFormatter, getTranslations } from "next-intl/server";

import { Link } from "@/i18n/routing";

const sourceRoutes = {
  tx: "transactions",
  budget: "planning",
  rule: "recurring",
  goal: "planning",
} as const;

export async function InsightList({ items, workspaceId, currency, categories }: {
  items?: Insight[];
  workspaceId?: string;
  currency: string;
  categories?: Record<string, string>;
}) {
  const [t, messages, format] = await Promise.all([getTranslations("dashboard"), getTranslations(), getFormatter()]);
  if (!items) return <p className="sf-empty">{t("dataUnavailable")}</p>;
  if (!items.length) return <p className="sf-empty">{t("noInsights")}</p>;
  return <ul className="sf-insights">
    {items.map((item, index) => {
      const params = Object.fromEntries(Object.entries(item.params).map(([key, value]) => {
        if (key === "category_id") return [key, categories?.[value] ?? t(value ? "unspecifiedCategory" : "monthlyBudget")];
        if (key === "date" || key.endsWith("_date")) {
          const date = new Date(value);
          if (Number.isFinite(date.getTime())) return [key, format.dateTime(date, { dateStyle: "medium", timeZone: "UTC" })];
        }
        if (["amount", "balance", "spent", "limit", "projected", "previous", "current", "required_per_month", "remaining"].includes(key)
          && value && Number.isFinite(Number(value))) {
          return [key, format.number(Number(value), { style: "currency", currency })];
        }
        return [key, value];
      }));
      return <li className={`sf-insight sf-insight--${item.severity}`} key={`${item.type}-${item.sources.join("-")}-${index}`}>
        <span aria-hidden="true">✧</span>
        <div>
          {item.severity !== "info" && <strong>{t(`severity.${item.severity}`)}</strong>}
          <p>{messages.has(item.message_key) ? messages(item.message_key, params) : t("insightsTitle")}</p>
          {workspaceId && <div className="sf-insight-sources">{[...new Set(item.sources)].map((source) => {
            const [type, id] = source.split(":");
            if (!type || !id || !Object.hasOwn(sourceRoutes, type)) return null;
            const key = type as keyof typeof sourceRoutes;
            const base = `/w/${workspaceId}/${sourceRoutes[key]}`;
            const href = key === "tx" ? `${base}/${encodeURIComponent(id)}` : `${base}#${encodeURIComponent(id)}`;
            return <Link key={source} href={href}>{t(`source.${key}`)}</Link>;
          })}</div>}
        </div>
      </li>;
    })}
  </ul>;
}
