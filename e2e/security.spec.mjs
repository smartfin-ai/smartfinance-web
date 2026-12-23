import { createHash } from "node:crypto";

import { expect, test } from "@playwright/test";

function watch(page) {
  const violations = [];
  page.on("console", (message) => {
    if (/Content Security Policy|Refused to/i.test(message.text())) violations.push(message.text());
  });
  return violations;
}

test("pages send security headers and run without policy violations", async ({ page, request }) => {
  const violations = watch(page);
  const nonces = new Set();
  for (const path of ["/he", "/en/demo", "/he/login", "/en/login"]) {
    const headers = (await page.goto(path)).headers();
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["strict-transport-security"]).toContain("max-age=");
    const policy = headers["content-security-policy"];
    expect(policy).toContain("frame-ancestors 'none'");
    expect(policy).toContain("ws://127.0.0.1:54329");
    if (path.endsWith("/login")) {
      expect(policy).not.toMatch(/script-src[^;]*unsafe-inline/);
      nonces.add(policy.match(/'nonce-([^']+)'/)[1]);
    }
    await page.waitForLoadState("networkidle");
  }
  expect(nonces.size).toBe(2);
  expect(violations).toEqual([]);
  const sw = await request.get("/sw.js");
  expect(sw.headers()["x-content-type-options"]).toBe("nosniff");
});

test("an injected inline script does not run on private pages", async ({ page }) => {
  await page.goto("/en/login");
  await page.evaluate(() => {
    const script = document.createElement("script");
    script.textContent = "window.injected = true";
    document.body.append(script);
  });
  expect(await page.evaluate(() => window.injected)).toBeUndefined();
});

test("signed-in pages work under the policy and the session cookie is secure", async ({ page, context }) => {
  const violations = watch(page);
  await page.goto("/en/login");
  await page.locator("#email").fill("test@example.invalid");
  await page.locator("#password").fill("fixture-only");
  await page.locator("button[type=submit]").click();
  await expect(page.locator(".sf-balance-number")).toContainText("1,000");
  await page.reload();
  await expect(page.locator(".sf-balance-number")).toContainText("1,000");
  const session = (await context.cookies()).filter(({ name }) => name.includes("auth-token"));
  expect(session.length).toBeGreaterThan(0);
  expect(session.every(({ secure }) => secure)).toBe(true);
  expect(violations).toEqual([]);
});

test("a leaked password is refused at sign-up and when changing the password", async ({ page, request }) => {
  const hash = createHash("sha1").update("leaked-sample").digest("hex").toUpperCase();
  const prefixes = [];
  await page.route("**/api/password-range/*", (route) => {
    prefixes.push(route.request().url().split("/").pop());
    return route.fulfill({ contentType: "text/plain", body: `${"0".repeat(35)}:0\r\n${hash.slice(5)}:12` });
  });
  let signups = 0;
  await page.route("**/auth/v1/signup*", (route) => {
    signups++;
    return route.fulfill({ json: { id: "new-user", email: "new@example.invalid" } });
  });
  await page.goto("/en/login");
  await page.locator(".sf-auth-links button").first().click();
  await page.locator("#email").fill("new@example.invalid");
  await page.locator("#password").fill("leaked-sample");
  await page.locator("input[name=privacy]").check();
  await page.locator("button[type=submit]").click();
  await expect(page.locator("form [role=alert]")).toContainText("data leak");
  expect(signups).toBe(0);
  expect(prefixes).toEqual([hash.slice(0, 5)]);
  await page.locator("#password").fill("another-sample");
  await page.locator("button[type=submit]").click();
  await expect(page.locator("form [role=status]")).not.toBeEmpty();
  expect(signups).toBe(1);

  await page.goto("/he/login");
  await page.locator("#email").fill("test@example.invalid");
  await page.locator("#password").fill("fixture-only");
  await page.locator("button[type=submit]").click();
  await expect(page.locator(".sf-balance-number")).toBeVisible();
  await page.goto("/he/update-password");
  await page.locator("input[name=password]").fill("leaked-sample");
  await page.locator("form.sf-form button[type=submit]").click();
  await expect(page.locator("form [role=alert]")).toContainText("דליפת מידע");
  expect((await request.get("/api/password-range/abc")).status()).toBe(400);
});

test("a deployment's own address leads to the main address, where sign-in can return", async ({ request }) => {
  const open = (host, path) => request.get(path, { headers: { host }, maxRedirects: 0 });
  for (const host of ["smartfinance-abc123xyz-nisan-sinai-projects.vercel.app",
    "smartfinance-web-nisan-sinai-projects.vercel.app"]) {
    const response = await open(host, "/he/login?next=%2Fhe%2Fdashboard");
    expect(response.status()).toBe(307);
    const target = new URL(response.headers().location);
    expect(target.origin + target.pathname).toBe("https://smartfinance-web.vercel.app/he/login");
    expect(target.searchParams.get("next")).toBe("/he/dashboard");
  }
  for (const host of ["smartfinance-web.vercel.app", "127.0.0.1:3730"]) {
    expect((await open(host, "/he/login")).status()).toBe(200);
  }
});
