import * as T from "three";
import { Simulation } from "./physics";
import { materials, type Project } from "./data";
import { translate as tr } from "./i18n";

// Fallback tracker for a saturated magenta reference patch.
export function marker(pixels: Uint8ClampedArray, w: number, h: number) {
  let n = 0,
    x = 0,
    y = 0,
    x2 = 0,
    y2 = 0,
    xy = 0;
  for (let i = 0; i < w * h; i++) {
    const [a, b] = [i % w, Math.floor(i / w)],
      r = pixels[i * 4],
      g = pixels[i * 4 + 1],
      blue = pixels[i * 4 + 2];
    if (
      r > 125 &&
      blue > 95 &&
      r > 1.65 * g &&
      blue > 1.55 * g &&
      Math.abs(r - blue) < 110
    ) {
      n++;
      x += a;
      y += b;
      x2 += a * a;
      y2 += b * b;
      xy += a * b;
    }
  }
  if (n < 30 || n > 0.65 * w * h) return;
  x /= n;
  y /= n;
  x2 = x2 / n - x * x;
  y2 = y2 / n - y * y;
  xy = xy / n - x * y;
  if (x2 + y2 > n * 1.3) return;
  return {
    x: x / w,
    y: y / h,
    angle: 0.5 * Math.atan2(2 * xy, x2 - y2),
    scale: Math.sqrt(n / (w * h)),
  };
}
export async function immersive(
  p: Project,
  index: number,
  original: T.Object3D,
  stop: (s: XRSession | null) => void,
) {
  const overlay = document.createElement("div");
  overlay.style.cssText =
    "position:fixed;inset:0;z-index:2147483647;pointer-events:none;color:white;padding:16px";
  const hint = document.createElement("div"),
    close = document.createElement("button");
  hint.textContent = tr("Aim at a surface");
  hint.style.cssText = "background:#071421cc;border-radius:10px;padding:12px";
  close.style.cssText =
    "pointer-events:auto;background:#0c243b;position:absolute;right:20px;bottom:30px";
  close.textContent = "× " + tr("Close");
  const controls = document.createElement("div");
  controls.className = "compareBar";
  controls.style.cssText =
    "position:absolute;left:15px;bottom:80px;pointer-events:auto;display:none;background:#081729;padding:8px;border-radius:10px";
  const pause = document.createElement("button"),
    reset = document.createElement("button"),
    relocate = document.createElement("button");
  pause.textContent = tr("Pause");
  reset.textContent = tr("Restart");
  relocate.textContent = tr("Move");
  controls.append(pause, reset, relocate);
  overlay.append(hint, controls, close);
  overlay.addEventListener("beforexrselect", (e) => e.preventDefault());
  overlay.dataset.xr = "active";
  document.body.append(overlay);
  let renderer: T.WebGLRenderer | undefined,
    sim: Simulation | undefined,
    source: XRHitTestSource | undefined,
    anchor: XRAnchor | undefined,
    session: XRSession | undefined;
  let active = true,
    revision = 0;
  const resources: Array<{ dispose: () => void }> = [];
  function cleanup() {
    if (!active) return;
    active = false;
    if (session) session.onselect = () => {};
    renderer?.setAnimationLoop(null);
    try {
      source?.cancel();
    } catch {}
    resources.forEach((a) => a.dispose());
    try {
      anchor?.delete();
    } catch {}
    sim?.dispose();
    renderer?.dispose();
    overlay.remove();
    stop(null);
  }
  try {
    session = await navigator.xr!.requestSession("immersive-ar", {
      requiredFeatures: ["hit-test"],
      optionalFeatures: ["anchors", "dom-overlay"],
      domOverlay: { root: overlay },
    });
    session.addEventListener("end", cleanup, { once: true });
    stop(session);
    if (!active) return;
    close.onclick = () => session?.end();
    const gl = (renderer = new T.WebGLRenderer({
      antialias: true,
      alpha: true,
    }));
    gl.xr.enabled = true;
    gl.xr.setReferenceSpaceType("local");
    await gl.xr.setSession(session);
    if (!active) return;
    const viewer = await session.requestReferenceSpace("viewer");
    if (!active) return;
    source = await session.requestHitTestSource!({ space: viewer });
    if (!active) {
      source?.cancel();
      return;
    }
    if (!source) throw Error("hit-test");
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera();
    const ring = new T.Mesh(
      new T.RingGeometry(0.07, 0.083, 48).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({ color: "#00d4ff", side: T.DoubleSide }),
    );
    ring.matrixAutoUpdate = false;
    ring.visible = false;
    resources.push(ring.geometry, ring.material);
    scene.add(ring);
    const group = new T.Group();
    group.visible = false;
    group.matrixAutoUpdate = false;
    scene.add(group);
    const body = original.clone(true);
    group.add(body);
    scene.add(new T.HemisphereLight(0xffffff, 0x627591, 2));
    const sun = new T.DirectionalLight(0xffffff, 2);
    sun.position.set(1, 3, 2);
    scene.add(sun);
    const lab = (sim = new Simulation(p)),
      o = p.items[index],
      initial = lab.frames[0].values[index];
    const k = 0.6 / Math.max(0.6, initial.height, ...o.size);
    body.scale.multiplyScalar(k);
    let hit: XRHitTestResult | undefined,
      elapsed = 0,
      last = 0,
      paused = false,
      place = false;
    const restart = () => {
      elapsed = 0;
      last = 0;
      lab.index = 0;
      paused = false;
      pause.textContent = tr("Pause");
      body.visible = true;
      group.children.slice(1).forEach((m) => (m.visible = false));
    };
    pause.onclick = () => {
      paused = !paused;
      last = 0;
      pause.textContent = tr(paused ? "Play" : "Pause");
    };
    reset.onclick = restart;
    relocate.onclick = () => {
      revision++;
      anchor?.delete();
      anchor = undefined;
      group.visible = false;
      controls.style.display = "none";
      hint.textContent = tr("Aim at a surface");
      restart();
    };
    session.onselect = () => {
      if (hit && ring.visible) {
        place = true;
        group.matrix.copy(ring.matrix);
      }
    };
    gl.setAnimationLoop((time, frame) => {
      if (!frame || !active) return;
      const space = gl.xr.getReferenceSpace();
      if (!space) return;
      hit = frame.getHitTestResults(source!)[0];
      const pose = hit?.getPose(space);
      ring.visible = !!pose && !group.visible;
      if (pose) ring.matrix.fromArray(pose.transform.matrix);
      if (place) {
        place = false;
        group.visible = true;
        restart();
        controls.style.display = "flex";
        const version = ++revision;
        hint.textContent = tr("Running");
        if (
          hit?.createAnchor &&
          pose &&
          new T.Vector3()
            .setFromMatrixPosition(group.matrix)
            .distanceTo(new T.Vector3().setFromMatrixPosition(ring.matrix)) <
            0.025
        )
          hit
            .createAnchor()
            .then((a) => {
              if (active && version === revision) anchor = a;
              else a.delete();
            })
            .catch(() => {});
      }
      if (group.visible) {
        if (anchor) {
          const pos = frame.getPose(anchor.anchorSpace, space);
          if (pos) group.matrix.fromArray(pos.transform.matrix);
        }
        group.matrixWorldNeedsUpdate = true;
        if (!paused && last) elapsed += Math.min(125, Math.max(0, time - last));
        last = time;
        const end = Math.min(3600, lab.index + 8, Math.floor(elapsed * 0.06));
        while (lab.index < end && !lab.fault) lab.next();
        const r = lab.frames[lab.index].values[index];
        if (lab.index >= 3600 || lab.fault) paused = true;
        hint.textContent =
          tr(paused ? "Paused" : "Running") +
          " · " +
          (lab.index / 60).toFixed(2) +
          " s · " +
          r.speed.toFixed(2) +
          " m/s";
        body.quaternion.fromArray(r.q);
        body.position.set(
          (r.p[0] - initial.p[0]) * k,
          (r.height + o.size[1] / 2) * k,
          (r.p[2] - initial.p[2]) * k,
        );
        if (r.broken && lab.fracture) {
          body.visible = false;
          r.pieces?.forEach((a, j) => {
            let m = group.children[j + 1];
            if (!m) {
              const geo = new T.BufferGeometry();
              geo.setAttribute(
                "position",
                new T.Float32BufferAttribute(lab.fracture!.parts[j].mesh, 3),
              );
              geo.computeVertexNormals();
              m = new T.Mesh(
                geo,
                new T.MeshStandardMaterial({ color: materials[o.material][3] }),
              );
              m.scale.setScalar(k);
              resources.push(geo, (m as T.Mesh).material as T.Material);
              group.add(m);
            }
            m.visible = true;
            m.position
              .set(a.p[0] - initial.p[0], a.p[1], a.p[2] - initial.p[2])
              .multiplyScalar(k);
            m.quaternion.fromArray(a.q);
          });
        }
      }
      ring.matrixWorldNeedsUpdate = true;
      gl.render(scene, camera);
    });
  } catch (e) {
    if (session) await session.end().catch(() => {});
    cleanup();
    throw e;
  }
}
