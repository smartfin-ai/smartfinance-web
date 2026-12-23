import { createBrowserClient } from "@supabase/ssr";

import { env } from "@/lib/env";
import { cookieOptions } from "@/lib/supabase/cookies";

export function createClient() {
  return createBrowserClient(env.supabaseUrl, env.supabaseAnonKey, { cookieOptions });
}
