import { readFile } from "node:fs/promises";

import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

async function fits(page) {
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  for (const table of await page.locator(".sf-trend-details[open] .sf-table-scroll").all()) {
    expect(await table.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
  }
}

for (const [locale, dir, width] of [["he", "rtl", 390], ["en", "ltr", 1280]]) {
  test(`${locale} preview, comparison and month navigation`, async ({ page }) => {
    await page.setViewportSize({ width, height: 850 });
    await page.goto("/" + locale);
    await expect(page.locator("html")).toHaveAttribute("dir", dir);
    await fits(page);
    const months = page.locator(".sf-preview-plot button");
    await expect(months).toHaveCount(6);
    await months.nth(4).press("Enter");
    await expect(page.locator(".sf-landing-balance")).toContainText("42,240");
    await expect(page.locator(".sf-button--lime")).toHaveAttribute("href", "/" + locale + "/demo?month=2026-11");
    await page.locator("figcaption a").click();
    await expect(page.locator("#dashboard-month")).toHaveValue("2026-11");
    await expect(page.locator(".sf-balance-number")).toContainText("42,240");
    await page.locator(".sf-month-arrow").last().click();
    await expect(page.locator("#dashboard-month")).toHaveValue("2026-12");
    await expect(page.locator(".sf-month-arrow").last()).toBeDisabled();
    await expect(page.locator(".sf-balance-number")).toContainText("48,620");
    await page.locator(".sf-comparison summary").click();
    await expect(page.locator(".sf-comparison table")).toContainText("15,250");
    await page.locator(".sf-comparison select").selectOption("2026-07-01");
    await expect(page.locator(".sf-comparison table")).toContainText("12,600");
    await page.locator(".sf-trend-details summary").click();
    await expect(page.locator(".sf-trend-table tbody tr")).toHaveCount(6);
    await fits(page);
    await page.locator(".sf-month-chart a").first().click();
    await expect(page.locator("#dashboard-month")).toHaveValue("2026-07");
    await expect(page.locator(".sf-month-arrow").first()).toBeDisabled();
    await expect(page.locator(".sf-comparison")).toHaveCount(0);
    const other = locale === "he" ? "en" : "he";
    await page.locator(".sf-locale select").selectOption(other);
    await expect(page).toHaveURL("/" + other + "/demo?month=2026-07");
    await expect(page.locator("html")).toHaveAttribute("lang", other);
    await expect(page.locator("#dashboard-month")).toHaveValue("2026-07");
  });
}

test("narrow screens, reduced motion and invalid month fallback", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 320, height: 680 });
  await page.goto("/he");
  await expect(page.locator(".sf-preview-line")).toHaveCSS("animation-name", "none");
  await fits(page);
  await page.goto("/en/demo?month=2026-13");
  await expect(page.locator("#dashboard-month")).toHaveValue("2026-12");
  await page.locator(".sf-trend-details summary").click();
  await fits(page);
});

test("guest routing and credential forms reset on mode changes", async ({ page }) => {
  await page.goto("/he/dashboard");
  await expect(page).toHaveURL("/he/login");
  await page.goto("/en/launch");
  await expect(page).toHaveURL("/en/login");
  await page.goto("/en/login?error=auth");
  await expect(page.locator(".sf-error")).toBeVisible();
  await page.locator("#password").fill("sample-text");
  await page.getByRole("button", { name: "Show password" }).click();
  await expect(page.locator("#password")).toHaveAttribute("type", "text");
  await page.locator(".sf-auth-links button").first().click();
  await expect(page.locator(".sf-error")).toHaveCount(0);
  await expect(page.locator("#password")).toHaveValue("");
  await expect(page.locator("#password")).toHaveAttribute("type", "password");
  await expect(page.locator("#password")).toHaveAttribute("minlength", "8");
  await page.locator(".sf-auth-links button").click();
  await page.locator(".sf-auth-links button").last().click();
  await expect(page.locator("#password")).toHaveCount(0);
  await page.locator("#email").fill("invalid");
  await page.locator("button[type=submit]").click();
  await expect(page.locator("#email:invalid")).toHaveCount(1);
});

for (const locale of ["he", "en"]) {
  test(`${locale} privacy policy is public and linked from public pages`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 680 });
    for (const path of ["", "/demo", "/login"]) {
      await page.goto("/" + locale + path);
      await expect(page.locator(".sf-site-footer a[href$='/privacy']")).toHaveAttribute("href", "/" + locale + "/privacy");
      await fits(page);
    }
    await page.locator(".sf-site-footer a[href$='/privacy']").click();
    await expect(page).toHaveURL("/" + locale + "/privacy");
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator(".sf-legal section")).toHaveCount(14);
    await fits(page);
    const cookies = (await page.context().cookies()).map(({ name }) => name);
    expect(cookies.filter((name) => name !== "NEXT_LOCALE")).toEqual([]);
  });
}

test("sign-up needs explicit privacy consent and records the policy version", async ({ page }) => {
  let signup;
  await page.route("**/auth/v1/signup**", async (route) => {
    if (route.request().method() === "POST") signup = route.request().postDataJSON();
    await route.fulfill({
      status: 200, contentType: "application/json", body: JSON.stringify({ id: "new-user", email: "new@example.invalid" }),
      headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*" },
    });
  });
  await page.goto("/en/login");
  await expect(page.locator("[name=privacy]")).toHaveCount(0);
  await page.locator(".sf-auth-links button").first().click();
  const consent = page.locator("[name=privacy]");
  await expect(consent).not.toBeChecked();
  await page.locator("#email").fill("new@example.invalid");
  await page.locator("#password").fill("fixture-only");
  await page.locator("button[type=submit]").click();
  await expect(consent).toBeFocused();
  await page.getByRole("button", { name: "Continue with Google" }).click();
  await expect(page).toHaveURL("/en/login");
  expect(signup).toBeUndefined();
  await consent.check();
  await page.locator("button[type=submit]").click();
  await expect(page.getByText("We sent a confirmation link")).toBeVisible();
  expect(signup.data.privacy_version).toMatch(/^\d{4}-\d{2}-\d{2}$/);
});

for (const locale of ["he", "en"]) {
  test(`${locale} accounts without recorded consent approve the policy once`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 680 });
    await page.goto(`/${locale}/login`);
    await page.locator("#email").fill("newcomer@example.invalid");
    await page.locator("#password").fill("fixture-only");
    await page.locator("button[type=submit]").click();
    const consent = page.locator(".sf-privacy-gate [name=privacy]");
    await expect(consent).not.toBeChecked();
    await expect(page.locator("main h1")).toHaveCount(1);
    await expect(page.locator(".sf-balance-number")).toHaveCount(0);
    await fits(page);
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    expect(violations.map(({ id }) => id)).toEqual([]);
    await page.goto(`/${locale}/profile`);
    await expect(consent).toBeVisible();
    await page.locator(".sf-privacy-gate button[type=submit]").click();
    await expect(consent).toBeFocused();
    await consent.check();
    const saved = page.waitForRequest((request) => request.method() === "PUT" && request.url().includes("/auth/v1/user"));
    await page.locator(".sf-privacy-gate button[type=submit]").click();
    const { data } = (await saved).postDataJSON();
    expect(data.privacy_version).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(Number.isNaN(Date.parse(data.privacy_accepted_at))).toBe(false);
    await expect(page.locator(".sf-privacy-controls")).toBeVisible();
    await page.reload();
    await expect(page.locator(".sf-privacy-gate")).toHaveCount(0);
  });
}

test("profile offers a personal data download and prepared privacy requests", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/en/login");
  await page.locator("#email").fill("test@example.invalid");
  await page.locator("#password").fill("fixture-only");
  await page.locator("button[type=submit]").click();
  await expect(page.locator(".sf-balance-number")).toBeVisible();
  await page.goto("/en/profile");
  await fits(page);
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download my information" }).click();
  const download = await pending;
  expect(download.suggestedFilename()).toMatch(/^smartfinance-data-.*\.json$/);
  const data = JSON.parse(await readFile(await download.path(), "utf8"));
  expect(data.profile.email).toBe("test@example.invalid");
  expect(data.workspaces[0].accounts).toHaveLength(1);
  expect(data.workspaces[0].goal_contributions).toEqual([]);
  expect(data.workspaces[0].own_activity.map(({ id }) => id)).toEqual(["a2"]);
  expect(JSON.stringify(data)).not.toContain("other@example.invalid");
  const removal = page.getByRole("link", { name: "Request to close my account" });
  await expect(removal).toHaveAttribute("href", /^mailto:[^?]+@[^?]+\?subject=.+test%40example\.invalid/);
});

test("offline navigation uses the localized fallback", async ({ page, context }) => {
  await page.goto("/en");
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await context.setOffline(true);
  await page.goto("/en/dashboard");
  await expect(page.locator("h1")).toHaveText("You’re offline");
  await context.setOffline(false);
  await page.locator("main a").click();
  await expect(page.locator(".sf-landing-hero")).toBeVisible();
});

test("local auth, degraded forecast, expense creation, reload and logout", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/en/login");
  await page.locator("#email").fill("test@example.invalid");
  await page.locator("#password").fill("fixture-only");
  await page.locator("button[type=submit]").click();
  await expect(page.locator(".sf-balance-number")).toContainText("1,000");
  await expect(page.getByText("Data is unavailable right now.")).toBeVisible();
  await fits(page);
  await page.locator(".sf-dashboard-create").click();
  const form = page.locator("#new-transaction");
  await form.locator("[name=account]").selectOption("test-account");
  await form.locator("[name=amount]").fill("43.75");
  await form.locator("[name=description]").fill("QA groceries");
  await form.locator("button[type=submit]").click();
  const heading = page.getByRole("heading", { name: "QA groceries" });
  await expect(heading).toBeVisible();
  await page.reload();
  await expect(heading).toHaveCount(1);
  await expect(page.locator(".sf-record-heading .sf-amount")).toContainText("43.75");
  await fits(page);
  await page.locator(".sf-account--user summary").click();
  const signedOut = page.waitForRequest((request) => request.method() === "POST" && request.url().includes("/auth/v1/logout"));
  await page.getByRole("button", { name: "Sign out" }).click();
  expect(new URL((await signedOut).url()).searchParams.get("scope")).toBe("local");
  await expect(page).toHaveURL("/en/login");
  await page.goto("/en/dashboard");
  await expect(page).toHaveURL("/en/login");
});

test("summary renders before a slow forecast without prefetching private pages", async ({ page, request }) => {
  const fixture = "http://127.0.0.1:54329/test/";
  await page.goto("/en/login");
  await page.locator("#email").fill("test@example.invalid");
  await page.locator("#password").fill("fixture-only");
  await page.locator("button[type=submit]").click();
  await expect(page.locator("#forecast-title")).toBeVisible();

  await request.post(fixture + "hold-forecast");
  try {
    await page.reload({ waitUntil: "commit" });
    await expect(page.locator(".sf-balance-number")).toContainText("1,000");
    await expect(page.locator('[aria-labelledby="forecast-title"] [role="status"]')).toBeVisible();
    await expect(page.locator('[aria-labelledby="recent-title"] .sf-empty')).toBeVisible();
    await page.locator(".sf-account--user summary").click();
    await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();
    const counts = await (await request.get(fixture + "counts")).json();
    expect(counts.forecasts).toBe(1);
    expect(counts.categories).toBe(0);
    expect(counts.auth).toBeLessThanOrEqual(3);
  } finally {
    await request.post(fixture + "release-forecast");
  }
  await expect(page.locator('[aria-labelledby="forecast-title"] .sf-empty')).toBeVisible();
});

test("default categories, invitations and password update follow the selected language", async ({ page }) => {
  const invite = "/invite/" + "a".repeat(24);
  await page.setViewportSize({ width: 320, height: 680 });
  await page.goto("/en" + invite);
  await fits(page);
  await page.locator(".sf-locale select").selectOption("he");
  await expect(page).toHaveURL("/he" + invite);
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");

  await page.goto("/en/login");
  await page.locator("#email").fill("test@example.invalid");
  await page.locator("#password").fill("fixture-only");
  await page.locator("button[type=submit]").click();
  await expect(page.locator(".sf-balance-number")).toBeVisible();

  for (const [locale, name] of [["en", "Groceries"], ["he", "מזון וסופר"]]) {
    await page.goto(`/${locale}/w/test-space/categories`);
    await expect(page.locator(".sf-records bdi")).toHaveText([name, "Pets"]);
    await page.goto(`/${locale}/w/test-space/transactions`);
    await expect(page.locator(".sf-filter [name=category_id]")).toContainText(name);
    await expect(page.locator("main")).not.toContainText("categories.");
  }

  await page.goto("/he/update-password");
  await page.locator(".sf-locale select").selectOption("en");
  await expect(page).toHaveURL("/en/update-password");
  await expect(page.getByRole("heading", { name: "New password" })).toBeVisible();
});
