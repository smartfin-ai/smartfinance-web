"use client";

import { createSmartFinanceClient, type SmartFinanceClient } from "@smartfinanceai/sdk";

import { env } from "@/lib/env";
import { createClient as createBrowserSupabase } from "@/lib/supabase/client";

let cached: SmartFinanceClient | undefined;

/** Browser-side API client (client components). */
export function getBrowserApi(locale: string): SmartFinanceClient {
  if (cached) return cached;
  const supabase = createBrowserSupabase();
  cached = createSmartFinanceClient({
    baseUrl: env.apiBaseUrl,
    headers: { "Accept-Language": locale },
    getAccessToken: async () => {
      const { data } = await supabase.auth.getSession();
      return data.session?.access_token ?? null;
    },
  });
  return cached;
}
