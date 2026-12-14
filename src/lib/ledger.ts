import type { operations, TransactionCreate } from "@smartfin-ai/sdk";

type SearchParams = Record<string, string | string[] | undefined>;
type LedgerQuery = NonNullable<operations["listTransactions"]["parameters"]["query"]>;
export const transactionTypes = ["income", "expense", "transfer"] as const;
export const earliestDashboardMonth = "0001-06";

export function monthParam(value: string | string[] | undefined) {
  if (typeof value === "string" && /^(?!0000)\d{4}-(0[1-9]|1[0-2])$/.test(value)) return value;
}

export function monthRange(month: string) {
  const end = new Date(`${month}-01T00:00:00Z`);
  end.setUTCMonth(end.getUTCMonth() + 1, 0);
  return { from: `${month}-01`, to: end.toISOString().slice(0, 10) };
}

export function adjacentMonth(month: string, offset: -1 | 1) {
  const date = new Date(`${month}-01T00:00:00Z`);
  date.setUTCMonth(date.getUTCMonth() + offset);
  if (date.getUTCFullYear() >= 1 && date.getUTCFullYear() <= 9999) {
    return date.toISOString().slice(0, 7);
  }
}

export function todayIn(timeZone: string) {
  return new Intl.DateTimeFormat("sv-SE", { timeZone }).format(new Date());
}

function dateParam(value: string | undefined) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000")) return;
  const date = new Date(value);
  if (Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value) return value;
}

function idParam(value: string | undefined) {
  if (value && /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(value)) return value;
}

export function ledgerQuery(params: SearchParams): LedgerQuery {
  const single = (key: string) => {
    const value = params[key];
    return typeof value === "string" ? value.trim() || undefined : undefined;
  };
  return {
    from: dateParam(single("from")),
    to: dateParam(single("to")),
    account_id: idParam(single("account_id")),
    category_id: idParam(single("category_id")),
    type: transactionTypes.find((type) => type === single("type")),
    tag: single("tag"),
    q: single("q"),
    cursor: single("cursor"),
  };
}

export function ledgerHref(path: string, filters: LedgerQuery, cursor?: string) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries({ ...filters, cursor })) {
    if (value !== undefined) params.set(key, String(value));
  }
  const query = params.toString();
  return query ? `${path}?${query}` : path;
}

export function createTransactionAttempts(makeKey = () => crypto.randomUUID()) {
  const pending = new Map<string, string>();
  // The form constructs the request fields in a stable order.
  const fingerprint = (body: TransactionCreate) => JSON.stringify(body);
  return {
    keyFor(body: TransactionCreate) {
      const payload = fingerprint(body);
      const existing = pending.get(payload);
      if (existing) return existing;
      const key = makeKey();
      pending.set(payload, key);
      return key;
    },
    complete(body: TransactionCreate) {
      pending.delete(fingerprint(body));
    },
  };
}
