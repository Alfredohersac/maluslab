import { test, expect } from "@playwright/test";
test("Home page, video, languages and direct pendulum link", async ({
  page,
}) => {
  await page.goto("/");
  await page.setViewportSize({ width: 1366, height: 900 });
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator("h1")).toContainText("3D physics");
  await expect(
    page.getByRole("button", { name: "EN", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "AZ", exact: true }).click();
  await expect(page).toHaveURL(/\/az\//);
  await page.reload();
  await expect(page.locator("h1")).toContainText("laboratoriyası");
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: "MALUS-home.png", fullPage: true });
  await page.getByText("Videoya bax").click();
  await expect
    .poll(() =>
      page
        .locator("video")
        .evaluate((v) => (v as HTMLVideoElement).currentTime),
    )
    .toBeGreaterThan(0);
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog")).not.toBeVisible();
  await page.setViewportSize({ width: 390, height: 850 });
  await page.screenshot({ path: "MALUS-home-mobile.png", fullPage: true });
  for (const l of ["EN", "RU", "AZ"]) {
    await page.getByRole("button", { name: l, exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", l.toLowerCase());
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(390);
  }
  await page.getByText("Hamısına bax").click();
  await expect(page.locator(".cards a")).toHaveCount(9);
  await page.getByText("Rəqqas").click();
  await expect(page).toHaveURL(/\/az\/pendulum\//);
  await expect(page.locator(".brand")).toBeAttached({ timeout: 60000 });
});
