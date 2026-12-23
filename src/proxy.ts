import createIntlMiddleware from "next-intl/middleware";
import type { NextRequest } from "next/server";

import { routing } from "@/i18n/routing";
import { refreshSession } from "@/lib/supabase/middleware";

const intl = createIntlMiddleware(routing);

export default async function proxy(request: NextRequest) {
  const response = intl(request);
  // Public pages do not read session data. Keep locale negotiation for every page.
  const publicPage = /^\/(?:he|en)(?:\/(?:demo|accessibility))?\/?$/.test(request.nextUrl.pathname);
  if (!publicPage && !response.headers.has("location") && request.cookies.getAll().length) {
    await refreshSession(request, response);
  }
  return response;
}

export const config = {
  matcher: ["/((?!api|_next|_vercel|auth/callback|.*\\..*).*)"],
};
