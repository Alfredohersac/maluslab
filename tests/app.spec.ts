import { test, expect } from "@playwright/test";
test("workspace, free fall, replay, inspector, storage and phone", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => {
    console.log(e.stack);
    errors.push(e.message);
  });
  page.on("console", (m) => {
    if (["error", "warning"].includes(m.type()))
      console.log(m.text().slice(0, 550));
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/lab.html");
  const button = (title: string) => page.getByTitle(title, { exact: true });
  await button("Play").waitFor({ timeout: 45000 });
  await page.waitForTimeout(3000);
  await page.screenshot({ path: "../work/desktop.png" });
  await button("Play").click();
  await expect(page.locator(".impact")).toBeVisible({ timeout: 25000 });
  await button("Pause").click();
  await button("Restart").click();
  await expect(page.locator(".time")).toContainText("0.000");
  const height = page.getByLabel("Height", { exact: true });
  await height.fill("6");
  await height.press("Enter");
  await button("Save").click();
  await page.getByText("Projectile motion", { exact: true }).first().click();
  await expect(page.getByLabel("Speed", { exact: true })).toHaveValue("12.207");
  await page.getByText("Collision", { exact: true }).first().click();
  await page.waitForTimeout(650);
  await page.screenshot({ path: "../work/collision.png" });
  await button("Play").click();
  await expect(page.locator(".impact")).toBeVisible({ timeout: 25000 });
  await button("Pause").click();
  await button("Experiments").click();
  await page
    .getByRole("dialog")
    .getByText("Free Fall Experiment", { exact: true })
    .click();
  await expect(height).toHaveValue("6");
  await button("Duplicate").click();
  await page.getByRole("button", { name: "Glass cup", exact: true }).click();
  await expect(page.getByLabel("Object name")).toHaveValue("Glass cup");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await button("Play").waitFor();
  await page.waitForTimeout(1800);
  await page.screenshot({ path: "../work/mobile.png" });
  await page.getByRole("button", { name: "Inspector" }).click();
  await expect(height).toBeVisible();
  await page.getByRole("button", { name: "World" }).click();
  await page.locator(".right").getByLabel("Planet").selectOption("Mars");
  await expect(page.getByLabel("Gravity", { exact: true })).toHaveValue("3.71");
  expect(errors).toEqual([]);
});
