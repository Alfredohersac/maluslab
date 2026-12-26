import { test, expect, type Page } from "@playwright/test";
async function open(page: Page) {
  await page.goto("/lab.html");
  await page.getByTitle("Tools", { exact: true }).click();
  const d = page.getByRole("dialog");
  await d.getByRole("button", { name: "Newton", exact: true }).click();
  return d;
}
test("cloud chat sends selected language, isolates context and recovers after errors", async ({
  page,
}) => {
  const samples = {
    az: "İşıq havada səpələnir.",
    ru: "Свет рассеивается в воздухе.",
    tr: "Işık havada saçılır.",
    en: "Light scatters in air.",
  };
  const requests: any[] = [];
  await page.route("**/__newton/free", (r) => {
    if (r.request().method() === "GET")
      return r.fulfill({ json: { configured: true } });
    const body = r.request().postDataJSON();
    requests.push(body);
    if (body.question === "limit")
      return r.fulfill({ status: 429, json: { error: "limit" } });
    return r.fulfill({
      json: { text: samples[body.lang as keyof typeof samples] },
    });
  });
  const d = await open(page),
    box = d.locator("textarea");
  await expect(d.locator("select").last()).toHaveValue("free");
  for (const [lang, answer] of Object.entries(samples)) {
    await d.locator("select").first().selectOption(lang);
    await box.fill(
      lang === "az" ? "Why is the sky blue?" : "Bir az daha ətraflı danış",
    );
    await box.press("Enter");
    await expect(d.locator(".chat span").last()).toHaveText(answer);
    const last = requests.at(-1);
    expect(last.lang).toBe(lang);
    expect(last.history.length).toBe(requests.length - 1);
    expect(last.measurements).toBeUndefined();
  }
  await d.getByRole("checkbox").check();
  await box.fill("limit");
  await box.press("Enter");
  await expect(d.getByRole("alert")).toHaveText("Usage limit reached");
  await expect(box).toHaveValue("limit");
  expect(requests.at(-1).measurements.mass_kg).toBeGreaterThan(0);
  await d.getByRole("button", { name: "Delete" }).click();
  await expect(d.locator("select").last()).toHaveValue("offline");
  await d.locator("select").last().selectOption("free");
  await box.fill("Retry");
  await d.getByRole("button", { name: "Send", exact: true }).click();
  await expect(box).toHaveValue("");
  expect(requests.at(-1).history).toEqual([]);
});

test("session key uses free router only and is forgotten on close", async ({
  page,
}) => {
  await page.route("**/__newton/free", (r) =>
    r.fulfill({ json: { configured: false } }),
  );
  let calls = 0;
  await page.route("https://openrouter.ai/**", (r) => {
    const request = r.request();
    expect(request.postDataJSON().model).toBe("openrouter/free");
    expect(request.headers().authorization).toBe("Bearer fake-test-key");
    calls++;
    return r.fulfill({
      json: { choices: [{ message: { content: "A blue sky." } }] },
    });
  });
  const d = await open(page);
  await d.getByLabel("OpenRouter API key").fill("fake-test-key");
  await d.getByText("Use for this chat").click();
  await d.locator("textarea").fill("What do you see?");
  await d.locator("textarea").press("Enter");
  await expect(d.locator(".chat")).toContainText("A blue sky.");
  expect(calls).toBe(1);
  await d.getByTitle("Close").click();
  await page.getByTitle("Tools", { exact: true }).click();
  await d.getByRole("button", { name: "Newton", exact: true }).click();
  await expect(d.getByLabel("OpenRouter API key")).toHaveValue("");
});
