import { type CookieOptions, createServerClient } from "@supabase/ssr";
import type { NextRequest, NextResponse } from "next/server";

import { env } from "@/lib/env";
import { cookieOptions } from "@/lib/supabase/cookies";

type CookieToSet = { name: string; value: string; options: CookieOptions };

/** Refreshes the auth cookies on every request so server components see a valid session. */
export async function refreshSession(request: NextRequest, response: NextResponse) {
  const supabase = createServerClient(env.supabaseUrl, env.supabaseAnonKey, {
    cookieOptions,
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: CookieToSet[]) {
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });
  await supabase.auth.getUser();
}
