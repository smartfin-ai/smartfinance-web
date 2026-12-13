"use client";

import { useTranslations } from "next-intl";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

interface InstallPromptEvent extends Event {
  prompt(): Promise<{ outcome: "accepted" | "dismissed" }>;
}

const InstallContext = createContext<{ prompt: InstallPromptEvent | null; clear: () => void }>({
  prompt: null, clear: () => undefined,
});

export function AppInstallProvider({ children }: { children: ReactNode }) {
  const [prompt, setPrompt] = useState<InstallPromptEvent | null>(null);
  useEffect(() => {
    function offerInstall(event: Event) {
      if (window.matchMedia("(display-mode: standalone)").matches) return;
      event.preventDefault();
      setPrompt(event as InstallPromptEvent);
    }
    function installed() { setPrompt(null); }
    window.addEventListener("beforeinstallprompt", offerInstall);
    window.addEventListener("appinstalled", installed);
    if ("serviceWorker" in navigator && window.isSecureContext) {
      void navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => undefined);
    }
    return () => {
      window.removeEventListener("beforeinstallprompt", offerInstall);
      window.removeEventListener("appinstalled", installed);
    };
  }, []);
  return <InstallContext value={{ prompt, clear: () => setPrompt(null) }}>{children}</InstallContext>;
}

export function InstallApp() {
  const t = useTranslations("install");
  const { prompt, clear } = useContext(InstallContext);
  if (!prompt) return null;
  return <button type="button" className="sf-button sf-button--ghost" onClick={() => {
    clear();
    void prompt.prompt().catch(() => undefined);
  }}><span aria-hidden="true">↓</span>{t("action")}</button>;
}
