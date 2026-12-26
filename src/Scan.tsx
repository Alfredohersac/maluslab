import { useRef, useEffect, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { type View, segment, reconstruct, stl } from "./reconstruct";
import {
  make,
  material,
  materials,
  library,
  type Item,
  type Vec,
} from "./data";
import { Field } from "./Inspector";
import { Shape } from "./Scene";
import { useText } from "./i18n";
import { CameraFeed } from "./Capture";

function read(src: ImageBitmap | HTMLVideoElement, angle: number) {
  const w = src instanceof HTMLVideoElement ? src.videoWidth : src.width,
    h = src instanceof HTMLVideoElement ? src.videoHeight : src.height;
  if (!w || !h) throw Error("Camera unavailable");
  const c = document.createElement("canvas");
  c.width = c.height = 192;
  const ctx = c.getContext("2d")!;
  ctx.drawImage(src, 0, 0, 192, 192);
  return segment(ctx.getImageData(0, 0, 192, 192).data, 192, w / h, angle);
}
const angles = [0, 90, 45, 135, 22.5, 67.5, 112.5, 157.5];
export function Scan({ add }: { add: (o: Item) => void }) {
  const tr = useText(),
    [views, set] = useState<View[]>([]),
    [current, select] = useState(0),
    [camera, start] = useState(false);
  const video = useRef<HTMLVideoElement>(null),
    canvas = useRef<HTMLCanvasElement>(null);
  const [sample, preview] = useState<Item>(),
    [err, error] = useState(""),
    [erase, tool] = useState(false),
    [busy, wait] = useState(false);
  const [reference, width] = useState<number>();
  const v = views[current];
  const overrides = useRef<Partial<Item>>({});
  function adjust(fields: Partial<Item>) {
    Object.assign(overrides.current, fields);
    if (sample) preview({ ...sample, ...fields });
  }
  function build(all: View[], w = reference) {
    try {
      error("");
      const a = reconstruct(all);
      const o = make(a.type),
        x = w ?? o.size[0];
      const ratio = [1, a.ratio, a.depth],
        max = Math.max(...ratio);
      if (x * max > 3) throw Error("3 m");
      const size = ratio.map((r) => Math.max(0.001, x * r)) as Vec;
      preview({
        ...o,
        size,
        color: a.color,
        mesh: a.mesh,
        wall: 0,
        fill: a.fraction,
        kind: "Scan",
        ...overrides.current,
      });
    } catch (e) {
      preview(undefined);
      error(tr(e instanceof Error ? e.message : String(e)));
    }
  }
  function change(all: View[], index: number) {
    set(all);
    select(Math.max(0, index));
    if (all.length) build(all);
    else {
      preview(undefined);
      error("");
      width(undefined);
      overrides.current = {};
    }
  }
  async function load(files?: File[]) {
    wait(true);
    try {
      const all = [...views];
      if (files) {
        for (const f of files.slice(0, 8 - all.length)) {
          if (f.size > 24e6) throw Error("24 MB");
          const image = await createImageBitmap(f);
          try {
            all.push(read(image, angles[all.length]));
          } finally {
            image.close();
          }
        }
      } else if (video.current && all.length < 8)
        all.push(read(video.current, angles[all.length]));
      change(all, all.length - 1);
    } catch {
      error(tr("Import failed"));
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    if (!canvas.current || !v) return;
    const ctx = canvas.current.getContext("2d")!,
      img = ctx.createImageData(v.size, v.size);
    img.data.set(v.pixels);
    v.mask.forEach((x, i) => {
      if (x) {
        img.data[i * 4] *= 0.55;
        img.data[i * 4 + 1] = Math.min(255, 80 + img.data[i * 4 + 1]);
        img.data[i * 4 + 2] = 255;
      }
    });
    ctx.putImageData(img, 0, 0);
  }, [v]);
  function paint(e: React.PointerEvent<HTMLCanvasElement>) {
    if (
      !e.buttons ||
      (!e.currentTarget.hasPointerCapture(e.pointerId) &&
        e.type === "pointermove")
    )
      return;
    const el = e.currentTarget,
      b = el.getBoundingClientRect();
    el.setPointerCapture(e.pointerId);
    const x = Math.floor(((e.clientX - b.left) * v.size) / b.width),
      y = Math.floor(((e.clientY - b.top) * v.size) / b.height);
    const mask = v.mask.slice();
    for (let j = Math.max(0, y - 4); j <= Math.min(v.size - 1, y + 4); j++)
      mask.fill(
        erase ? 0 : 1,
        j * v.size + Math.min(v.size, Math.max(0, x - 4)),
        j * v.size + Math.max(0, Math.min(v.size, x + 5)),
      );
    set(views.map((a) => (a === v ? { ...v, mask } : a)));
  }
  return (
    <div className="capture">
      <p>{tr("Plain background")} · 0° → 90° → 45° → 135°</p>
      <input
        aria-label={tr("Upload images")}
        type="file"
        accept="image/*"
        multiple
        disabled={busy || views.length >= 8}
        onChange={(e) => {
          load(Array.from(e.target.files ?? []));
          e.target.value = "";
        }}
      />
      <button className="wide" onClick={() => start(!camera)}>
        {tr(camera ? "Close" : "Camera")}
      </button>
      {camera && (
        <>
          <CameraFeed video={video} />
          <button
            disabled={views.length >= 8}
            className="wide"
            onClick={() => load()}
          >
            {tr("Capture")} · {angles[views.length]}°
          </button>
        </>
      )}
      {v && (
        <>
          <div className="compareBar">
            {views.map((a, i) => (
              <button
                key={i}
                className={a === v ? "chosen" : ""}
                onClick={() => select(i)}
              >
                {i + 1} · {a.angle}°
              </button>
            ))}
            <button
              onClick={() =>
                change(
                  views.filter((a) => a !== v),
                  0,
                )
              }
            >
              {tr("Delete")}
            </button>
          </div>
          <div className="scanPair">
            <canvas
              width="192"
              height="192"
              ref={canvas}
              aria-label={tr("Mask")}
              style={{ aspectRatio: String(v.aspect) }}
              onPointerDown={paint}
              onPointerMove={paint}
              onPointerUp={() => build(views)}
            />
            {sample && (
              <div className="scanPreview">
                <Canvas
                  frameloop="demand"
                  dpr={1}
                  camera={{ position: [1.5, 1.1, 2], fov: 42 }}
                >
                  <ambientLight intensity={1.8} />
                  <directionalLight position={[2, 4, 1]} intensity={2} />
                  <group scale={1 / Math.max(...sample.size)}>
                    <Shape o={sample} />
                  </group>
                  <OrbitControls makeDefault />
                </Canvas>
              </div>
            )}
          </div>
          <div className="compareBar">
            <button
              className={!erase ? "chosen" : ""}
              onClick={() => tool(false)}
            >
              + {tr("Mask")}
            </button>
            <button
              className={erase ? "chosen" : ""}
              onClick={() => tool(true)}
            >
              − {tr("Mask")}
            </button>
            <button onClick={() => build(views)}>{tr("Rebuild")}</button>
          </div>
          <label className="field">
            {tr("Threshold")}
            <input
              type="range"
              min="3"
              max="210"
              value={v.threshold}
              onChange={(e) => {
                const n = segment(
                  v.pixels,
                  v.size,
                  v.aspect,
                  v.angle,
                  +e.target.value,
                );
                change(
                  views.map((a) => (a === v ? n : a)),
                  current,
                );
              }}
            />
          </label>
          {current > 0 && (
            <Field
              label="Angle"
              value={v.angle}
              max={359}
              unit="°"
              set={(angle) =>
                change(
                  views.map((a) => (a === v ? { ...a, angle } : a)),
                  current,
                )
              }
            />
          )}
        </>
      )}
      {err && <p role="alert">{err}</p>}
      {sample && (
        <>
          <p>
            {tr("Shape estimate")} · {tr("Low confidence")} ·{" "}
            {sample.mesh!.length / 9} △
          </p>
          <select
            aria-label={tr("Object")}
            value={sample.name}
            onChange={(e) =>
              adjust({
                name: e.target.value,
                material: library[e.target.value][1],
              })
            }
          >
            {Object.keys(library).map((n) => (
              <option key={n} value={n}>
                {tr(n)}
              </option>
            ))}
          </select>
          <select
            aria-label={tr("Material")}
            value={sample.material}
            onChange={(e) => adjust({ material: e.target.value })}
          >
            {Object.keys(materials).map((n) => (
              <option key={n} value={n}>
                {tr(n)}
              </option>
            ))}
          </select>
          <input
            type="color"
            aria-label={tr("Color")}
            value={sample.color}
            onChange={(e) => adjust({ color: e.target.value })}
          />
          <Field
            label="Reference width"
            value={sample.size[0]}
            min={0.001}
            max={3}
            unit="m"
            set={(x) => {
              const size = sample.size.map(
                (y) => (x * y) / sample.size[0],
              ) as Vec;
              if (Math.min(...size) < 0.001 || Math.max(...size) > 3) {
                error("0.001 – 3 m");
                return;
              }
              width(x);
              error("");
              preview({ ...sample, size });
            }}
          />
          <Field
            label="Depth"
            value={sample.size[2]}
            min={0.001}
            max={3}
            unit="m"
            set={(x) =>
              preview({ ...sample, size: [sample.size[0], sample.size[1], x] })
            }
          />
          <p>
            {tr(reference ? "Calibrated" : "Default size")} ·{" "}
            {sample.size.map((n) => n.toFixed(3)).join(" × ")} m ·{" "}
            {tr("Assumptions")}
          </p>
          <button
            className="wide"
            onClick={() => {
              const a = document.createElement("a");
              a.href = URL.createObjectURL(new Blob([stl(sample)]));
              a.download = "MALUS-scan.stl";
              a.click();
              setTimeout(() => URL.revokeObjectURL(a.href), 2000);
            }}
          >
            STL · mm ↓
          </button>
          <button
            className="wide chosen"
            onClick={() => {
              start(false);
              add(material(sample, sample.material));
            }}
          >
            {tr("Add object")}
          </button>
        </>
      )}
    </div>
  );
}
