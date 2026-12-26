import { test, expect } from "@playwright/test";

test("objects, library, and inspector stay dismissible across viewport changes", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const left = page.locator("aside.left"),
    right = page.locator("aside.right");
  const dialog = page.getByRole("dialog");
  await page.setViewportSize({ width: 1366, height: 645 });
  await page.goto("/lab.html");
  await button("Objects").click();
  await left.locator(".addObject").click();
  await expect(dialog).toBeVisible();
  await expect(left).toBeHidden({ timeout: 2000 });
  await page.screenshot({ path: "../work/library.png" });
  await page.getByTitle("Close", { exact: true }).click();
  await expect(dialog).toBeHidden();
  for (const [width, height] of [
    [1366, 645],
    [390, 844],
    [844, 390],
    [320, 568],
  ]) {
    await page.setViewportSize({ width, height });
    await button("Objects").click();
    await left.evaluate((el) => (el.scrollTop = el.scrollHeight));
    await expect(button("Close Objects")).toBeInViewport();
    await button("Close Objects").click();
    await expect(left).toBeHidden();
    await button("Objects").click();
    await left.getByTitle("Add object").click();
    await dialog.evaluate((el) => (el.scrollTop = el.scrollHeight));
    await expect(dialog.getByTitle("Close")).toBeInViewport();
    expect(
      await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth),
    ).toBe(true);
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await button("Objects").click();
    await left.locator(".addObject").click();
    await dialog.getByText("Basketball", { exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect(left).toBeHidden();
    await button("Inspector").click();
    await expect(page.getByLabel("Object name")).toHaveValue("Basketball");
    await button("Close Inspector").click();
    await expect(right).toBeHidden();
    await button("Objects").click();
    await page.mouse.click(5, 5);
    await expect(left).toBeHidden();
  }
  await button("Objects").click();
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(button("Objects")).toBeHidden();
  await left.getByTitle("Add object").click();
  await dialog.getByText("Brick", { exact: true }).click();
  await expect(page.getByLabel("Object name")).toHaveValue("Brick");
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(left).toBeHidden();
  expect(errors).toEqual([]);
});
