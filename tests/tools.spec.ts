import { test, expect } from "@playwright/test";
test("new lab, model, report, assistant and comparison workflows", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => {
    console.log(e.message);
    errors.push(e.message);
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/lab.html");
  const title = (name: string) => page.getByTitle(name, { exact: true }),
    d = page.getByRole("dialog");
  const button = (name: string) => d.getByRole("button", { name, exact: true });
  async function open(name: string) {
    await title("Tools").click();
    await button(name).click();
  }
  async function close() {
    await d.getByTitle("Close").click();
  }
  await title("Play").waitFor();
  await page.waitForTimeout(800);
  await page.screenshot({ path: "../work/newhome.png" });
  for (const name of [
    "Incline",
    "Pendulum",
    "Spring",
    "Thermal",
    "Buoyancy",
    "Fracture",
  ]) {
    await page.locator(".extras").getByText(name, { exact: true }).click();
    await title("Step forward").click();
    await expect(page.locator(".time")).toContainText("0.017");
    await expect(page.locator(".config")).toContainText(name);
  }
  await page.locator(".left").getByText("Free fall", { exact: true }).click();
  await open("Newton");
  await d
    .locator("textarea")
    .fill(
      "Drop a 2 kg steel ball from 50 meters on Mars without air resistance",
    );
  await button("Start new experiment").click();
  await title("Pause").click();
  await expect(page.getByLabel("Mass", { exact: true })).toHaveValue("2");
  await open("RealityScript");
  await button("Apply").click();
  await title("Pause").click();
  await open("RealityScript");
  await button("Remove law").click();
  await open("Parallel realities");
  await button("Play").click();
  await page.waitForTimeout(650);
  await button("Pause").click();
  await page.screenshot({ path: "../work/compare.png" });
  await close();
  await open("Timelines");
  await d.getByText(/Branch ·/).click();
  await open("Timelines");
  await button("Compare").click();
  await expect(d.locator("article")).toHaveCount(2);
  await close();
  await open("Import mesh");
  await d.locator("input[type=file]").setInputFiles({
    name: "triangle.obj",
    mimeType: "text/plain",
    buffer: Buffer.from("v 0 0 0\nv 0 1 0\nv 1 0 1\nf 1 2 3"),
  });
  await button("Add object").click();
  await expect(page.getByLabel("Object name")).toHaveValue("triangle.obj");
  await open("Scan object");
  await d.locator("input[type=file]").setInputFiles("public/icon192.png");
  await button("Add object").click();
  await open("Analysis");
  await close();
  await page.locator(".left").getByText("Free fall", { exact: true }).click();
  await title("Play").click();
  await expect(page.locator(".impact")).toBeVisible({ timeout: 30000 });
  await title("Pause").click();
  await title("Settings").click();
  await d.locator("select").selectOption("az");
  await page.keyboard.press("Escape");
  const download = page.waitForEvent("download");
  await title("Alətlər").click();
  await button("PDF").click();
  const file = await download;
  await file.saveAs("../work/report.pdf");
  expect(file.suggestedFilename()).toBe("MALUS.pdf");
  expect(errors).toEqual([]);
});
test("embedded STL, GLTF and GLB imports", async ({ page }) => {
  await page.goto("/lab.html");
  const binary = Buffer.from(
    new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 1]).buffer,
  );
  const json = {
    asset: { version: "2.0" },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0 }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }],
    accessors: [
      {
        componentType: 5126,
        bufferView: 0,
        count: 3,
        type: "VEC3",
        min: [0, 0, 0],
        max: [1, 1, 1],
      },
    ],
    bufferViews: [{ buffer: 0, byteLength: 36 }],
    buffers: [{ byteLength: 36 }],
  };
  const source = JSON.stringify(json),
    bytes = Buffer.from(source.padEnd(Math.ceil(source.length / 4) * 4));
  const header = Buffer.from(
    new Uint32Array([
      0x46546c67,
      2,
      28 + bytes.length + 36,
      bytes.length,
      0x4e4f534a,
    ]).buffer,
  );
  const glb = Buffer.concat([
    header,
    bytes,
    Buffer.from(new Uint32Array([36, 0x004e4942]).buffer),
    binary,
  ]);
  const gltf = Buffer.from(
    JSON.stringify({
      ...json,
      buffers: [
        {
          byteLength: 36,
          uri:
            "data:application/octet-stream;base64," + binary.toString("base64"),
        },
      ],
    }),
  );
  const stl = Buffer.from(
    "solid a\nfacet normal 0 0 1\nouter loop\nvertex 0 0 0\nvertex 1 0 0\nvertex 0 1 1\nendloop\nendfacet\nendsolid a",
  );
  for (const [ext, buffer] of Object.entries({ stl, gltf, glb })) {
    await page.getByTitle("Tools").click();
    const d = page.getByRole("dialog");
    await d.getByText("Import mesh", { exact: true }).click();
    await d.locator("input[type=file]").setInputFiles({
      name: "sample." + ext,
      mimeType: "application/octet-stream",
      buffer,
    });
    await d.getByText("Add object", { exact: true }).click({ timeout: 25000 });
    await expect(page.getByLabel("Object name")).toHaveValue("sample." + ext);
  }
});
