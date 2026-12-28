import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const publicPages = ["", "/demo", "/login", "/accessibility", "/privacy", "/missing-page"];
const workspacePages = ["dashboard", "transactions", "accounts", "categories", "planning", "reports", "copilot", "settings"]
  .map((name) => "/w/test-space/" + name).concat("/profile");

async function signIn(page, locale) {
  await page.goto(`/${locale}/login`);
  await page.locator("#email").fill("test@example.invalid");
  await page.locator("#password").fill("fixture-only");
  await page.locator("button[type=submit]").click();
  await expect(page.locator(".sf-balance-number")).toBeVisible();
}

// Israeli Standard 5568 follows WCAG 2.0 AA. The 2.1 rules are checked as well.
async function expectAccessible(page, path) {
  await page.goto(path);
  await expect(page.locator("main h1")).toBeVisible();
  await page.evaluate(() => document.querySelectorAll("main details").forEach((item) => { item.open = true; }));
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(violations.map(({ id, nodes }) => [id, nodes.map(({ target }) => target.join(" "))]), path).toEqual([]);
  await expect(page.locator("main#main-content")).toHaveCount(1);
  await expect(page.locator(".sf-site-footer a[href$='/accessibility']")).toBeVisible();
}

for (const [locale, width, display] of [["he", 1280, ""], ["en", 390, ""], ["he", 390, "larger contrast links spacing"]]) {
  test(`${locale} pages pass the automated checks at ${width}px, display "${display}"`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width, height: 850 });
    await page.goto("/" + locale);
    await page.evaluate((value) => localStorage.setItem("sf-display", value), display);
    for (const path of publicPages) await expectAccessible(page, "/" + locale + path);
    await signIn(page, locale);
    for (const path of workspacePages) await expectAccessible(page, "/" + locale + path);
  });
}

test("the statement offers a way to report a problem", async ({ page }) => {
  for (const locale of ["he", "en"]) {
    await page.goto(`/${locale}/accessibility`);
    await expect(page.locator("main a[href^='mailto:']")).toBeVisible();
  }
});

test("the sign-up form with its privacy notice passes the automated checks", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 850 });
  await page.goto("/he/login");
  await page.locator(".sf-auth-links button").first().click();
  await expect(page.locator("[name=privacy]")).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(violations.map(({ id }) => id)).toEqual([]);
});

test("the sample figures are announced only after a month is picked", async ({ page }) => {
  await page.goto("/he");
  const status = page.locator(".sf-landing-figure [role=status]");
  await expect(status).toBeEmpty();
  await page.locator(".sf-preview-plot button").first().click();
  await expect(status).toContainText("2026");
});

test("each page has its own title", async ({ page }) => {
  const titles = [];
  for (const path of publicPages) {
    await page.goto("/he" + path);
    titles.push(await page.title());
  }
  expect(new Set(titles).size).toBe(publicPages.length);
});

test("skip link and accessibility menu work from the keyboard and choices persist", async ({ page }) => {
  await page.goto("/he");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(page.locator("#main-content")).toBeFocused();

  await page.reload();
  const html = page.locator("html");
  const menu = page.locator(".sf-display-menu");
  await menu.locator("summary").focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await page.keyboard.press("ArrowDown");
  await expect(html).toHaveAttribute("data-display", "large");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Space");
  await expect(html).toHaveAttribute("data-display", "large contrast");
  await page.keyboard.press("Escape");
  await expect(menu).not.toHaveAttribute("open");
  await expect(menu.locator("summary")).toBeFocused();

  await page.locator(".sf-locale select").selectOption("en");
  await expect(html).toHaveAttribute("lang", "en");
  await expect(html).toHaveAttribute("data-display", "large contrast");
  await page.reload();
  await expect(html).toHaveAttribute("data-display", "large contrast");
  await menu.locator("summary").click();
  await menu.getByRole("button", { name: "Reset settings" }).click();
  await expect(html).not.toHaveAttribute("data-display");
});

test("the largest text fits a 320px screen", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 680 });
  await page.goto("/en");
  await page.evaluate(() => localStorage.setItem("sf-display", "larger spacing"));
  await signIn(page, "en");
  for (const path of [...publicPages.filter((item) => item !== "/login"), ...workspacePages]) {
    await page.goto("/en" + path);
    await expect(page.locator("main h1")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), path).toBe(true);
  }
  const nav = page.locator(".sf-mobile-menu summary");
  const box = await nav.boundingBox();
  expect(box.x + box.width).toBeLessThanOrEqual(320);
});

test("a failed save keeps keyboard focus and announces the error", async ({ page }) => {
  await signIn(page, "en");
  await page.goto("/en/w/test-space/copilot");
  await page.locator("#copilot-question").fill("Balance?");
  await page.locator(".sf-main button[type=submit]").press("Enter");
  await expect(page.locator(".sf-main [role=alert]")).toBeVisible();
  await expect(page.locator(".sf-main button[type=submit]")).toBeFocused();
});
