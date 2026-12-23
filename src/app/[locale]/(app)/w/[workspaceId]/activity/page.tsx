import { getFormatter, getTranslations } from "next-intl/server";

import { LoadError } from "@/components/PageState";
import { Link } from "@/i18n/routing";
import { createServerApi } from "@/lib/api";
import { pageTitle } from "@/lib/page-title";
import { readApi } from "@/lib/read-api";
import { workspaceContext, type WorkspaceParams } from "@/lib/workspaces";

export const generateMetadata = pageTitle("nav", "activity");

export default async function ActivityPage({ params, searchParams }: {
  params: WorkspaceParams; searchParams: Promise<{ cursor?: string | string[] }>;
}) {
  const [context, query, t, nav, common, format] = await Promise.all([
    workspaceContext(params), searchParams, getTranslations("activity"), getTranslations("nav"), getTranslations("p1"), getFormatter(),
  ]);
  if (!context) return <LoadError />;
  const { workspace, locale } = context;
  const cursor = typeof query.cursor === "string" ? query.cursor : undefined;
  const result = await readApi(async () => (await createServerApi(locale)).activity.list(workspace.id, { cursor }));
  const path = `/w/${workspace.id}/activity`;
  return <>
    <header className="sf-page-head"><h1>{nav("activity")}</h1><p className="sf-muted">{t("subtitle")}</p></header>
    {!result.ok ? <LoadError /> : <>
      {!result.data.items.length ? <p className="sf-empty">{t("empty")}</p> : <ul className="sf-records">
        {result.data.items.map((event) => {
          const [entity, action] = event.action.split(".");
          return <li key={event.id} className="sf-card sf-record-heading">
            <div><strong>{t.has(`entities.${entity}`) && t.has(`actions.${action}`)
              ? t("entry", { entity: t(`entities.${entity}`), action: t(`actions.${action}`) }) : t("operation")}</strong>
            <p className="sf-muted"><bdi>{event.actor_email || t("system")}</bdi></p></div>
            <time dateTime={event.created_at} className="sf-muted">{format.dateTime(new Date(event.created_at), {
              dateStyle: "medium", timeStyle: "short", timeZone: workspace.timezone,
            })}</time>
          </li>;
        })}
      </ul>}
      {(cursor || result.data.next_cursor) && <nav className="sf-actions" aria-label={nav("activity")}>
        {cursor && <Link href={path} className="sf-button sf-button--ghost">{common("firstPage")}</Link>}
        {result.data.next_cursor && <Link href={`${path}?cursor=${encodeURIComponent(result.data.next_cursor)}`} className="sf-button">{common("nextPage")}</Link>}
      </nav>}
    </>}
  </>;
}
