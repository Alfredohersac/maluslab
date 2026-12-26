import { test, expect } from "@playwright/test";
test("reopen branches, compare, export two-view scan and use local AI adapter", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/lab.html");
  const d = page.getByRole("dialog"),
    button = (name: string) => d.getByRole("button", { name, exact: true });
  async function open(name: string) {
    await page.getByTitle("Tools", { exact: true }).click();
    await button(name).click();
  }
  await page.locator(".extras").getByText("Pendulum", { exact: true }).click();
  await page.getByTitle("Step forward").click();
  await open("Timelines");
  await d.getByLabel("Branch name").fill("Experiment A");
  await d.getByText(/Branch ·/).click();
  await expect(d).toHaveCount(0);
  await page.reload();
  await open("Timelines");
  const row = d.locator(".historyRow").filter({ hasText: "Experiment A" });
  await expect(row).toHaveCount(1);
  if (await row.getByText("Open", { exact: true }).isEnabled()) {
    await row.getByText("Open", { exact: true }).click();
    await open("Timelines");
  }
  await button("Compare").click();
  await expect(d.locator("article")).toHaveCount(2);
  await button("Play").click();
  await button("Pause").click();
  await d.getByTitle("Close").click();
  await page.locator(".left").getByText("Free fall", { exact: true }).click();
  await open("Scan object");
  await d
    .locator("input[type=file]")
    .setInputFiles(["public/icon192.png", "public/icon512.png"]);
  await button("Rebuild").click();
  const m = d.getByLabel("Material", { exact: true });
  await m.selectOption({ index: 2 });
  const value = await m.inputValue();
  await button("Rebuild").click();
  await expect(m).toHaveValue(value);
  await page.screenshot({ path: "../work/scanlab.png" });
  const down = page.waitForEvent("download");
  await d.getByText(/STL · mm/).click();
  expect((await down).suggestedFilename()).toBe("MALUS-scan.stl");
  await button("Add object").click();
  await open("Newton");
  await d.locator("textarea").fill("energy");
  await button("Send").click();
  await expect(d.locator(".chat")).toContainText("J");
  await page.route("http://127.0.0.1:11434/api/**", (r) =>
    r.fulfill({
      json: r.request().url().endsWith("tags")
        ? { models: [{ name: "test" }] }
        : { response: "test answer" },
      headers: { "Access-Control-Allow-Origin": "*" },
    }),
  );
  await d.locator("textarea").fill("Explain this setup");
  await d
    .getByRole("combobox", { name: "AI provider" })
    .selectOption("external");
  await button("Local AI").click();
  await expect(d.locator(".chat")).toContainText("test answer", {
    timeout: 15000,
  });
  await d.getByTitle("Close").click();
  await page.locator(".extras").getByText("Fracture", { exact: true }).click();
  await page.getByTitle("Play", { exact: true }).click();
  await expect(page.locator(".impact")).toBeVisible({ timeout: 30000 });
  await page.waitForTimeout(700);
  await page.getByTitle("Pause", { exact: true }).click();
  await page.screenshot({ path: "../work/rupture.png" });
  expect(errors).toEqual([]);
});
