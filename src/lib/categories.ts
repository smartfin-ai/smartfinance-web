import type { SmartFinanceClient } from "@smartfin-ai/sdk";
import { getTranslations } from "next-intl/server";

/** Loads categories for display. System categories are stored as message keys, e.g. "categories.salary". */
export async function listCategories(api: SmartFinanceClient, workspaceId: string, locale: string) {
  const [categories, t] = await Promise.all([api.categories.list(workspaceId), getTranslations({ locale })]);
  return categories.map((category) => category.is_system && t.has(category.name)
    ? { ...category, name: t(category.name) } : category);
}
