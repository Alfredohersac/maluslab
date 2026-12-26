import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
test("live traces, units and numerical CSV after projectile launch", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/lab.html");
  await page
    .locator(".left")
    .getByText("Projectile motion", { exact: true })
    .click();
  await page.getByTitle("Play", { exact: true }).click();
  const plot = page.locator(".plot .recharts-area-curve");
  await expect(plot).toHaveCount(2, { timeout: 15000 });
  const first = await plot.first().getAttribute("d");
  await expect(plot.first()).not.toHaveAttribute("d", first!);
  await page.getByTitle("Pause", { exact: true }).click();
  for (const [mode, count] of Object.entries({
    Energy: 3,
    Momentum: 1,
    Dynamics: 2,
    Thermal: 1,
    Motion: 2,
  })) {
    await page.locator(".graph select").selectOption(mode);
    await expect(plot).toHaveCount(count);
    await expect(page.locator(".graph .legend")).toContainText("(");
  }
  const download = page.waitForEvent("download");
  await page.getByTitle("Export CSV").click();
  const csv = await readFile(await (await download).path(), "utf8");
  const lines = csv.trim().split("\n");
  expect(lines.length).toBeGreaterThan(2);
  for (const row of lines.slice(1)) {
    const fields = row.split(",");
    expect(fields).toHaveLength(lines[0].split(",").length);
    expect(
      fields.every((x) => x !== "" && Number.isFinite(Number(x))),
    ).toBeTruthy();
  }
});
