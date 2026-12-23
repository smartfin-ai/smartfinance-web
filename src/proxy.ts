import createIntlMiddleware from "next-intl/middleware";
import { NextRequest } from "next/server";

import { routing } from "@/i18n/routing";
import { contentSecurityPolicy, needsNonce } from "@/lib/csp";
import { env } from "@/lib/env";
import { refreshSession } from "@/lib/supabase/middleware";

const intl = createIntlMiddleware(routing);

export default async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const policy = contentSecurityPolicy({
    nonce: needsNonce(pathname) ? btoa(crypto.randomUUID()) : undefined,
    apiUrl: env.apiBaseUrl,
    supabaseUrl: env.supabaseUrl,
    development: process.env.NODE_ENV === "development",
  });
  // Next reads the nonce from the request header and adds it to the scripts it renders.
  const headers = new Headers(request.headers);
  headers.set("Content-Security-Policy", policy);
  const response = intl(new NextRequest(request, { headers }));
  response.headers.set("Content-Security-Policy", policy);

  // Public pages do not read session data. Keep locale negotiation for every page.
  const publicPage = /^\/(?:he|en)(?:\/(?:demo|accessibility))?\/?$/.test(pathname);
  if (!publicPage && !response.headers.has("location") && request.cookies.getAll().length) {
    await refreshSession(request, response);
  }
  return response;
}

export const config = {
  matcher: ["/((?!api|_next|_vercel|auth/callback|.*\\..*).*)"],
};
