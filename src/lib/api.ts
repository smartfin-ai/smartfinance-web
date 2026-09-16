import { createSmartFinanceClient, type SmartFinanceClient } from "@smartfinanceai/sdk";

import { env } from "@/lib/env";
import { createClient as createServerSupabase } from "@/lib/supabase/server";

/** Server-side API client: reads the Supabase session from cookies and forwards the JWT. */
export async function createServerApi(locale: string): Promise<SmartFinanceClient> {
  const supabase = await createServerSupabase();
  return createSmartFinanceClient({
    baseUrl: env.apiBaseUrl,
    headers: { "Accept-Language": locale },
    getAccessToken: async () => {
      const { data } = await supabase.auth.getSession();
      return data.session?.access_token ?? null;
    },
  });
}
