import type { ReactNode } from "react";

import { WorkspaceRefresh } from "@/components/WorkspaceRefresh";
import { workspaceContext, type WorkspaceParams } from "@/lib/workspaces";

export default async function WorkspaceLayout({ children, params }: { children: ReactNode; params: WorkspaceParams }) {
  const context = await workspaceContext(params);
  return <>
    {context && <WorkspaceRefresh key={context.workspace.id} workspaceId={context.workspace.id} />}
    {children}
  </>;
}
