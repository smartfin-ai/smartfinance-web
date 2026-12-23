"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { type FormEvent, type ReactNode, useRef, useState } from "react";

import { Link } from "@/i18n/routing";
import { isLeakedPassword } from "@/lib/leaked-password";
import { privacyVersion } from "@/lib/privacy";
import { useFocusReturn } from "@/lib/use-focus-return";

const loadAuth = () => import("@/lib/supabase/client");

type Mode = "signin" | "signup" | "reset";

export function LoginForm({ locale, next, callbackFailed }: { locale: string; next: string; callbackFailed?: boolean }) {
  const t = useTranslations("auth");
  const privacy = useTranslations("privacy");
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(callbackFailed ? t("callbackError") : null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [visible, setVisible] = useState(false);
  const consent = useRef<HTMLInputElement>(null);
  // Opens in a new tab so that the details already typed in the form are kept.
  const policyLink = (chunks: ReactNode) => <Link href="/privacy" target="_blank">{chunks}</Link>;
  const heading = useRef<HTMLHeadingElement>(null);
  useFocusReturn(busy);

  function switchMode(nextMode: Mode) {
    setMode(nextMode);
    setPassword("");
    setVisible(false);
    setError(null);
    setNotice(null);
    heading.current?.focus();
  }

  const callbackUrl = (destination: string) =>
    `${window.location.origin}/auth/callback?${new URLSearchParams({ next: destination })}`;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const { createClient } = await loadAuth();
      const supabase = createClient();
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.replace(next);
      } else if (mode === "signup") {
        if (await isLeakedPassword(password)) {
          setError(t("leakedPassword"));
          return;
        }
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: callbackUrl(next), data: { locale, privacy_version: privacyVersion } },
        });
        if (error) throw error;
        if (data.session) router.replace(next);
        else setNotice(t("checkEmail"));
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: callbackUrl(`/${locale}/update-password`),
        });
        if (error) throw error;
        setNotice(t("resetSent"));
      }
    } catch {
      setError(t(mode === "signin" ? "signinError" : "genericError"));
    } finally {
      setBusy(false);
    }
  }

  async function google() {
    if (mode === "signup" && !consent.current?.reportValidity()) return;
    setBusy(true);
    setError(null);
    try {
      const { createClient } = await loadAuth();
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: callbackUrl(next) },
      });
      if (error) throw error;
    } catch {
      setError(t("genericError"));
      setBusy(false);
    }
  }

  return (
    <form className="sf-form" onSubmit={submit} aria-busy={busy}
      onFocus={() => { void loadAuth().catch(() => undefined); }}>
      <h1 id="login-title" ref={heading} tabIndex={-1}>{t(`${mode}Title`)}</h1>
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
          <div className="sf-password-label">
            <label htmlFor="password">{t("password")}</label>
            <button type="button" className="sf-text-button" aria-controls="password"
              onClick={() => setVisible(!visible)}>{t(visible ? "hidePassword" : "showPassword")}</button>
          </div>
          <input
            id="password"
            type={visible ? "text" : "password"}
            dir="ltr"
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
            required
            minLength={mode === "signup" ? 8 : undefined}
            aria-describedby={mode === "signup" ? "password-hint" : undefined}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {mode === "signup" && <small className="sf-muted" id="password-hint">{t("passwordHint")}</small>}
        </>
      )}
      {mode === "signup" && (
        <div className="sf-privacy-notice">
          <p>{privacy("notice.summary")}</p>
          <p>{privacy("notice.controller", { name: privacy("controller.name"), email: privacy("controller.email") })}</p>
          <label className="sf-consent">
            <input ref={consent} name="privacy" type="checkbox" required />
            <span>{privacy.rich("notice.consent", { link: policyLink })}</span>
          </label>
        </div>
      )}
      {mode === "signin" && <p className="sf-privacy-notice"><span>{privacy.rich("notice.signin", { link: policyLink })}</span></p>}
      <button type="submit" disabled={busy}>
        {t(`${mode}Action`)}
      </button>
      {error && (
        <p role="alert" className="sf-error">
          {error}
        </p>
      )}
      <div role="status">{notice}</div>
      <div className="sf-auth-links">
        {mode === "signin" ? (
          <>
            <button type="button" className="sf-text-button" disabled={busy} onClick={() => switchMode("signup")}>
              {t("toSignup")}
            </button>{" "}
            <button type="button" className="sf-text-button" disabled={busy} onClick={() => switchMode("reset")}>
              {t("toReset")}
            </button>
          </>
        ) : (
          <button type="button" className="sf-text-button" disabled={busy} onClick={() => switchMode("signin")}>
            {t("toSignin")}
          </button>
        )}
      </div>
    </form>
  );
}
