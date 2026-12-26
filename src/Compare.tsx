import { useEffect, useMemo, useRef, useState } from "react";
import { Simulation } from "./physics";
import { type Project, planets, validate } from "./data";
import { Canvas } from "@react-three/fiber";
import { Grid, Line } from "@react-three/drei";
import { Shape, Imported } from "./Scene";
import { Field } from "./Inspector";
import { useText } from "./i18n";

export function snapshot(s: Simulation): Project {
  const p = structuredClone(s.project);

  const frame = s.frames[s.index];
  if (frame.values.some((x) => x.broken)) throw Error("Before impact");
  p.offset = (p.offset ?? 0) + frame.t;
  p.seed = frame.state;
  p.items.forEach((o, i) => {
    const r = frame.values[i];
    if (p.lab && p.mode !== "Fracture") return;
    o.pos = [...r.p];
    o.v = [...r.v];
    o.orientation = r.q;
    o.spin = r.spin;
  });
  return validate(p);
}
export function Compare({
  p,
  i,
  branch,
  alternatives,
}: {
  p: Project;
  i: number;
  branch?: Project;
  alternatives?: Project[];
}) {
  const tr = useText();
  const [cases, set] = useState<Project[]>(
    () =>
      alternatives ??
      (branch
        ? [branch, p]
        : [
            p,
            { ...p, planet: "Moon", g: 1.62 },
            { ...p, planet: "Mars", g: 3.71 },
          ]),
  );
  const sims = useMemo(() => cases.map((q) => new Simulation(q)), [cases]);
  const [run, play] = useState(false),
    [at, time] = useState(0),
    [angle, orbit] = useState(0.3),
    [zoom, scale] = useState(1);
  const drag = useRef(0);
  useEffect(() => () => sims.forEach((s) => s.dispose()), [sims]);
  useEffect(() => {
    if (!run) return;
    const start = performance.now(),
      base = sims[0].index;
    let id = 0;
    function tick(now: number) {
      const end = Math.min(
        3600,
        base + Math.floor((now - start) * 0.06),
        sims[0].index + 12,
      );
      for (const s of sims) while (s.index < end && !s.fault) s.next();
      time(end);
      if (end >= 3600 || sims.some((s) => s.fault)) play(false);
      else id = requestAnimationFrame(tick);
    }
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [run, sims]);
  function change(q: Project[]) {
    play(false);
    time(0);
    set(q);
  }
  const span = Math.max(
    2,
    ...cases.flatMap((q) =>
      q.items.map((a) => Math.max(a.pos[1] + 1, 2 * Math.abs(a.pos[0]))),
    ),
  );
  return (
    <>
      <div className="compareBar">
        <button
          className="chosen"
          onClick={() => {
            if (at >= 3600) return;
            play(!run);
          }}
        >
          {tr(run ? "Pause" : "Play")}
        </button>
        <button onClick={() => change([...cases])}>{tr("Restart")}</button>
        {!branch && !alternatives && (
          <select
            aria-label={tr("Parallel realities")}
            value={cases.length}
            onChange={(e) =>
              change(
                Array.from(
                  { length: +e.target.value },
                  (_, j) => cases[j] ?? { ...p, planet: "Custom", g: 5 },
                ),
              )
            }
          >
            {[2, 3, 4].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        )}
        <span>{(at / 60).toFixed(2)} s</span>
        <input
          aria-label="Zoom"
          type="range"
          min=".3"
          max="2"
          step=".1"
          value={zoom}
          onChange={(e) => scale(+e.target.value)}
        />
      </div>
      <div className={"parallel count" + sims.length}>
        {sims.map((s, j) => {
          const f = s.frames[s.index],
            r = f.values[i] ?? f.values[0],
            q = cases[j],
            e = s.events.find(
              (e) => e.id === (q.items[i] ?? q.items[0]).id && e.t <= f.t,
            );
          const trail = s.frames
            .slice(0, s.index + 1)
            .filter((_, k) => k % Math.max(1, Math.floor(at / 120)) === 0)
            .map((a) => (a.values[i] ?? a.values[0]).p);
          return (
            <article key={j}>
              <b>
                {alternatives
                  ? q.name
                  : branch
                    ? tr(j ? "Branch" : "Original")
                    : tr(q.planet)}
              </b>
              {!branch && !alternatives && (
                <select
                  aria-label={tr("Planet") + " " + (j + 1)}
                  value={q.planet}
                  onChange={(e) =>
                    change(
                      cases.map((v, k) =>
                        j === k
                          ? {
                              ...v,
                              planet: e.target.value,
                              g: planets[e.target.value] ?? v.g,
                            }
                          : v,
                      ),
                    )
                  }
                >
                  {[...Object.keys(planets), "Custom"].map((a) => (
                    <option key={a} value={a}>
                      {tr(a)}
                    </option>
                  ))}
                </select>
              )}
              <Field
                label="Gravity"
                value={q.g}
                set={(g) =>
                  change(
                    cases.map((v, k) =>
                      j === k ? { ...v, planet: "Custom", g } : v,
                    ),
                  )
                }
                unit="m/s²"
              />
              <div
                className="mini"
                onPointerDown={(e) => {
                  drag.current = e.clientX;
                  e.currentTarget.setPointerCapture(e.pointerId);
                }}
                onPointerMove={(e) => {
                  if (e.buttons) {
                    orbit(angle + (e.clientX - drag.current) * 0.01);
                    drag.current = e.clientX;
                  }
                }}
              >
                <Canvas
                  dpr={1}
                  frameloop="demand"
                  camera={{ position: [0, 0, span * 1.7], fov: 48 }}
                >
                  <ambientLight intensity={1.5} />
                  <directionalLight position={[3, 4, 5]} intensity={3} />
                  <group scale={zoom} rotation={[0.16, angle, 0]}>
                    <group position={[0, -span * 0.48, 0]}>
                      <Grid
                        infiniteGrid
                        cellSize={span / 10}
                        fadeDistance={span * 4}
                        cellColor="#377799"
                      />
                      {q.items.map(
                        (o, k) =>
                          !o.hidden &&
                          !f.values[k].broken && (
                            <group
                              key={o.id}
                              position={f.values[k].p}
                              scale={Math.min(
                                25,
                                (span * 0.15) / Math.max(...o.size),
                              )}
                              quaternion={f.values[k].q}
                            >
                              <group position={[0, o.size[1] / 2, 0]}>
                                <Shape o={o} />
                              </group>
                            </group>
                          ),
                      )}
                      {r.pieces?.map((v, n) => (
                        <mesh key={n} position={v.p} quaternion={v.q}>
                          <Imported data={s.fracture!.parts[n].mesh} />
                          <meshStandardMaterial color="#89d5ff" />
                        </mesh>
                      ))}
                      {trail.length > 1 && (
                        <Line points={trail} color="#20d5ff" />
                      )}
                    </group>
                  </group>
                </Canvas>
              </div>
              <output>
                {q.mode === "Thermal" && (
                  <>
                    {r.temp.toFixed(2)} K<br />
                  </>
                )}
                {r.height.toFixed(2)} m · {r.speed.toFixed(2)} m/s
                <br />
                Eₖ {r.ke.toFixed(2)} J · Eₚ {r.pe.toFixed(2)} J<br />
                ΔE{" "}
                {(
                  r.total -
                  (s.frames[0].values[i] ?? s.frames[0].values[0]).total
                ).toFixed(2)}{" "}
                J · Δh{" "}
                {(
                  r.height -
                  (
                    sims[0].frames[sims[0].index].values[i] ??
                    sims[0].frames[sims[0].index].values[0]
                  ).height
                ).toFixed(2)}{" "}
                m
              </output>
              <p>
                {tr("First contact")} ·{" "}
                {e
                  ? e.t.toFixed(3) + " s / " + e.speed.toFixed(2) + " m/s"
                  : "—"}
              </p>
            </article>
          );
        })}
      </div>
    </>
  );
}
