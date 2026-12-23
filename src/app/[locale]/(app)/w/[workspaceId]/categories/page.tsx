import { getTranslations } from "next-intl/server";

import { CategoryForm } from "@/components/CategoryForm";
import { LoadError } from "@/components/PageState";
import { createServerApi } from "@/lib/api";
import { listCategories } from "@/lib/categories";
import { pageTitle } from "@/lib/page-title";
import { readApi } from "@/lib/read-api";
import { workspaceContext, type WorkspaceParams } from "@/lib/workspaces";

export const generateMetadata = pageTitle("nav", "categories");

export default async function CategoriesPage({ params }: { params: WorkspaceParams }) {
  const [context, t, nav] = await Promise.all([
    workspaceContext(params), getTranslations("p1"), getTranslations("nav"),
  ]);
  if (!context) return <LoadError />;
  const { locale, workspace, canWrite } = context;
  const result = await readApi(async () => listCategories(await createServerApi(locale), workspace.id, locale));
  return <>
    <h1>{nav("categories")}</h1>
    {canWrite && <details className="sf-card sf-panel sf-editor">
      <summary>{t("createCategory")}</summary>
      <CategoryForm key={workspace.id} locale={locale} workspaceId={workspace.id} />
    </details>}
    {!result.ok ? <LoadError /> : (["income", "expense"] as const).map((kind) => {
      const categories = result.data.filter((item) => item.kind === kind);
      return <section key={kind} className="sf-stack">
        <h2>{t(kind)}</h2>
        {categories.length === 0 ? <p className="sf-empty">{t("noCategories")}</p> :
          <ul className="sf-records">
            {categories.map((category) => <li key={category.id} className="sf-card sf-panel">
              <bdi>{category.name}</bdi>
              {category.is_system && <span className="sf-muted"> · {t("systemCategory")}</span>}
              {canWrite && !category.is_system && <details className="sf-editor">
                <summary>{t("edit")}<span className="sf-sr-only"> {category.name}</span></summary>
                <CategoryForm locale={locale} workspaceId={workspace.id} category={category} />
              </details>}
            </li>)}
          </ul>}
      </section>;
    })}
  </>;
}
