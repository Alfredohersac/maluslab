import * as T from "three";
import { useRef, useEffect, useState } from "react";
import {
  make,
  material,
  library,
  materials,
  type Item,
  type Vec,
} from "./data";
import { useText } from "./i18n";
import { Field } from "./Inspector";

export async function meshFile(file: File) {
  if (file.size > 12000000) throw Error("12 MB");
  const data = await file.arrayBuffer(),
    ext = file.name.toLowerCase().split(".").at(-1);
  let root: T.Object3D;
  if (ext === "obj") {
    const { OBJLoader } =
      await import("three/examples/jsm/loaders/OBJLoader.js");
    root = new OBJLoader().parse(new TextDecoder().decode(data));
  } else if (ext === "stl") {
    const { STLLoader } =
      await import("three/examples/jsm/loaders/STLLoader.js");
    if (data.byteLength < 84) throw Error("STL");
    root = new T.Mesh(new STLLoader().parse(data));
  } else if (ext === "gltf" || ext === "glb") {
    const { GLTFLoader } =
      await import("three/examples/jsm/loaders/GLTFLoader.js");
    const manager = new T.LoadingManager();
    manager.setURLModifier((url) => {
      if (!/^(data:|blob:)/.test(url)) throw Error("Embedded GLTF / GLB");
      return url;
    });
    root = (await new GLTFLoader(manager).parseAsync(data, "")).scene;
  } else throw Error("GLB / GLTF / OBJ / STL");
  root.updateMatrixWorld(true);
  const pts: T.Vector3[] = [];
  root.traverse((child) => {
    if (!(child instanceof T.Mesh)) return;
    const g = child.geometry,
      attr = g.attributes.position,
      idx = g.index;
    if (!attr || pts.length + (idx?.count ?? attr.count) > 90000)
      throw Error("30 000 △");
    for (let j = 0; j < (idx?.count ?? attr.count); j++)
      pts.push(
        new T.Vector3()
          .fromBufferAttribute(attr, idx ? idx.getX(j) : j)
          .applyMatrix4(child.matrixWorld),
      );
    g.dispose();
  });
  if (!pts.length) throw Error("0 △");
  const bounds = new T.Box3().setFromPoints(pts),
    size = bounds.getSize(new T.Vector3()),
    c = bounds.getCenter(new T.Vector3());
  const max = Math.max(...size.toArray());
  if (!max) throw Error("0 m");
  const o = make("Wooden cube");
  o.mesh = pts.flatMap((v) =>
    v
      .sub(c)
      .toArray()
      .map((x, j) => +(x / (size.getComponent(j) || 1)).toFixed(5)),
  );
  o.size = size.toArray().map((n) => Math.max(0.01, (0.3 * n) / max)) as Vec;
  o.name = file.name;
  o.customName = true;
  return material(o, "Plastic");
}
export function CameraFeed({
  video,
}: {
  video: React.RefObject<HTMLVideoElement | null>;
}) {
  const [attempt, retry] = useState(0);
  const [err, set] = useState(false),
    tr = useText();
  useEffect(() => {
    let live = true,
      stream: MediaStream | undefined;
    async function start() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });
        if (!live || !video.current)
          stream.getTracks().forEach((t) => t.stop());
        else {
          video.current.srcObject = stream;
          stream.getVideoTracks()[0]?.addEventListener(
            "ended",
            () => {
              if (live) set(true);
            },
            { once: true },
          );
        }
      } catch {
        if (live) set(true);
      }
    }
    start();
    return () => {
      live = false;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [attempt]);
  return err ? (
    <div style={{ position: "relative", zIndex: 2 }}>
      <p>{tr("Camera unavailable")}</p>
      <button
        onClick={(e) => {
          e.stopPropagation();
          set(false);
          retry((n) => n + 1);
        }}
      >
        {tr("Retry")}
      </button>
    </div>
  ) : (
    <video muted autoPlay playsInline ref={video} />
  );
}
export function Capture({
  add,
  model,
}: {
  add: (o: Item) => void;
  model: boolean;
}) {
  const tr = useText(),
    video = useRef<HTMLVideoElement>(null);
  const [camera, start] = useState(false),
    [err, error] = useState(""),
    [sample, preview] = useState<Item>(),
    [info, set] = useState(""),
    [type, choose] = useState("Glass cup");
  async function process(files?: File[]) {
    try {
      error("");
      preview(undefined);
      if (files && !files.length) return;
      if (files && model) {
        preview(await meshFile(files[0]));
        set(tr("Box approximation") + " · 0.30 m");
        return;
      }
    } catch (e) {
      error(
        tr("Import failed") +
          " · " +
          tr(e instanceof Error ? e.message : String(e)),
      );
    }
  }
  return (
    <div className="capture">
      <p>{tr(model ? "Embedded files only" : "Plain background")}</p>
      <input
        aria-label={tr(model ? "Import mesh" : "Upload images")}
        type="file"
        accept={model ? ".glb,.gltf,.obj,.stl" : "image/*"}
        multiple={!model}
        onChange={(e) => {
          process(Array.from(e.target.files ?? []));
          e.target.value = "";
        }}
      />
      {err && <p role="alert">{err}</p>}
      {sample && (
        <>
          <p>{info}</p>
          <select
            value={sample.material}
            onChange={(e) => preview(material(sample, e.target.value))}
          >
            {Object.keys(materials).map((n) => (
              <option key={n} value={n}>
                {tr(n)}
              </option>
            ))}
          </select>
          {sample.color && (
            <input
              type="color"
              value={sample.color}
              onChange={(e) => preview({ ...sample, color: e.target.value })}
            />
          )}
          <Field
            label="Reference width"
            value={sample.size[0]}
            unit="m"
            min={0.01}
            max={3}
            set={(w) => {
              const size = sample.size.map((v) =>
                Math.min(3, Math.max(0.01, (v * w) / sample.size[0])),
              ) as Vec;
              preview({
                ...sample,
                size,
                wall: Math.min(sample.wall, 0.4 * Math.min(...size)),
              });
            }}
          />
          <p>
            {sample.size.map((n) => n.toFixed(3)).join(" × ")} m ·{" "}
            {tr("Assumptions")}
          </p>
          <button
            className="wide chosen"
            onClick={() => add(material(sample, sample.material))}
          >
            {tr("Add object")}
          </button>
        </>
      )}
    </div>
  );
}
