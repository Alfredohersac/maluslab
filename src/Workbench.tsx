import { useState, useRef, useEffect } from "react";
import {
  Camera,
  Scan,
  Box,
  Code2,
  GitBranch,
  Columns2,
  FileDown,
  Image,
  BrainCircuit,
  Glasses,
  ChartSpline,
} from "lucide-react";
import { Canvas } from "@react-three/fiber";
import { immersive, marker } from "./xr";
import type { Group } from "three";
import { Shape, Imported } from "./Scene";
import { type Item, type Project } from "./data";
import { Simulation, rk4 } from "./physics";
import { useText } from "./i18n";
import { Capture, CameraFeed } from "./Capture";
import { report } from "./report";
import { Compare } from "./Compare";
import { Scan as Scanner } from "./Scan";
import { Timelines } from "./Timelines";
import { Editor, Newton, type Apply } from "./Assistant";
import {
  AreaChart,
  Area,
  Tooltip,
  XAxis,
  YAxis,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";

export const toolsList = [
  "Tools",
  "Scan object",
  "Import mesh",
  "Newton",
  "RealityScript",
  "Parallel realities",
  "Timelines",
  "PDF",
  "PNG",
  "AR",
  "Analysis",
];
const icons = [
  Camera,
  Scan,
  Box,
  BrainCircuit,
  Code2,
  Columns2,
  GitBranch,
  FileDown,
  Image,
  Glasses,
  ChartSpline,
];
function AR({ p, i }: { p: Project; i: number }) {
  const tr = useText(),
    video = useRef<HTMLVideoElement>(null);
  const [pos, move] = useState([50, 45]),
    [size, resize] = useState(1),
    [rot, rotate] = useState(0.4),
    o = p.items[i];
  const object = useRef<Group>(null),
    session = useRef<XRSession | null>(null);
  const mounted = useRef(true);
  const [support, cap] = useState(false),
    [track, tracking] = useState(false),
    [found, lock] = useState(false),
    [xr, running] = useState(false),
    [err, error] = useState(false);
  useEffect(() => {
    mounted.current = true;
    navigator.xr
      ?.isSessionSupported("immersive-ar")
      .then(cap)
      .catch(() => {});
    return () => {
      mounted.current = false;
      session.current?.end().catch(() => {});
    };
  }, []);
  useEffect(() => {
    if (!track || xr) return;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 128;
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    const id = setInterval(() => {
      const v = video.current;
      if (!v?.videoWidth || v.readyState < 2) {
        lock(false);
        return;
      }
      const d = Math.min(v.videoWidth, v.videoHeight);
      ctx.drawImage(
        v,
        (v.videoWidth - d) / 2,
        (v.videoHeight - d) / 2,
        d,
        d,
        0,
        0,
        128,
        128,
      );
      const point = marker(ctx.getImageData(0, 0, 128, 128).data, 128, 128);
      lock(!!point);
      if (point) {
        move([point.x * 100, point.y * 100]);
        resize(Math.min(2, Math.max(0.2, point.scale * 6)));
        rotate(point.angle);
      }
    }, 80);
    return () => clearInterval(id);
  }, [track, xr]);
  async function enter() {
    if (!object.current || xr) return;
    play(false);
    running(true);
    error(false);
    try {
      await immersive(p, i, object.current, (s) => {
        if (!mounted.current) {
          s?.end().catch(() => {});
          return;
        }
        session.current = s;
        running(!!s);
      });
    } catch {
      running(false);
      error(true);
    }
  }
  const [s] = useState(() => new Simulation(p));
  const [idx, set] = useState(0),
    [run, play] = useState(false);
  useEffect(() => () => s.dispose(), [s]);
  useEffect(() => {
    if (!run || xr || (track && !found)) return;
    const id = setInterval(() => {
      s.next();
      set(s.index);
      if (s.index >= 3600 || s.fault) play(false);
    }, 1000 / 60);
    return () => clearInterval(id);
  }, [run, xr, track, found]);
  const r = s.frames[idx].values[i],
    initial = s.frames[0].values[i];
  const d = Math.max(1, initial.height);
  return (
    <>
      <div className="compareBar">
        {support && (
          <button className="chosen" disabled={xr} onClick={enter}>
            WebXR · {tr("Surface")}
          </button>
        )}
        <button
          className={track ? "chosen" : ""}
          onClick={() => {
            lock(false);
            tracking(!track);
          }}
        >
          {tr("Marker")}
        </button>
      </div>
      {err && <p role="alert">WebXR · {tr("Camera unavailable")}</p>}
      <p>
        {track ? (
          <>
            <span style={{ color: "#ff00ff" }}>▰ </span>
            {tr("Marker help")} · {found ? "✓" : "…"}
          </>
        ) : (
          tr("Camera overlay")
        )}
      </p>
      <div
        className="ar"
        data-tracked={track && found}
        onPointerDown={(e) => {
          if (track) return;
          const b = e.currentTarget.getBoundingClientRect();
          move([
            ((e.clientX - b.left) / b.width) * 100,
            ((e.clientY - b.top) / b.height) * 100,
          ]);
        }}
      >
        {!xr && <CameraFeed video={video} />}
        <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
          <Canvas frameloop="demand" camera={{ position: [0, 0, 4], fov: 75 }}>
            <ambientLight intensity={1.7} />
            <directionalLight position={[1, 3, 4]} intensity={4} />
            <group
              visible={!track || found}
              position={[
                (pos[0] - 50) * 0.061386 + (r.p[0] - initial.p[0]) / d,
                (50 - pos[1]) * 0.061386 +
                  ((r.height - initial.height) * 1.7) / d,
                0,
              ]}
              rotation={track ? [0, 0, -rot] : [0.22, rot, 0]}
              scale={size / Math.max(...o.size)}
            >
              <group quaternion={r.q} visible={!r.broken}>
                <group ref={object}>
                  <Shape o={o} />
                </group>
              </group>
              {r.pieces?.map((a, k) => (
                <mesh
                  key={k}
                  position={[a.p[0] - r.p[0], a.p[1] - r.p[1], a.p[2] - r.p[2]]}
                  quaternion={a.q}
                >
                  <Imported data={s.fracture!.parts[k].mesh} />
                  <meshStandardMaterial color="#9ecbff" />
                </mesh>
              ))}
            </group>
          </Canvas>
        </div>
      </div>
      <div className="compareBar">
        <button className="chosen" onClick={() => play(!run)}>
          {tr(run ? "Pause" : "Play")}
        </button>
        <button
          onClick={() => {
            play(false);
            s.index = 0;
            set(0);
          }}
        >
          {tr("Restart")}
        </button>
        {s.frames[idx].t.toFixed(2)} s
      </div>
      <label className="field">
        Zoom
        <input
          type="range"
          min=".2"
          max="3"
          step=".01"
          value={size}
          onChange={(e) => resize(+e.target.value)}
        />
      </label>
      <label className="field">
        ↻
        <input
          type="range"
          min="0"
          max="6.28"
          step=".01"
          value={rot}
          onChange={(e) => rotate(+e.target.value)}
        />
      </label>
    </>
  );
}
function Analysis({ s, i }: { s: Simulation; i: number }) {
  const tr = useText(),
    [key, pick] = useState("speed"),
    [width, zoom] = useState(Math.max(1, s.index)),
    [left, pan] = useState(0);
  const series = {
    speed: "Speed",
    height: "Height",
    acc: "Acceleration",
    force: "Force",
    temp: "Temperature",
    ke: "Kinetic",
    pe: "Potential",
    total: "Total",
    momentum: "Momentum",
  };
  const data = s.frames
    .slice(left, left + width + 1)
    .map((f) => ({ t: +f.t.toFixed(3), ...f.values[i] }));
  const r = s.frames[s.index].values[i],
    m = s.project.items[i].mass;
  const momentum = (j: number) =>
    [0, 1, 2]
      .map((k) =>
        s.frames[j].values
          .reduce((a, b, l) => a + b.v[k] * s.project.items[l].mass, 0)
          .toFixed(3),
      )
      .join(", ");
  const energy = (j: number) =>
    s.frames[j].values.reduce((a, b) => a + b.ke, 0);
  return (
    <>
      <Solver />
      <select value={key} onChange={(e) => pick(e.target.value)}>
        {Object.entries(series).map(([k, n], j) => (
          <option key={k} value={k}>
            {tr(n)} (
            {["m/s", "m", "m/s²", "N", "K", "J", "J", "J", "kg·m/s"][j]})
          </option>
        ))}
      </select>
      <div style={{ height: 250 }}>
        <ResponsiveContainer>
          <AreaChart data={data}>
            <CartesianGrid stroke="#263349" />
            <XAxis dataKey="t" />
            <YAxis />
            <Tooltip contentStyle={{ background: "#0a121c" }} />
            <Area
              type="linear"
              dataKey={key}
              stroke="#00d4ff"
              fill="#16455c"
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <label className="field">
        Zoom
        <input
          type="range"
          min="1"
          max={Math.max(s.index, 1)}
          value={width}
          onChange={(e) => {
            zoom(+e.target.value);
            pan(0);
          }}
        />
      </label>
      <label className="field">
        ↔ t (s)
        <input
          type="range"
          min="0"
          max={Math.max(0, s.index - width)}
          value={left}
          onChange={(e) => pan(+e.target.value)}
        />
      </label>
      <output>
        Eₖ = ½ × {m.toPrecision(4)} × {r.speed.toFixed(3)}² = {r.ke.toFixed(3)}{" "}
        J<br />
        Σp₀ = ({momentum(0)}) kg·m/s
        <br />
        Σp = ({momentum(s.index)}) kg·m/s
        <br />
        ΔΣEₖ = {(energy(s.index) - energy(0)).toFixed(3)} J
      </output>
    </>
  );
}
type Props = {
  tool: string;
  open: (n: string) => void;
  sim: Simulation;
  i: number;
  apply: Apply;

  add: (o: Item) => void;
};
export default function Workbench({
  tool,
  open,
  sim,
  i,
  apply,

  add,
}: Props) {
  const p = sim.project,
    tr = useText();
  if (tool === "Tools")
    return (
      <div className="library">
        {toolsList.slice(1).map((n, j) => {
          const Icon = icons[j + 1];
          if ((!p.items.length && j > 1) || (p.lab && [0, 1, 3].includes(j)))
            return null;
          return (
            <button
              key={n}
              onClick={() =>
                n === "PDF" || n === "PNG"
                  ? report(sim, i, n === "PNG")
                  : open(n)
              }
            >
              <Icon />
              {tr(n)}
            </button>
          );
        })}
      </div>
    );
  if (tool === "Analysis") return <Analysis s={sim} i={i} />;
  if (tool === "AR") return <AR p={p} i={i} />;
  if (tool === "Newton") return <Newton sim={sim} i={i} apply={apply} />;
  if (tool === "RealityScript") return <Editor p={p} i={i} apply={apply} />;
  if (tool === "Parallel realities") return <Compare p={p} i={i} />;
  if (tool === "Timelines") return <Timelines sim={sim} i={i} apply={apply} />;
  if (tool === "Scan object")
    return (
      <Scanner add={(o) => add({ ...o, pos: [p.items.length * 2, 10, 0] })} />
    );
  return (
    <Capture
      model={tool === "Import mesh"}
      add={(o) => add({ ...o, pos: [p.items.length * 2, 10, 0] })}
    />
  );
}
// A dimensionless independent benchmark, y' = -y, y(0)=1.
function Solver() {
  const tr = useText(),
    [step, change] = useState(0.2);
  let e = 1,
    b = 1,
    r = 1;
  const points = Array.from({ length: Math.floor(5 / step) + 1 }, (_, j) => {
    const t = +(step * j).toFixed(3),
      exact = Math.exp(-t);
    const row = {
      t,
      Euler: Math.abs(e - exact),
      Heun: Math.abs(b - exact),
      RK4: Math.abs(r - exact),
    };
    e -= step * e;
    b += step * (-b + (b * step) / 2);
    r = rk4(r, t, step, (_, y) => -y);
    return row;
  });
  return (
    <details>
      <summary>{tr("Numerical error")} · Euler / Heun / RK4</summary>
      <p>y′ = −y · y(0) = 1 · |yₙ − exp(−t)|</p>
      <label className="field">
        Δt = {step}
        <input
          type="range"
          min=".01"
          max=".5"
          step=".01"
          value={step}
          onChange={(e) => change(+e.target.value)}
        />
      </label>
      <div style={{ height: 200 }}>
        <ResponsiveContainer>
          <AreaChart data={points}>
            <CartesianGrid stroke="#253449" />
            <XAxis dataKey="t" />
            <YAxis width={70} tickFormatter={(n) => n.toExponential(1)} />
            <Tooltip contentStyle={{ background: "#0d1726" }} />
            {["Euler", "Heun", "RK4"].map((k, j) => (
              <Area
                key={k}
                type="linear"
                dataKey={k}
                fill="transparent"
                stroke={["#f99a67", "#bc88ff", "#00d4ff"][j]}
                isAnimationActive={false}
              />
            ))}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </details>
  );
}
