import { cache } from "react";
import { notFound } from "next/navigation";

import { createServerApi } from "@/lib/api";
import { readApi } from "@/lib/read-api";

export type WorkspaceParams = Promise<{ locale: string; workspaceId: string }>;

export const listWorkspaces = cache((locale: string) =>
  readApi(async () => (await createServerApi(locale)).workspaces.list()),
);

export async function workspaceContext(params: WorkspaceParams) {
  const { locale, workspaceId } = await params;
  const result = await listWorkspaces(locale);
  if (!result.ok) return null;
  const workspace = result.data.find((item) => item.id === workspaceId);
  if (!workspace) notFound();
  return { locale, workspace, canWrite: workspace.role !== "viewer" };
}
