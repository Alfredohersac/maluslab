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
test("offline refresh, lazy library and camera overlay with synthetic stream", async ({
  page,
  context,
}) => {
  page.on("pageerror", (e) => console.log("error", e.message.slice(0, 200)));
  page.on("requestfailed", (r) => console.log("failed", r.url().slice(0, 100)));
  page.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 180));
  });
  page.on("response", (r) =>
    console.log(r.fromServiceWorker(), r.status(), r.url().slice(0, 60)),
  );
  await page.goto("/");
  await expect(page.locator("h1")).toBeVisible();
  await page.getByRole("button",{name:"EN",exact:true}).click();
  const manifest=await page.evaluate(async()=> (await fetch(document.querySelector<HTMLLinkElement>('link[rel="manifest"]')!.href)).json())
  expect(new URL(manifest.start_url,page.url()).pathname).toBe("/")
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await context.setOffline(true);
  await page.reload();
  await page.locator(".actions a").click();
  await page.getByTitle("Tools").waitFor();
  await page.locator(".brand").click();
  await expect(page.locator("h1")).toBeVisible();
  await page.locator(".actions a").click();
  await page.reload();
  await expect(page).toHaveTitle(/^MALUS/);
  for (const selector of [".brandMark",".brandName"]) {
    await expect.poll(()=>page.locator(selector).evaluate((el)=> (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  }
  await page.getByTitle("Tools").click({ timeout: 10000 });
  await page.getByRole("button", { name: "AR", exact: true }).click();
  await expect
    .poll(
      () =>
        page.locator("video").evaluate((v: HTMLVideoElement) => v.videoWidth),
      { timeout: 15000 },
    )
    .toBeGreaterThan(0);
  await page.getByRole("dialog").getByText("Play", { exact: true }).click();
  await page.getByRole("dialog").getByText("Pause", { exact: true }).click();
  await page.getByTitle("Close", { exact: true }).click();
  await page.getByTitle("Tools").click({ timeout: 10000 });
  await page.getByText("Scan object", { exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByText("Camera", { exact: true }).click();
  await page.waitForFunction(
    () => !!document.querySelector("video")?.videoWidth,
  );
  await dialog.getByText(/Capture · 0°/).click();
  await expect(dialog.getByText("1 · 0°", { exact: true })).toBeVisible();
  await dialog.getByText(/Capture · 90°/).click();
  await expect(dialog.getByText("2 · 90°", { exact: true })).toBeVisible();
  await page.getByTitle("Close", { exact: true }).click();
  await page.getByTitle("Tools").click();
  await page.getByText("Import mesh", { exact: true }).click();
  await page.locator('input[accept*=".obj"]').setInputFiles({
    name: "part.obj",
    mimeType: "text/plain",
    buffer: Buffer.from("v 0 0 0\nv 0 1 0\nv 1 0 1\nf 1 2 3"),
  });
  await page
    .getByRole("dialog")
    .getByText("Add object", { exact: true })
    .click();
  await expect(page.getByLabel("Object name")).toHaveValue("part.obj");
  await page.getByTitle("Tools").click();
  await dialog.getByText("Newton", { exact: true }).click();
  await dialog.locator("textarea").fill("What is friction?");
  await dialog.getByRole("button", { name: "Send", exact: true }).click();
  await expect(dialog.locator(".chat")).toContainText(/Friction opposes/, {
    timeout: 145000,
  });
  console.log((await dialog.locator(".chat").innerText()).slice(0, 300));
  await expect(dialog.locator(".chat")).not.toContainText(
    /dropped from a height/i,
  );
});

