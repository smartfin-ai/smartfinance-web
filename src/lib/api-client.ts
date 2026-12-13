"use client";

import { createSmartFinanceClient, type SmartFinanceClient } from "@smartfin-ai/sdk";

import { env } from "@/lib/env";
import { createClient as createBrowserSupabase } from "@/lib/supabase/client";

const clients = new Map<string, SmartFinanceClient>();

/** Browser-side API client (client components). */
export function getBrowserApi(locale: string): SmartFinanceClient {
  const cached = clients.get(locale);
  if (cached) return cached;
  const supabase = createBrowserSupabase();
  const client = createSmartFinanceClient({
    baseUrl: env.apiBaseUrl,
    headers: { "Accept-Language": locale },
    getAccessToken: async () => {
      const { data } = await supabase.auth.getSession();
      return data.session?.access_token ?? null;
    },
  });
  clients.set(locale, client);
  return client;
}
