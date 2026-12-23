"use client";

import { useLayoutEffect, useRef } from "react";

/** Disabling a form while it submits drops keyboard focus. Put it back when the form is usable again. */
export function useFocusReturn(busy: boolean) {
  const previous = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    if (busy) {
      previous.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      return;
    }
    const target = previous.current;
    previous.current = null;
    if (target?.isConnected && (!document.activeElement || document.activeElement === document.body)) target.focus();
  }, [busy]);
}
