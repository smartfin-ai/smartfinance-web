import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

export async function GET(_request: Request, { params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const language = locale === "en" ? "en" : "he";
  const client = await createClient();
  const { data: { user } } = await client.auth.getUser();
  redirect(`/${language}/${user ? "dashboard" : "login"}`);
}
