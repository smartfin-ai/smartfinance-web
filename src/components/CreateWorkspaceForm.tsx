"use client";

import { ApiError } from "@smartfinanceai/sdk";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";

import { getBrowserApi } from "@/lib/api-client";

export function CreateWorkspaceForm({ locale }: { locale: string }) {
  const t = useTranslations("workspace");
  const router = useRouter();
  const [name, setName] = useState("");
  const [type, setType] = useState<"personal" | "family">("personal");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await getBrowserApi(locale).workspaces.create({ name, type, base_currency: "ILS" });
      router.refresh();
    } catch (e) {
      setError(e instanceof ApiError ? t("apiError", { code: e.code }) : t("genericError"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="sf-form" onSubmit={submit} aria-busy={busy}>
      <label htmlFor="ws-name">{t("name")}</label>
      <input id="ws-name" required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
      <label htmlFor="ws-type">{t("type")}</label>
      <select id="ws-type" value={type} onChange={(e) => setType(e.target.value as "personal" | "family")}>
        <option value="personal">{t("typePersonal")}</option>
        <option value="family">{t("typeFamily")}</option>
      </select>
      <button type="submit" disabled={busy}>
        {t("create")}
      </button>
      {error && (
        <p role="alert" className="sf-error">
          {error}
        </p>
      )}
    </form>
  );
}
