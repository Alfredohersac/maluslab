import { useText, displayName } from "./i18n";
import { useState } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  Activity,
  Terminal,
  Download,
  ChartNoAxesCombined,
} from "lucide-react";
import { Simulation, forecast } from "./physics";
export function download(name: string, data: string) {
  const url = URL.createObjectURL(new Blob([data], { type: "text/plain" })),
    a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}
const sets = {
  Motion: ["height", "speed"],
  Energy: ["pe", "ke", "total"],
  Momentum: ["momentum"],
  Dynamics: ["acc", "force"],
  Thermal: ["temp"],
} as const;
const labelParts = {
  acc: "Acceleration (m/s²)",
  force: "Force (N)",
  temp: "Temperature (K)",
  height: "Height (m)",
  speed: "Speed (m/s)",
  ke: "Kinetic (J)",
  pe: "Potential (J)",
  total: "Total (J)",
  momentum: "Momentum (kg·m/s)",
};
const colors = ["#14dafa", "#a883ff", "#55e69c"];
export function Telemetry({ sim, i }: { sim: Simulation; i: number }) {
  const tr = useText();
  const label = (k: keyof typeof labelParts) =>
    labelParts[k].replace(/^[^(]+/, (x) => tr(x.trim()) + " ");
  const [mode, set] = useState<keyof typeof sets>(
      sim.project.mode === "Thermal" ? "Thermal" : "Motion",
    ),
    [log, show] = useState(false);
  const { t, values } = sim.frames[sim.index],
    r = values[i],
    o = sim.project.items[i];
  if (!r) return null;
  const events = log ? sim.events.filter((e) => e.t <= t) : [];
  const first = events.find((e) => e.id === o.id);
  const stop = first
    ? Math.min(sim.index, Math.floor(first.t * 60))
    : sim.index;
  const last = sim.frames[stop].values[i];
  let peak = r.height;
  if (log) {
    peak = sim.frames[0].values[i].height;
    for (let j = 1; j <= stop; j++)
      peak = Math.max(peak, sim.frames[j].values[i].height);
  }
  const stats = (j: number) => {
    const frame = sim.frames[j];
    const px = frame.values.reduce(
      (s, b, k) => s + b.v[0] * sim.project.items[k].mass,
      0,
    );
    const ke = frame.values.reduce((s, b) => s + b.ke, 0);
    return "pₓ = " + px.toFixed(4) + " kg·m/s · KE = " + ke.toFixed(4) + " J";
  };
  const ideal = forecast(o, sim.project.g);
  const horizon = Math.max(
    2,
    Math.ceil(t),
    Number.isFinite(ideal.t) ? Math.min(10, Math.ceil(ideal.t)) : 2,
  );
  // Keep the original sample positions and the latest frame without copying the timeline.
  const sample = (j: number) => {
    const frame = sim.frames[j],
      value = frame.values[i];
    const point: Partial<Record<keyof typeof labelParts, number>> & {
      t: number;
    } = { t: frame.t };
    for (const k of sets[mode]) point[k] = value[k];
    return point;
  };
  const data: ReturnType<typeof sample>[] = [];
  if (!log) {
    const stride = Math.ceil((sim.index + 1) / 240);
    for (let j = 0; j < sim.index; j += stride) data.push(sample(j));
    data.push(sample(sim.index));
  }
  if (
    !log &&
    sim.index === 0 &&
    !sim.project.lab &&
    !sim.project.law &&
    !sim.project.air &&
    sim.project.items.length === 1 &&
    mode === "Motion"
  ) {
    for (let j = 1; j <= 60; j++) {
      const time = (Math.min(ideal.t, horizon) * j) / 60;
      if (!time) break;
      data.push({
        ...r,
        t: time,
        height: Math.max(
          0,
          r.height + r.v[1] * time - (sim.project.g * time * time) / 2,
        ),
        speed: Math.hypot(r.v[0], r.v[1] - sim.project.g * time, r.v[2]),
      });
    }
  }
  function csv() {
    download(
      "measurements.csv",
      "t_s,x_m,h_m,z_m,vx,vy,vz,KE_J,PE_J,T_K,acc_m_s2,force_N,stress_MPa,submerged_m3\n" +
        sim.frames
          .slice(0, sim.index + 1)
          .map((f) =>
            [
              f.t,
              ...f.values[i].p,
              ...f.values[i].v,
              f.values[i].ke,
              f.values[i].pe,
              f.values[i].temp,
              f.values[i].acc,
              f.values[i].force,
              f.values[i].stress,
              f.values[i].submerged,
            ].join(","),
          )
          .join("\n"),
    );
  }
  return (
    <section className="analytics">
      <div className="graph">
        <div className="row">
          <button
            className={!log ? "activeText" : ""}
            onClick={() => show(false)}
          >
            <ChartNoAxesCombined />
            {tr("Graphs")}
          </button>
          <button
            className={log ? "activeText" : ""}
            onClick={() => show(true)}
          >
            <Terminal />
            {tr("Console")}
          </button>
          {!log && (
            <>
              <select
                aria-label={tr("Graph")}
                value={mode}
                onChange={(e) => set(e.target.value as keyof typeof sets)}
              >
                {Object.keys(sets).map((s) => (
                  <option key={s} value={s}>
                    {tr(s)}
                  </option>
                ))}
              </select>
              <div className="legend">
                {sets[mode].map((k, j) => (
                  <span key={k} style={{ color: colors[j] }}>
                    ━ {label(k)}
                  </span>
                ))}
                {data.length > 1 && !t ? " · " + tr("Ideal preview") : ""}
              </div>
            </>
          )}
          <button className="ml-auto" title={tr("Export CSV")} onClick={csv}>
            <Download />
          </button>
        </div>
        {log ? (
          <div className="log">
            [0.000 s] {tr(sim.project.mode)} · {sim.project.g} m/s² ·{" "}
            {sim.project.items.length} {tr("bodies")}
            <br />
            {sim.project.mode === "Collision" ? (
              <>
                <div>
                  {tr("Initial system")} · {stats(0)}
                </div>
                <div>
                  {tr("Current system")} · {stats(sim.index)}
                </div>
              </>
            ) : (
              <>
                <div>
                  {displayName(o, tr)} ·{" "}
                  {tr(first ? "First contact" : "Elapsed")}{" "}
                  {(first?.t ?? t).toFixed(3)} s · {tr("Peak height")}{" "}
                  {peak.toFixed(3)} m ·{tr("Horizontal displacement")}{" "}
                  {Math.hypot(
                    last.p[0] - o.pos[0],
                    last.p[2] - o.pos[2],
                  ).toFixed(3)}{" "}
                  m
                </div>
                {!sim.project.lab &&
                  !sim.project.law &&
                  !sim.project.air &&
                  Number.isFinite(ideal.t) && (
                    <div>
                      {tr("Ideal ground intercept")} · {ideal.t.toFixed(3)} s ·{" "}
                      {ideal.speed.toFixed(3)} m/s
                    </div>
                  )}
              </>
            )}
            {events.map((e, j) => (
              <div key={j}>
                [{e.t.toFixed(3)} s]{" "}
                {displayName(
                  sim.project.items.find((o) => o.id === e.id) ?? e,
                  tr,
                )}{" "}
                · {tr("Contact")} · {e.speed.toFixed(3)} m/s ·{" "}
                {e.impulse.toFixed(3)} N·s · {e.energy.toFixed(3)} J{" "}
                {tr("before contact")}
              </div>
            ))}
          </div>
        ) : (
          <div className="plot">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={data}
                margin={{ top: 8, right: 23, bottom: 0, left: 0 }}
              >
                <defs>
                  {colors.map((c, j) => (
                    <linearGradient
                      id={"fill" + j}
                      key={j}
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop offset="0%" stopColor={c} stopOpacity=".14" />
                      <stop offset="100%" stopColor={c} stopOpacity="0" />
                    </linearGradient>
                  ))}
                </defs>
                <CartesianGrid
                  stroke="#243041"
                  strokeDasharray="3 4"
                  vertical
                />
                <XAxis
                  type="number"
                  dataKey="t"
                  domain={[0, horizon]}
                  tickFormatter={(x) => x + "s"}
                  tickCount={9}
                  axisLine={false}
                  tickLine={false}
                  height={22}
                />
                <YAxis
                  width={43}
                  axisLine={false}
                  tickLine={false}
                  tickCount={4}
                />
                <Tooltip
                  contentStyle={{
                    background: "#101822",
                    borderColor: "#324358",
                  }}
                  formatter={(x) => Number(x).toFixed(3)}
                  labelFormatter={(x) => Number(x).toFixed(3) + " s"}
                />
                {sets[mode].map((k, j) => (
                  <Area
                    key={k}
                    dataKey={k}
                    name={label(k)}
                    type="linear"
                    stroke={colors[j]}
                    strokeWidth={2}
                    strokeDasharray={!t ? "5 3" : undefined}
                    fill={"url(#fill" + j + ")"}
                    isAnimationActive={false}
                    dot={false}
                  />
                ))}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
      <div className="readouts">
        <div className="row">
          <Activity size={16} color="var(--cyan)" />
          {tr("Live telemetry")}{" "}
          <small className="ml-auto">{displayName(o, tr)}</small>
        </div>
        <div className="numbers">
          {(sim.project.mode === "Thermal"
            ? [
                ["Temperature", r.temp, "K"],
                ["Heat", r.heat, "J"],
                ["Expansion", (r.expansion - 1) * 100, "%"],
                r.liquid >= 0
                  ? ["Liquid", r.liquid * 100, "%"]
                  : ["Width", o.size[0] * r.expansion, "m"],
              ]
            : sim.project.mode === "Buoyancy"
              ? [
                  ["Height", r.height, "m"],
                  ["Speed", r.speed, "m/s"],
                  ["Buoyancy", r.normal, "N"],
                  ["Submerged", r.submerged * 1000, "L"],
                ]
              : sim.project.mode === "Incline"
                ? [
                    ["Height", r.height, "m"],
                    ["Speed", r.speed, "m/s"],
                    ["Normal force", r.normal, "N"],
                    ["Acceleration", r.acc, "m/s²"],
                  ]
                : sim.project.mode === "Fracture"
                  ? [
                      ["Height", r.height, "m"],
                      ["Speed", r.speed, "m/s"],
                      ["Stress", r.stress, "MPa"],
                      ["Kinetic energy", r.ke, "J"],
                    ]
                  : [
                      [
                        r.period ? "Period ≈" : "Height",
                        r.period || r.height,
                        r.period ? "s" : "m",
                      ],
                      ["Speed", r.speed, "m/s"],
                      ["Kinetic energy", r.ke, "J"],
                      ["Potential energy", r.pe, "J"],
                    ]
          ).map(([name, v, u], j) => (
            <div key={name}>
              <small>
                <i style={{ background: colors[j % 2] }} />
                {tr(String(name))}
              </small>
              <strong>
                {Number(v).toFixed(2)} <em>{u}</em>
              </strong>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
