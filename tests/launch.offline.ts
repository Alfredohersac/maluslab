import { test as base, chromium, expect } from "@playwright/test";

const test = base.extend({
  context: async ({ baseURL }, use) => {
    const ctx = await chromium.launchPersistentContext("", {
      channel: "chrome",
      baseURL,
      args: [
        "--enable-unsafe-swiftshader",
        "--use-fake-device-for-media-stream",
        "--use-fake-ui-for-media-stream",
      ],
    });
    try {
      await use(ctx);
    } finally {
      await ctx.close();
    }
  },
});
test("PWA opens at homepage and navigates to lab offline on mobile", async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/home.html");
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator("h1")).toBeVisible();
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  const session = await context.newCDPSession(page);
  const { installabilityErrors: errors } = await session.send("Page.getInstallabilityErrors");
  expect(errors).toEqual([]);
  await expect(page.locator(".install button")).toBeVisible();
  await context.setOffline(true);
  await page.reload();
  await page.locator(".actions a").click();
  await expect(page.locator(".play")).toBeVisible({ timeout: 60000 });
  await page.locator(".brand").click();
  await expect(page).toHaveURL(/\/$/);
  await page.locator(".cards a").nth(2).click();
  await expect(page).toHaveURL(/lab\.html\?experiment=4/);
  await expect(page.locator(".play")).toBeVisible({ timeout: 60000 });
});


