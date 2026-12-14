import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import ts from "typescript";

const source = await readFile(new URL("../src/lib/ledger.ts", import.meta.url), "utf8");
const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext } });
const { adjacentMonth, createTransactionAttempts, ledgerHref, ledgerQuery } = await import(
  `data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`
);

test("dashboard month navigation crosses years and stays within the date format", () => {
  assert.equal(adjacentMonth("2026-01", -1), "2025-12");
  assert.equal(adjacentMonth("2026-12", 1), "2027-01");
  assert.equal(adjacentMonth("0001-01", -1), undefined);
  assert.equal(adjacentMonth("9999-12", 1), undefined);
});

test("ledger filters validate inputs and preserve search when moving between pages", () => {
  const account = "5dd23c80-a39c-49ce-89ad-7e27c886efc9";
  const query = ledgerQuery({
    from: "2024-02-29",
    to: "2026-02-30",
    account_id: account,
    category_id: ["one", "two"],
    type: "transfer",
    tag: "  home  ",
    q: "  rent & utilities  ",
    cursor: "previous=",
  });
  assert.deepEqual(query, {
    from: "2024-02-29", to: undefined, account_id: account, category_id: undefined,
    type: "transfer", tag: "home", q: "rent & utilities", cursor: "previous=",
  });
  const path = "/w/id/transactions";
  const next = new URL(ledgerHref(path, query, "next=/+"), "https://example.invalid");
  assert.equal(next.searchParams.get("cursor"), "next=/+");
  assert.equal(next.searchParams.get("q"), "rent & utilities");
  assert.equal(next.searchParams.get("account_id"), account);
  assert.equal(next.searchParams.get("tag"), "home");
  assert.equal(new URL(ledgerHref(path, query), next).searchParams.has("cursor"), false);
  assert.equal(ledgerHref(path, ledgerQuery({ type: "invalid", account_id: "invalid", q: " " })), path);
});

test("create retry keeps the original key until that payload succeeds", () => {
  let nextKey = 0;
  const attempts = createTransactionAttempts(() => String(++nextKey));
  const body = { type: "expense", account_id: "a", amount: "42", value_date: "2026-02-10" };
  assert.equal(attempts.keyFor(body), "1");
  assert.equal(attempts.keyFor({ ...body, amount: "43" }), "2");
  assert.equal(attempts.keyFor({ ...body }), "1");
  attempts.complete(body);
  assert.equal(attempts.keyFor(body), "3");
});
