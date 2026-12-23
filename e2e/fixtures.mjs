// Test-only HTTP stand-ins for Supabase Auth and the SDK endpoints used in this flow.
import { createServer } from "node:http";

const user = { id: "test-user", email: "test@example.invalid", app_metadata: {}, user_metadata: {} };
const workspace = { id: "test-space", name: "Test space", timezone: "UTC", role: "owner", base_currency: "ILS" };
const account = { id: "test-account", name: "Test bank", type: "bank", archived: false, currency: "ILS", balance: "1000", version: 1 };
const categories = [
  { id: "groceries", name: "categories.groceries", kind: "expense", is_system: true },
  { id: "pets", name: "Pets", kind: "expense", is_system: false },
];
const entries = [];
let forecastGate;
let release;
const counts = { auth: 0, forecasts: 0, categories: 0 };

createServer(async (req, res) => {
  const { pathname, searchParams } = new URL(req.url, "http://127.0.0.1");
  res.setHeader("Access-Control-Allow-Origin", "http://127.0.0.1:3730");
  res.setHeader("Access-Control-Allow-Headers", req.headers["access-control-request-headers"] || "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.setHeader("Content-Type", "application/json");
  const send = (data, status = 200) => {
    res.statusCode = status;
    res.end(JSON.stringify(data));
  };
  if (req.method === "OPTIONS" || pathname === "/ready") return send({});
  if (pathname === "/test/hold-forecast" && req.method === "POST") {
    counts.auth = counts.forecasts = counts.categories = 0;
    forecastGate = new Promise((resolve) => { release = resolve; });
    return send({});
  }
  if (pathname === "/test/release-forecast" && req.method === "POST") {
    release?.();
    forecastGate = undefined;
    return send({});
  }
  if (pathname === "/test/counts") return send(counts);
  if (pathname === "/auth/v1/token") {
    entries.length = 0;
    return send({ user, access_token: "local-test-token", refresh_token: "local-test-refresh",
      token_type: "bearer", expires_in: 3600 });
  }
  if (req.headers.authorization !== "Bearer local-test-token") return send({}, 401);
  if (pathname === "/auth/v1/user") {
    counts.auth++;
    return send(user);
  }
  if (pathname === "/auth/v1/logout") return send({});
  if (pathname === "/v1/me") return send({ user_id: user.id, email: user.email, display_name: "Test", locale: "en", workspaces: [] });
  if (pathname === "/v1/workspaces") return send({ items: [workspace] });
  const endpoint = pathname.replace("/v1/workspaces/test-space/", "");
  if (endpoint === "dashboard/summary") return send({
    period_start: "2026-12-01", period_end: "2026-12-31", as_of: "2026-12-14", currency: "ILS",
    balance_total: "1000", income: "0", expense: "0", net: "0", savings_rate: null, budget: null,
    accounts: [{ account_id: account.id, name: account.name, type: "bank", balance: "1000" }],
    trends: [], upcoming_commitments: [],
  });
  if (endpoint === "accounts") return send({ items: [account] });
  if (endpoint === "categories") counts.categories++;
  if (endpoint === "categories") return send({ items: categories });
  if (endpoint === "insights") return send({ items: [] });
  if (["budgets", "goals", "recurring-rules", "alerts"].includes(endpoint)) return send({ items: [] });
  if (endpoint === "activity") {
    // Two pages, with another member's action on the first one.
    return searchParams.get("cursor")
      ? send({ items: [{ id: "a2", actor_id: user.id, action: "goal.created" }], next_cursor: null })
      : send({ items: [{ id: "a1", actor_id: "someone-else", actor_email: "other@example.invalid", action: "goal.created" }], next_cursor: "next" });
  }
  if (endpoint === "forecast") {
    counts.forecasts++;
    await forecastGate;
    return send({}, 503);
  }
  if (endpoint === "transactions") {
    if (req.method === "GET") return send({ items: entries });
    if (req.method === "POST" && req.headers["idempotency-key"]) {
      let body = "";
      for await (const chunk of req) body += chunk;
      const item = { ...JSON.parse(body), id: String(entries.length + 1), version: 1 };
      entries.push(item);
      return send(item, 201);
    }
  }
  send({}, 404);
}).listen(54329, "127.0.0.1");
