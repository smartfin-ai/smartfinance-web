import { NextResponse } from "next/server";

import { authReturn } from "@/lib/auth-return";
import { createClient } from "@/lib/supabase/server";

/** OAuth / magic-link callback: exchanges the code for a session cookie, then redirects. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const safeNext = authReturn("he", url.searchParams.get("next"), true);
  const locale = safeNext.startsWith("/en/") ? "en" : "he";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(safeNext, url.origin));
  }
  const login = new URL(`/${locale}/login`, url.origin);
  login.searchParams.set("error", "auth");
  login.searchParams.set("next", authReturn(locale, safeNext));
  return NextResponse.redirect(login);
}
