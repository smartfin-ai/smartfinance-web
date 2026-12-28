// Test-only HTTP stand-ins for Supabase Auth and the SDK endpoints used in this flow.
import { createServer } from "node:http";

const user = { id: "test-user", email: "test@example.invalid", app_metadata: {}, user_metadata: { privacy_version: "2026-12-23" } };
// Has an account but never recorded consent, like a first Google sign-in. Each sign-in starts over.
const newcomer = { ...user, id: "new-user", email: "newcomer@example.invalid", user_metadata: {} };
const workspace = { id: "test-space", name: "Test space", timezone: "UTC", role: "owner", base_currency: "ILS" };
const account = { id: "test-account", name: "Test bank", type: "bank", archived: false, currency: "ILS", balance: "1000", version: 1 };
const categories = [
  { id: "groceries", name: "categories.groceries", kind: "expense", is_system: true },
  { id: "pets", name: "Pets", kind: "expense", is_system: false },
];
const entries = [];
const goal = { id: "trip", name: "Family trip", target_amount: "1000", saved_amount: "100", target_date: "2027-12-01", version: 1 };
const contributions = [];
const invites = [];
const reports = [
  { id: "r1", job_id: "job-1", job_status: "succeeded", kind: "transactions", format: "pdf", period_start: "2026-12-01", period_end: "2026-12-31", file_name: "a.pdf", created_at: "2026-12-20T10:00:00Z" },
  { id: "r2", job_id: "job-2", job_status: "succeeded", kind: "monthly_summary", format: "csv", period_start: "2026-11-01", period_end: "2026-11-30", file_name: "b.csv", created_at: "2026-12-01T10:00:00Z" },
];
let forecastGate;
let release;
const counts = { auth: 0, forecasts: 0, categories: 0 };

createServer(async (req, res) => {
  const { pathname, searchParams } = new URL(req.url, "http://127.0.0.1");
  res.setHeader("Access-Control-Allow-Origin", "http://127.0.0.1:3730");
  res.setHeader("Access-Control-Allow-Headers", req.headers["access-control-request-headers"] || "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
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
  if (pathname === "/test/report.pdf") {
    // Like the real storage: a file only when the link asks for one.
    if (searchParams.has("download")) res.setHeader("Content-Disposition", "attachment; filename=report.pdf");
    return send({});
  }
  if (pathname === "/auth/v1/token") {
    entries.length = contributions.length = invites.length = 0;
    goal.saved_amount = "100";
    let body = "";
    for await (const chunk of req) body += chunk;
    const isNew = body.includes(newcomer.email);
    if (isNew) newcomer.user_metadata = {};
    return send({ user: isNew ? newcomer : user, access_token: isNew ? "local-new-token" : "local-test-token", refresh_token: "local-test-refresh",
      token_type: "bearer", expires_in: 3600 });
  }
  const isNew = req.headers.authorization === "Bearer local-new-token";
  if (!isNew && req.headers.authorization !== "Bearer local-test-token") return send({}, 401);
  if (pathname === "/auth/v1/user") {
    counts.auth++;
    if (isNew && req.method === "PUT") {
      let body = "";
      for await (const chunk of req) body += chunk;
      Object.assign(newcomer.user_metadata, JSON.parse(body).data);
    }
    return send(isNew ? newcomer : user);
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
  if (endpoint === "goals") return send({ items: [{
    goal, progress_ratio: String(goal.saved_amount / 1000), remaining_amount: String(1000 - goal.saved_amount), required_per_month: "75", required_per_day: "3",
    days_left: 300, achieved: false, on_track: null,
  }] });
  if (endpoint.startsWith("goals/")) {
    const [, , list, id] = endpoint.split("/");
    if (!list) return send({ code: "validation_error", message: "saved amount is below recorded contributions" }, 422);
    if (req.method === "POST") {
      let body = "";
      for await (const chunk of req) body += chunk;
      const item = { note: null, contributed_at: new Date().toISOString(), ...JSON.parse(body), id: String(contributions.length + 1) };
      contributions.unshift(item);
      goal.saved_amount = String(Number(goal.saved_amount) + Number(item.amount));
      return send(item, 201);
    }
    if (req.method === "DELETE") {
      const [item] = contributions.splice(contributions.findIndex((entry) => entry.id === id), 1);
      goal.saved_amount = String(goal.saved_amount - item.amount);
      res.statusCode = 204;
      return res.end();
    }
    return send({ items: contributions });
  }
  if (endpoint === "reports") return send({ items: reports });
  if (endpoint === "jobs/job-1") return send({ id: "job-1", status: "succeeded", result: { download_url: "http://127.0.0.1:54329/test/report.pdf?token=fixture" } });
  if (endpoint === "members" || endpoint.startsWith("invites")) {
    if (req.method === "POST") {
      let body = "";
      for await (const chunk of req) body += chunk;
      const { email, role, locale } = JSON.parse(body);
      if (invites.some((item) => item.email === email)) return send({ code: "conflict", message: "already invited" }, 409);
      const token = "fixture-invitation-token-1";
      invites.push({ id: "i1", email, role, expires_at: "2027-01-05T10:00:00Z", created_at: "2026-12-29T10:00:00Z" });
      return send({ user_id: "i1", email, role, status: "invited", invite_token: token, invite_url: `http://127.0.0.1:3730/${locale}/invite/${token}`, expires_at: "2027-01-05T10:00:00Z" }, 201);
    }
    if (req.method === "DELETE") {
      invites.length = 0;
      res.statusCode = 204;
      return res.end();
    }
    return send({ items: endpoint === "invites" ? invites : [{ user_id: user.id, email: user.email, display_name: "Test", role: "owner", status: "active" },
      ...invites.map((item) => ({ user_id: item.id, email: item.email, display_name: null, role: item.role, status: "invited" }))] });
  }
  if (["budgets", "recurring-rules", "alerts"].includes(endpoint)) return send({ items: [] });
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
