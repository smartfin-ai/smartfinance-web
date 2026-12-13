import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request, { params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const language = locale === "en" ? "en" : "he";
  const client = await createClient();
  const { data: { user } } = await client.auth.getUser();
  return NextResponse.redirect(new URL(`/${language}/${user ? "dashboard" : "login"}`, request.url));
}
