import { test, expect } from "@playwright/test";
import { preset } from "../src/data";
test("MALUS keeps legacy projects, language and a usable responsive header", async ({
  page,
}) => {
  await page.addInitScript(
    (project) => {
      localStorage.setItem("RealityOS.language", "az");
      localStorage.setItem("RealityOS.projects.v1", JSON.stringify([project]));
    },
    { ...preset(0), name: "Legacy 2026", customName: true },
  );
  await page.goto("/lab.html");
  await expect(page).toHaveTitle(/^MALUS/);
  await expect(page.locator("html")).toHaveAttribute("lang", "az");
  await page.locator(".project").click();
  await page.getByText("Legacy 2026", { exact: true }).click();
  await expect(page.locator(".project")).toContainText("Legacy 2026");
  for (const width of [1366, 390, 360, 320]) {
    await page.setViewportSize({ width, height: 740 });
    await page.waitForTimeout(450);
    await expect(page.locator(".brandName")).toBeVisible();
    const edge = await page
      .locator("header button:visible")
      .last()
      .evaluate((el) => el.getBoundingClientRect().right);
    await expect(page.locator(".launchTools")).toBeInViewport({ ratio: 1 });
    if (width < 970)
      await expect
        .poll(() => page.locator(".scene").evaluate((el) => el.clientWidth))
        .toBe(width);
    if (width === 1366 || width === 390)
      await page.screenshot({ path: "../work/malus-" + width + ".png" });
    expect.soft(edge).toBeLessThanOrEqual(width + 1);
  }
  await page.setViewportSize({ width: 1366, height: 740 });
  await page.locator(".launchTools").click();
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: "PNG", exact: true }).click();
  const result = await pending;
  expect(result.suggestedFilename()).toBe("MALUS.png");
  await result.saveAs("../work/MALUS-report.png");
});
test("mobile lab starts and runs without secure-context randomUUID", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() =>
    Object.defineProperty(crypto, "randomUUID", { value: undefined }),
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/lab.html");
  await expect(page.locator(".brand")).toBeVisible({ timeout: 20000 });
  await page.locator(".play").click();
  await expect(page.locator(".time")).not.toHaveText("0.000 s");
  await page.locator(".play").click();
  await page.getByRole("button", { name: "Objects", exact: true }).click();
  await page.locator("aside.left .addObject").click();
  await page
    .getByRole("dialog")
    .getByText("Basketball", { exact: true })
    .click();
  await expect(page.getByRole("dialog")).toBeHidden();
  expect(errors).toEqual([]);
});
