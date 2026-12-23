// Display choices from the accessibility menu, kept in this browser as space-separated tokens.
// The same string is set as <html data-display>, where globals.css reads it.
export const displayTokens = ["large", "larger", "contrast", "links", "spacing", "still"] as const;
export type DisplayToken = (typeof displayTokens)[number];

const storageKey = "sf-display";
const listeners = new Set<() => void>();
let current: string | undefined;

function clean(value: string | null) {
  const tokens = (value ?? "").split(" ");
  return displayTokens.filter((token) => tokens.includes(token)).join(" ");
}

export function readDisplay() {
  if (current === undefined) {
    try {
      current = clean(window.localStorage.getItem(storageKey));
    } catch {
      current = ""; // Storage is blocked. Choices last until the page is reloaded.
    }
  }
  return current;
}

export function saveDisplay(tokens: string[]) {
  current = clean(tokens.join(" "));
  try {
    if (current) window.localStorage.setItem(storageKey, current);
    else window.localStorage.removeItem(storageKey);
  } catch {
    // The choice still applies to the open page.
  }
  listeners.forEach((notify) => notify());
}

export function subscribeDisplay(notify: () => void) {
  const otherTab = (event: StorageEvent) => {
    if (event.key !== storageKey && event.key !== null) return;
    current = undefined;
    notify();
  };
  listeners.add(notify);
  window.addEventListener("storage", otherTab);
  return () => {
    listeners.delete(notify);
    window.removeEventListener("storage", otherTab);
  };
}
