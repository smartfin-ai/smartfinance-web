"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";

import { createClient } from "@/lib/supabase/client";

type Mode = "signin" | "signup" | "reset";

export function LoginForm({ locale }: { locale: string }) {
  const t = useTranslations("auth");
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const callbackUrl = () => `${window.location.origin}/auth/callback?next=/${locale}/dashboard`;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    const supabase = createClient();
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.replace(`/${locale}/dashboard`);
      } else if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: callbackUrl(), data: { locale } },
        });
        if (error) throw error;
        setNotice(t("checkEmail"));
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/auth/callback?next=/${locale}/dashboard`,
        });
        if (error) throw error;
        setNotice(t("resetSent"));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : t("genericError"));
    } finally {
      setBusy(false);
    }
  }

  async function google() {
    setBusy(true);
    setError(null);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: callbackUrl() },
    });
    if (error) {
      setError(error.message);
      setBusy(false);
    }
  }

  return (
    <form className="sf-form" onSubmit={submit} aria-busy={busy}>
      <h1 id="login-title">{t(`${mode}Title`)}</h1>
      {mode !== "reset" && (
        <button type="button" className="sf-button sf-button--ghost" onClick={google} disabled={busy}>
          <span className="sf-google-mark" aria-hidden="true">G</span>{t("google")}
        </button>
      )}
      {mode !== "reset" && <div className="sf-divider">{t("emailOption")}</div>}
      <label htmlFor="email">{t("email")}</label>
      <input
        id="email"
        type="email"
        dir="ltr"
        autoComplete="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      {mode !== "reset" && (
        <>
          <label htmlFor="password">{t("password")}</label>
          <input
            id="password"
            type="password"
            dir="ltr"
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </>
      )}
      <button type="submit" disabled={busy}>
        {t(`${mode}Action`)}
      </button>
      {error && (
        <p role="alert" className="sf-error">
          {error}
        </p>
      )}
      {notice && <p role="status">{notice}</p>}
      <div className="sf-auth-links">
        {mode === "signin" ? (
          <>
            <button type="button" className="sf-text-button" onClick={() => setMode("signup")}>
              {t("toSignup")}
            </button>{" "}
            <button type="button" className="sf-text-button" onClick={() => setMode("reset")}>
              {t("toReset")}
            </button>
          </>
        ) : (
          <button type="button" className="sf-text-button" onClick={() => setMode("signin")}>
            {t("toSignin")}
          </button>
        )}
      </div>
    </form>
  );
}
