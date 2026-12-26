import { test, expect } from "@playwright/test";
test("permission retry, live marker loss and recovery, immersive placement and cleanup", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => {
    console.log(e.message);
    errors.push(e.message);
  });
  page.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 200));
  });
  await page.addInitScript(() => {
    const w = window as any;
    let attempt = 0;
    w.markerOn = true;
    w.cleaned = 0;
    navigator.mediaDevices.getUserMedia = async () => {
      if (!attempt++) throw new DOMException("Denied", "NotAllowedError");
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 240;
      const ctx = canvas.getContext("2d")!;
      const id = setInterval(() => {
        ctx.fillStyle = "#eee";
        ctx.fillRect(0, 0, 240, 240);
        ctx.fillStyle = "#ff00ff";
        if (w.markerOn) ctx.fillRect(70, 100, 80, 40);
      }, 50);
      const stream = canvas.captureStream(20);
      const track = stream.getTracks()[0],
        stop = track.stop.bind(track);
      track.stop = () => {
        clearInterval(id);
        stop();
        w.cleaned++;
      };
      return stream;
    };
    w.XRWebGLBinding = undefined;
    w.XRWebGLLayer = class {
      framebufferWidth = 320;
      framebufferHeight = 320;
      framebuffer = null;
      getViewport() {
        return { x: 0, y: 0, width: 320, height: 320 };
      }
    };
    WebGL2RenderingContext.prototype.makeXRCompatible = async () => {};
    const matrix = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
    const pose = {
      transform: { matrix: [...matrix.slice(0, 12), 0, -0.25, -1, 1] },
    };
    const frame = {
      getViewerPose: () => ({
        views: [
          {
            transform: { matrix },
            projectionMatrix: [
              1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1, -1, 0, 0, -0.2, 0,
            ],
          },
        ],
      }),
      getHitTestResults: () => [
        {
          getPose: () => pose,
          createAnchor: async () => ({
            anchorSpace: {},
            delete() {
              w.deleted = (w.deleted || 0) + 1;
            },
          }),
        },
      ],
      getPose: () => {
        w.anchored = true;
        return pose;
      },
    };
    class Session extends EventTarget {
      enabledFeatures = [];
      inputSources = [];
      environmentBlendMode = "alpha-blend";
      requestAnimationFrame(cb: any) {
        return requestAnimationFrame((t) => cb(t, frame));
      }
      cancelAnimationFrame(id: number) {
        cancelAnimationFrame(id);
      }
      async requestReferenceSpace() {
        return {};
      }
      async requestHitTestSource() {
        return {
          cancel() {
            w.cancelled = true;
          },
        };
      }
      updateRenderState() {}
      async end() {
        this.dispatchEvent(new Event("end"));
      }
    }
    Object.defineProperty(navigator, "xr", {
      value: {
        addEventListener() {},
        removeEventListener() {},
        isSessionSupported: async () => true,
        requestSession: async () => {
          if (w.denyXR) throw Error("denied");
          return (w.session = new Session());
        },
      },
    });
  });
  await page.goto("/lab.html");
  await page.getByTitle("Tools", { exact: true }).click();
  const d = page.getByRole("dialog"),
    btn = (name: string) => d.getByRole("button", { name, exact: true });
  await btn("AR").click();
  await btn("Retry").click();
  await btn("Marker").click();
  const ar = d.locator(".ar");
  await expect(ar).toHaveAttribute("data-tracked", "true", { timeout: 15000 });
  await page.evaluate(() => {
    (window as any).markerOn = false;
  });
  await expect(ar).toHaveAttribute("data-tracked", "false");
  await page.evaluate(() => {
    (window as any).markerOn = true;
  });
  await expect(ar).toHaveAttribute("data-tracked", "true");
  const xr = d.getByRole("button", { name: /WebXR/ });
  await xr.click();
  const overlay = page.locator("[data-xr]");
  await expect(overlay).toBeVisible();
  async function place() {
    await expect
      .poll(
        () =>
          page.evaluate(() => {
            const w = window as any;
            w.session?.onselect?.();
            return !!w.anchored;
          }),
        { timeout: 15000 },
      )
      .toBe(true);
    await expect(overlay).toContainText("Running");
  }
  await place();
  await overlay.getByText("Pause", { exact: true }).click();
  await expect(overlay).toContainText("Paused");
  await overlay.getByText("Restart", { exact: true }).click();
  await expect(overlay).toContainText("Running");
  await overlay.getByText("Move", { exact: true }).click();
  await page.evaluate(() => {
    (window as any).anchored = false;
  });
  await place();
  await overlay.getByText(/Close/).click();
  await expect(overlay).toHaveCount(0);
  await expect(ar).toHaveAttribute("data-tracked", "true");
  expect(
    await page.evaluate(() => [
      (window as any).deleted,
      (window as any).cancelled,
    ]),
  ).toEqual([2, true]);
  await page.evaluate(() => {
    (window as any).denyXR = true;
  });
  await xr.click();
  await expect(d.getByRole("alert")).toContainText("WebXR");
  await expect(ar).toHaveAttribute("data-tracked", "true");
  await d.getByTitle("Close").click();
  await expect
    .poll(() => page.evaluate(() => (window as any).cleaned))
    .toBeGreaterThanOrEqual(2);
  expect(errors).toEqual([]);
});
