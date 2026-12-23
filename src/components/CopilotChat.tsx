"use client";

import { ApiError, type CopilotChatResponse } from "@smartfin-ai/sdk";
import { useTranslations } from "next-intl";
import { useRef, useState, type FormEvent } from "react";

import { Link } from "@/i18n/routing";
import { getBrowserApi } from "@/lib/api-client";
import { useFocusReturn } from "@/lib/use-focus-return";

const tools = {
  get_month_summary: "dashboard", compare_periods: "dashboard", get_budget_status: "planning", run_cashflow_forecast: "copilot#cashflow",
} as const;

const starterQuestions = ["balance", "spending", "budget", "goals", "recurring", "forecast"] as const;

export function CopilotChat({ workspaceId, locale }: { workspaceId: string; locale: "he" | "en" }) {
  const t = useTranslations("copilot");
  const errors = useTranslations("errors");
  const [history, setHistory] = useState<{ question: string; response: CopilotChatResponse }[]>([]);
  const [question, setQuestion] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);
  useFocusReturn(busy);
  const questionField = useRef<HTMLTextAreaElement>(null);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const prompt = question.trim();
    if (inFlight.current || !prompt) return;
    setError("");
    inFlight.current = true;
    setBusy(true);
    const messages = history.slice(-7).map((entry) => ({ role: "user" as const, content: entry.question }));
    try {
      const response = await getBrowserApi(locale).copilot.chat(workspaceId, {
        messages: [...messages, { role: "user", content: prompt }], locale,
      });
      setHistory((previous) => [...previous, { question: prompt, response }]);
      setQuestion("");
    } catch (error) {
      setError(error instanceof ApiError && errors.has(error.code) ? errors(error.code) : t("unavailable"));
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  return <>
    {!history.length && <div className="sf-copilot-starters" role="group" aria-label={t("examples")}>
      {starterQuestions.map((key) => <button
        className="sf-button sf-button--ghost"
        disabled={busy}
        key={key}
        type="button"
        onClick={() => { setQuestion(t(`prompts.${key}`)); questionField.current?.focus(); }}
      >{t(`prompts.${key}`)}</button>)}
    </div>}
    <div className="sf-chat-log" role="log" aria-label={t("history")}>
      {!history.length && <p className="sf-empty">{t("start")}</p>}
      {history.map(({ question: prompt, response }, index) => <div className="sf-chat-turn" key={index}>
        <p className="sf-chat-question" dir="auto">{prompt}</p>
        <div className="sf-chat-answer">
          <p dir="auto">{response.message.content}</p>
          {!!response.tool_calls.length && <div className="sf-insight-sources">
            {[...new Set(response.tool_calls.map((tool) => tool.name))].map((name) =>
              <Link key={name} href={`/w/${workspaceId}/${tools[name]}`}>{t(`tools.${name}`)}</Link>)}
          </div>}
        </div>
      </div>)}
    </div>
    <form className="sf-form" aria-busy={busy} onSubmit={send}>
      <label htmlFor="copilot-question">{t("question")}</label>
      <textarea ref={questionField} id="copilot-question" dir="auto" required maxLength={2000} value={question}
        onChange={(event) => setQuestion(event.target.value)} disabled={busy} />
      <div className="sf-actions">
        <button type="submit" disabled={busy || !question.trim()}>{busy ? t("working") : t("send")}</button>
        {!!history.length && <button type="button" className="sf-button sf-button--ghost" disabled={busy}
          onClick={() => { setHistory([]); setQuestion(""); setError(""); }}>{t("clear")}</button>}
      </div>
      {error && <p className="sf-error" role="alert">{error}</p>}
    </form>
    <p className="sf-muted sf-disclaimer">{t("disclaimer")}</p>
  </>;
}
