import { test, expect } from "@playwright/test";
import { locales, slugs, urlFor, pageTitle } from "../src/routes";

test("Every localized page has matching static HTML, alternates and sitemap entries", async ({
  request,
}) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  const origin = "https://maluslab.tech";
  const descriptions = new Set<string>();
  for (const lang of locales) {
    for (let id = -1; id < slugs.length; ++id) {
      const path = urlFor(lang, id);
      const response = await request.get(path);
      expect(response.ok()).toBeTruthy();
      const html = await response.text();
      expect(xml).toContain("<loc>" + origin + path + "</loc>");
      expect(html).toContain('<html lang="' + lang + '">');
      expect(html).toContain("<title>" + pageTitle(lang, id) + "</title>");
      expect(html).toContain('rel="canonical" href="' + origin + path + '"');
      for (const code of [...locales, "x-default" as const]) {
        const target = urlFor(code === "x-default" ? "en" : code, id);
        expect(html).toContain(
          'hreflang="' + code + '" href="' + origin + target + '"',
        );
      }
      const description = html.match(
        /name="description" content="([^"]+)"/,
      )?.[1];
      expect(description).toBeTruthy();
      descriptions.add(description!);
      if (id < 0) {
        const schema = JSON.parse(
          html
            .split('<script type="application/ld+json">')[1]
            .split("</script>")[0],
        );
        expect(schema.name).toBe("MALUS Lab");
        expect(schema.mainEntity.name).toBe(schema.name);
        expect(html).toContain("<p>" + description + "</p>");
        expect(description).toContain(schema.name);
      }
      if (id < 0)
        for (const slug of slugs)
          expect(html).toContain('href="' + path + slug + '/"');
    }
  }
  expect(descriptions.size).toBe(30);
});

test("Localized routes open the correct lab and root always opens in English", async ({
  page,
}) => {
  for (const [path, lang, label] of [
    ["/az/pendulum/", "az", "Rəqqas"],
    ["/ru/collision/", "ru", "Столкнов"],
  ]) {
    await page.goto(path);
    await expect(page.locator(".play")).toBeVisible({ timeout: 60000 });
    await expect(page.locator("html")).toHaveAttribute("lang", lang);
    await expect(page.locator(".project")).toContainText(
      new RegExp(label, "i"),
    );
    await page.locator(".play").click();
    await expect(page.locator(".time")).not.toHaveText(/^0[.,]000 s/);
  }
  await page.goto("/");
  await expect(page.locator(".languages [aria-pressed=true]")).toHaveText("EN");
});
