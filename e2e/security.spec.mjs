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
