import { test, expect } from "@playwright/test";
test("selected locale overrides question language and follows context", async ({
  page,
}) => {
  await page.goto("/lab.html");
  await page.getByTitle("Tools", { exact: true }).click();
  const d = page.getByRole("dialog");
  await d.getByRole("button", { name: "Newton", exact: true }).click();
  for (const [lang, expected, follow] of [
    ["az", "Sürtünmə", "Kitabı"],
    ["ru", "трения", "книгу"],
    ["en", "Friction", "book"],
    ["tr", "Sürtünme", "kitap"],
  ]) {
    await d.locator("select").first().selectOption(lang);
    const input = d.locator("textarea");
    await input.fill("Что такое трение?");
    await input.press("Enter");
    await expect(d.locator(".chat span").last()).toContainText(expected);
    await input.fill("Give me an example");
    await input.press("Enter");
    await expect(d.locator(".chat span").last()).toContainText(follow);
    await expect(d.locator(".chat span").last()).toHaveAttribute("lang", lang);
    await input.fill("Ask a short physics question.");
    await input.press("Enter");
    const exercise = d.locator(".chat span").last();
    await expect(exercise).toContainText(/(kinetik|кинетическая|kinetic).*\?$/i);
    await input.fill("Cavab nədir?");
    await input.press("Enter");
    await expect(exercise).toContainText("mv²/2");
  }
  await d.locator("select").first().selectOption("az");
  await d.locator("textarea").fill("What is the Sun?");
  await d.getByRole("button", { name: "Misalla izah et" }).click();
  await expect(d.locator(".chat span").last()).toContainText(
    "Günəş bizə ən yaxın ulduzdur",
  );
  await expect(d.locator(".chat span").last()).toContainText("səkkiz dəqiqə");
  await d.locator("select").first().selectOption("tr");
  await page.keyboard.press("Escape");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "tr", {
    timeout: 20000,
  });
});
