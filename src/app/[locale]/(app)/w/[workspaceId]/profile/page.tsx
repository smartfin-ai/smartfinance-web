import { LoadError } from "@/components/PageState";
import { pageTitle } from "@/lib/page-title";
import { workspaceContext, type WorkspaceParams } from "@/lib/workspaces";

import ProfilePage from "../../../profile/page";

export const generateMetadata = pageTitle("nav", "profile");

export default async function WorkspaceProfile({ params }: { params: WorkspaceParams }) {
  const context = await workspaceContext(params);
  if (!context) return <LoadError />;
  return <ProfilePage params={params} />;
}
