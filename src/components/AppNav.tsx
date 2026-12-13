"use client";

import type { Workspace } from "@smartfin-ai/sdk";
import { useTranslations } from "next-intl";

import { Link, usePathname, useRouter } from "@/i18n/routing";

type WorkspaceOption = Pick<Workspace, "id" | "name" | "role">;
const sections = ["dashboard", "accounts", "categories", "transactions"] as const;

export function WorkspaceSwitcher({ workspaces }: { workspaces: WorkspaceOption[] }) {
  const t = useTranslations("workspace");
  const pathname = usePathname();
  const router = useRouter();
  const [, scope, id, section] = pathname.split("/");
  const selected = scope === "w" ? workspaces.find((item) => item.id === id) : undefined;

  if (!workspaces.length) return null;
  return (
    <label className="sf-locale sf-workspace-select">
      <span className="sf-sr-only">{t("switcher")}</span>
      <select value={selected?.id ?? ""} onChange={(event) => {
        const next = workspaces.find((item) => item.id === event.target.value);
        if (!next) return;
        const destination = section === "profile" || (section === "settings" && next.role === "owner")
          ? section
          : sections.find((item) => item === section) ?? "dashboard";
        router.push(`/w/${next.id}/${destination}`);
      }}>
        {!selected && <option value="" disabled>{t("switcher")}</option>}
        {workspaces.map((workspace) => <option key={workspace.id} value={workspace.id}>{workspace.name}</option>)}
      </select>
    </label>
  );
}

export function AppNav({ workspaces }: { workspaces: WorkspaceOption[] }) {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const [, scope, id] = pathname.split("/");
  const selected = (scope === "w" && workspaces.find((item) => item.id === id)) || workspaces[0];
  const links = selected ? sections.map((section) => ({
    label: section,
    href: `/w/${selected.id}/${section}`,
  })) : [{ label: "dashboard" as const, href: "/dashboard" }];
  const profile = selected ? `/w/${selected.id}/profile` : "/profile";
  return (
    <nav className="sf-sidebar" aria-label={t("main")}>
      {links.map(({ href, label }) => (
        <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined}>{t(label)}</Link>
      ))}
      {selected?.role === "owner" && (
        <Link href={`/w/${selected.id}/settings`}
          aria-current={pathname === `/w/${selected.id}/settings` ? "page" : undefined}>{t("workspaceSettings")}</Link>
      )}
      <Link href={profile} aria-current={pathname === profile ? "page" : undefined}>{t("profile")}</Link>
    </nav>
  );
}
