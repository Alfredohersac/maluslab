import { test, expect } from "@playwright/test";
test("language follows settings and preserves experiment inputs", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/lab.html");
  const settings = page.locator("header button:has(.lucide-settings)");
  const dialog = page.getByRole("dialog");
  const language = dialog.locator("select");
  await page.getByTitle("Step forward").click();
  const time = await page.locator(".time").innerText();
  await settings.click();
  for (const [code, name, label] of [
    ["az", "Parametrlər", "Şüşə stəkan"],
    ["tr", "Ayarlar", "Cam bardak"],
    ["ru", "Настройки", "Стакан"],
    ["en", "Settings", "Glass cup"],
  ]) {
    await language.selectOption(code);
    await expect(dialog).toHaveAccessibleName(name);
    await expect(page.locator("html")).toHaveAttribute("lang", code);
    await expect(page.locator(".left .selected")).toContainText(label);
    await expect(page.locator(".time")).toHaveText(time);
  }
  await language.selectOption("az");
  await page.keyboard.press("Escape");
  await page
    .getByLabel("Material", { exact: true })
    .selectOption({ label: "Polad" });
  await expect(page.getByLabel("Material", { exact: true })).toHaveValue(
    "Steel",
  );
  await page.getByText(/Fərdi material ·/).click();
  await page.getByLabel("Profil adı").fill("Test A");
  await page.locator(".right").getByText("Bu adla yadda saxla").click();
  await expect(
    page.locator(".right").getByRole("button", { name: "Test A" }),
  ).toBeVisible();
  await page.getByLabel("Obyektin adı").fill("Mars");
  await settings.click();
  await language.selectOption("ru");
  await expect(page.locator(".left .selected")).toContainText("Mars");
  await language.selectOption("az");
  await page.reload();
  await page.getByTitle("Parametrlər").waitFor();
  await expect(page.getByTitle("Başlat", { exact: true })).toBeVisible();
  await page.screenshot({ path: "../work/az.png" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByTitle("Parametrlər").click();
  await page.waitForTimeout(400);
  await page.screenshot({ path: "../work/az-language.png" });
  await language.selectOption("ru");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Объекты", exact: true }).click();
  await page.getByTitle("Добавить объект").click();
  await dialog.getByText("Мяч для баскетбола").click();
  await page.getByRole("button", { name: "Инспектор", exact: true }).click();
  await expect(page.getByLabel("Имя объекта")).toHaveValue(
    "Мяч для баскетбола",
  );
  await page.screenshot({ path: "../work/ru.png" });
  expect(errors).toEqual([]);
});
