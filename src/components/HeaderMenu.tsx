"use client";

import type { KeyboardEvent, ReactNode } from "react";

import { usePathname } from "@/i18n/routing";

export function closeOnEscape(event: KeyboardEvent<HTMLDetailsElement>) {
  if (event.key !== "Escape" || !event.currentTarget.open) return;
  event.preventDefault();
  event.currentTarget.open = false;
  event.currentTarget.querySelector("summary")?.focus();
}

export function HeaderMenu({ kind, label, children }: { kind: "user" | "workspace"; label: string; children: ReactNode }) {
  const pathname = usePathname();
  return <details key={pathname} className={`sf-account sf-account--${kind}`} name="workspace-header"
    onKeyDown={closeOnEscape}
    onClick={(event) => {
      if (event.target instanceof Element && event.target.closest("a")) event.currentTarget.open = false;
    }}>
    <summary>{kind === "user" && <span className="sf-avatar" aria-hidden="true" />}{label}</summary>
    <div className="sf-card sf-account-panel">{children}</div>
  </details>;
}
