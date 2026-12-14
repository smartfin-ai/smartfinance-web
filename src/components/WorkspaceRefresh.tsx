"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { createClient } from "@/lib/supabase/client";

const tables = ["transactions", "accounts", "budgets", "goals", "recurring_rules", "alerts", "job_runs", "workspace_members", "audit_logs"];

export function WorkspaceRefresh({ workspaceId }: { workspaceId: string }) {
  const router = useRouter();
  useEffect(() => {
    const client = createClient();
    let pending: ReturnType<typeof setTimeout> | undefined;
    const refresh = () => {
      if (pending) return;
      pending = setTimeout(() => {
        pending = undefined;
        router.refresh();
      }, 250);
    };
    const channel = client.channel(`workspace-refresh:${workspaceId}`);
    for (const table of tables) {
      const filter = { schema: "smartfinance", table, filter: `workspace_id=eq.${workspaceId}` };
      channel.on("postgres_changes", { ...filter, event: "INSERT" }, refresh);
      if (table !== "audit_logs") channel.on("postgres_changes", { ...filter, event: "UPDATE" }, refresh);
    }
    // The initial render just read the workspace. Catch up on later reconnects.
    let subscribed = false;
    channel.subscribe((status) => {
      if (status !== "SUBSCRIBED") return;
      if (subscribed) refresh();
      subscribed = true;
    });
    const refreshVisible = () => { if (document.visibilityState === "visible") refresh(); };
    const interval = setInterval(refreshVisible, 60_000);
    window.addEventListener("online", refresh);
    document.addEventListener("visibilitychange", refreshVisible);
    return () => {
      clearInterval(interval);
      clearTimeout(pending);
      window.removeEventListener("online", refresh);
      document.removeEventListener("visibilitychange", refreshVisible);
      void client.removeChannel(channel);
    };
  }, [router, workspaceId]);
  return null;
}
