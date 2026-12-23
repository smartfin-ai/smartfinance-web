"use client";

import type { Workspace } from "@smartfin-ai/sdk";
import { useTranslations } from "next-intl";

import { closeOnEscape } from "@/components/HeaderMenu";
import { Link, usePathname, useRouter } from "@/i18n/routing";

type WorkspaceOption = Pick<Workspace, "id" | "name" | "role">;
const sections = [
  "dashboard", "transactions", "accounts", "categories", "planning", "recurring", "reports", "copilot", "alerts", "activity",
] as const;
const icons = {
  dashboard: "◫", transactions: "⇄", accounts: "▤", categories: "◇", planning: "◎",
  recurring: "↻", reports: "▥", copilot: "✦", alerts: "⌁", activity: "◷",
};
const mobileSections = new Set<string>(["dashboard", "transactions", "planning"]);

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
      <select title={t("switchHint")} value={selected?.id ?? ""} onChange={(event) => {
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
  const links: { label: keyof typeof icons | "workspaceSettings" | "profile"; href: string; mark: string }[] = selected ? sections.map((section) => ({
    label: section,
    href: `/w/${selected.id}/${section}`,
    mark: icons[section],
  })) : [{ label: "dashboard", href: "/dashboard", mark: icons.dashboard }];
  if (selected?.role === "owner") links.push({ label: "workspaceSettings", href: `/w/${selected.id}/settings`, mark: "⚙" });
  links.push({ label: "profile", href: selected ? `/w/${selected.id}/profile` : "/profile", mark: "◉" });
  const current = (href: string) => pathname === href ? "page" : pathname.startsWith(`${href}/`) ? "location" : undefined;
  return (
    <nav className="sf-sidebar" aria-label={t("main")}>
      {links.map(({ href, label, mark }) => (
        <Link key={href} href={href} aria-current={current(href)} className={mobileSections.has(label) ? "sf-mobile-primary" : "sf-desktop-link"}>
          <span aria-hidden="true">{mark}</span>{t(label)}
        </Link>
      ))}
      <details className="sf-mobile-menu" key={pathname} onKeyDown={closeOnEscape}>
        <summary><span aria-hidden="true">☰</span>{t("more")}</summary>
        <div className="sf-card sf-mobile-menu-panel">
          {links.filter(({ label }) => !mobileSections.has(label)).map(({ href, label, mark }) =>
            <Link key={href} href={href} aria-current={current(href)} onClick={(event) => {
              const menu = event.currentTarget.closest("details");
              if (menu) menu.open = false;
            }}><span aria-hidden="true">{mark}</span>{t(label)}</Link>)}
        </div>
      </details>
    </nav>
  );
}
