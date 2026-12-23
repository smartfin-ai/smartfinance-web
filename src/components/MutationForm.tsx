"use client";

import { ApiError, NetworkError } from "@smartfin-ai/sdk";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent, type ReactNode } from "react";

import { useFocusReturn } from "@/lib/use-focus-return";

export function field(data: FormData, name: string) {
  return String(data.get(name) ?? "").trim();
}

/** An error whose message is already translated and meant for the person filling in the form. */
export class FormError extends Error {}

export function MutationForm({ children, action, onSave, afterSave, confirmation, reset = false }: {
  children?: ReactNode;
  action: string;
  onSave: (data: FormData) => Promise<unknown>;
  afterSave?: () => void;
  confirmation?: string;
  reset?: boolean;
}) {
  const t = useTranslations("p1");
  const errors = useTranslations("errors");
  const router = useRouter();
  const inFlight = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [stale, setStale] = useState(false);
  useFocusReturn(busy);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current || stale || (confirmation && !window.confirm(confirmation))) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    inFlight.current = true;
    setBusy(true);
    setSaved(false);
    setError("");
    try {
      await onSave(data);
      if (reset) form.reset();
      setSaved(true);
      if (afterSave) afterSave();
      else router.refresh();
    } catch (error) {
      if (error instanceof ApiError) {
        setStale(error.isVersionConflict);
        setError(error.isVersionConflict ? errors("version_conflict")
          : errors.has(error.code) ? errors(error.code)
            : t("apiError", { code: error.code }));
      } else {
        setError(error instanceof FormError ? error.message : error instanceof NetworkError ? errors("network") : t("saveError"));
      }
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  return (
    <form className="sf-form" onSubmit={submit} aria-busy={busy}>
      <fieldset className="sf-fields" disabled={busy || stale}>
        {children}
        <button type="submit">{busy ? t("saving") : action}</button>
      </fieldset>
      {error && <p className="sf-error" role="alert">{error}</p>}
      {stale && <button className="sf-button sf-button--ghost" type="button" onClick={() => router.refresh()}>
        {t("reload")}
      </button>}
      <div aria-live="polite">{saved && t("saved")}</div>
    </form>
  );
}
