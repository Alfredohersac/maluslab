import { test, expect } from "@playwright/test";

test("The six-second star orbit passes behind the fixed cube", async ({
  page,
}, info) => {
  await page.goto("/");
  const logo = page.locator(".orbit");
  await expect(logo).toBeVisible();
  await expect(logo.locator(".spark")).toHaveCSS("animation-duration", "6s");
  const tips = await logo.locator(".spark path").evaluate((path) => {
    const { x, y, width, height } = (path as SVGPathElement).getBBox();
    return [-x, -y, x + width, y + height];
  });
  expect(Math.min(...tips)).toBeGreaterThan(40);
  expect(new Set(tips).size).toBe(1);
  await expect(logo.locator("ellipse.light")).toHaveCSS(
    "animation-name",
    "pulse",
  );
  const bounds = await logo.locator(":scope > path").first().boundingBox();
  const frames: Buffer[] = [];
  const points: number[][] = [];
  for (const [i, time] of [1.5, 4.5, 7.5].entries()) {
    await logo.evaluate((el, t) => {
      const ring = el.querySelector("#ring")!;
      const next = ring.cloneNode(true) as SVGElement;
      next.querySelectorAll<SVGElement>(".spin,ellipse").forEach((node) => {
        node.style.animationPlayState = "paused";
        node.style.animationDelay =
          Number(
            node.dataset.lag ??
              (node.dataset.lag = String(
                parseFloat(node.style.animationDelay || "-5.96") + 5.96,
              )),
          ) -
          t +
          "s";
      });
      ring.replaceWith(next);
    }, time);
    expect(await logo.locator(":scope > path").first().boundingBox()).toEqual(
      bounds,
    );
    frames.push(await logo.screenshot({ path: info.outputPath(i + ".png") }));
    points.push(
      await logo.locator(".spark").evaluate((el) => {
        const m = new DOMMatrix(getComputedStyle(el).transform);
        return [m.e, m.f];
      }),
    );
  }
  expect(frames[0].equals(frames[1])).toBe(false);
  expect(points[0][1]).toBeGreaterThan(100);
  expect(points[1][1]).toBeLessThan(-100);
  for (const axis of [0, 1])
    expect(points[0][axis]).toBeCloseTo(points[2][axis], 2);
});

for (const reducedMotion of ["reduce", "no-preference"] as const) {
  test("Live orbit and pause with " + reducedMotion, async ({ page }) => {
    await page.emulateMedia({ reducedMotion });
    await page.goto("/");
    const logo = page.locator(".orbit");
    const toggle = page.locator(".orbit-toggle");
    await page.evaluate(() => document.fonts.ready);
    const position = () =>
      logo.locator(".spark").evaluate((el) => getComputedStyle(el).transform);
    const first = await position();
    const a = await logo.screenshot();
    await page.waitForTimeout(720);
    expect(await position()).not.toEqual(first);
    expect(a.equals(await logo.screenshot())).toBe(false);
    await toggle.click();
    await expect(logo.locator(".spark")).toHaveCSS(
      "animation-play-state",
      "paused",
    );
    await page.waitForTimeout(400);
    const paused = await position();
    const still = await logo.screenshot();
    await page.waitForTimeout(400);
    expect(await position()).toEqual(paused);
    expect(still.equals(await logo.screenshot())).toBe(true);
    await toggle.click();
    await page.waitForTimeout(650);
    expect(still.equals(await logo.screenshot())).toBe(false);
  });
}

