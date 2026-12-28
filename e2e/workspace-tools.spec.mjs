import { expect, test } from "@playwright/test";

async function signIn(page, locale) {
  await page.goto(`/${locale}/login`);
  await page.locator("#email").fill("test@example.invalid");
  await page.locator("#password").fill("fixture-only");
  await page.locator("button[type=submit]").click();
  await expect(page.locator(".sf-balance-number")).toBeVisible();
}

async function fits(page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
}

for (const [locale, width] of [["he", 320], ["en", 1280]]) {
  test(`${locale} goal contributions change the saved amount at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 850 });
    await signIn(page, locale);
    await page.goto(`/${locale}/w/test-space/planning`);
    const card = page.locator("#trip");
    const section = card.locator("details").first();
    await section.locator("summary").click();
    await expect(section.locator("ul")).toHaveCount(0);
    const sent = page.waitForRequest((request) => request.method() === "POST" && request.url().endsWith("/goals/trip/contributions"));
    await section.locator("[name=amount]").fill("25.50");
    await section.locator("[name=date]").fill("2026-12-10");
    await section.locator("[name=note]").fill("Birthday gift");
    await section.locator("form button[type=submit]").click();
    expect((await sent).postDataJSON()).toEqual({ amount: "25.50", note: "Birthday gift", contributed_at: "2026-12-10T12:00:00Z" });
    await expect(section.locator("li")).toContainText("Birthday gift");
    await expect(section.locator("li")).toContainText("10");
    await expect(card).toContainText("125.50");
    await fits(page);

    // Savings cannot be edited below what was recorded, and the message says why.
    const editor = card.locator("> details").last();
    await editor.locator("summary").click();
    await editor.locator("[name=saved]").fill("1");
    await editor.locator("form button[type=submit]").first().click();
    await expect(editor.locator("[role=alert]")).toContainText(locale === "he" ? "מסך ההפקדות" : "recorded contributions");

    page.once("dialog", (dialog) => dialog.accept());
    await section.locator("li button").click();
    await expect(section.locator("li")).toHaveCount(0);
    await expect(section.locator("summary")).toBeFocused();
    await expect(card).not.toContainText("125.50");
  });

  test(`${locale} report history downloads with a new link at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 850 });
    await signIn(page, locale);
    await page.goto(`/${locale}/w/test-space/reports`);
    const rows = page.locator("[aria-labelledby=report-history] li");
    await expect(rows).toHaveCount(2);
    const download = page.waitForEvent("download");
    await rows.first().locator("button").click();
    expect((await download).suggestedFilename()).toBe("report.pdf");
    await rows.last().locator("button").click();
    await expect(rows.last().locator("[role=alert]")).toBeVisible();
    await expect(rows.last().locator("button")).toBeFocused();
    await fits(page);
  });

  test(`${locale} owners see and revoke pending invitations at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 850 });
    await signIn(page, locale);
    await page.goto(`/${locale}/w/test-space/settings`);
    const pending = page.locator("[aria-labelledby=pending-invites] li");
    await expect(pending).toHaveCount(0);
    const form = page.locator("form", { has: page.locator("[name=email]") });
    await form.locator("[name=email]").fill("guest@example.invalid");
    await form.locator("button[type=submit]").click();
    await expect(pending).toContainText("guest@example.invalid");
    await expect(pending).toContainText("2027");
    await expect(page.getByText("guest@example.invalid")).toHaveCount(1);
    await expect(page.locator("input[readonly]")).toHaveValue(new RegExp(`/${locale}/invite/fixture-invitation-token-1$`));
    await form.locator("[name=email]").fill("guest@example.invalid");
    await form.locator("button[type=submit]").click();
    await expect(form.locator("..").locator("[role=alert]")).toBeVisible();
    await fits(page);
    page.once("dialog", (dialog) => dialog.accept());
    await pending.locator("button").click();
    await expect(pending).toHaveCount(0);
  });
}
