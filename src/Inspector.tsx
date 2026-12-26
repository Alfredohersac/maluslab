import { inputs, limits, profile } from "./models";
import {
  Mountain,
  Timer,
  UnfoldVertical,
  Thermometer,
  Waves,
  Split,
} from "lucide-react";
import { useText, displayName } from "./i18n";
import { useState } from "react";
import {
  X,
  ChevronDown,
  Box,
  Globe2,
  SlidersHorizontal,
  Trash2,
  Copy,
  Eye,
  EyeOff,
  Grid2X2,
  GlassWater,
  Circle,
  Layers3,
} from "lucide-react";
import {
  materials,
  material,
  Item,
  Project,
  volume,
  Vec,
  planets,
  modes,
} from "./data";
export function Field({
  label,
  value,
  set,
  unit,
  min = 0,
  max = 100,
  range = false,
  limit = max,
  step = 0.01,
}: {
  label: string;
  value: number;
  set: (v: number) => void;
  unit: string;
  min?: number;
  max?: number;
  range?: boolean;
  limit?: number;
  step?: number;
}) {
  const tr = useText();
  const [draft, edit] = useState<string>();
  const commit = (v: number) => {
    if (Number.isFinite(v)) set(Math.max(min, Math.min(max, v)));
    edit(undefined);
  };
  return (
    <label className="field">
      <span>{tr(label)}</span>
      {range && (
        <input
          aria-label={tr(label) + " " + tr("slider")}
          type="range"
          value={Math.min(limit, value)}
          min={min}
          max={limit}
          step={step}
          style={{
            background:
              "linear-gradient(90deg,var(--cyan) " +
              (100 * (Math.min(limit, value) - min)) / (limit - min) +
              "%,#303b4b 0)",
          }}
          onChange={(e) => commit(+e.target.value)}
        />
      )}
      <span className="num">
        <input
          type="number"
          aria-label={tr(label)}
          min={min}
          max={max}
          step="any"
          value={draft ?? Number(value.toPrecision(5))}
          onChange={(e) => edit(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
          }}
          onBlur={() =>
            draft && draft !== "" ? commit(+draft) : edit(undefined)
          }
        />
        {unit}
      </span>
    </label>
  );
}
export function Planet({
  p,
  update,
}: {
  p: Project;
  update: (p: Project) => void;
}) {
  const tr = useText();
  return (
    <div className="planet">
      <div className={"orb planet" + Object.keys(planets).indexOf(p.planet)} />
      <div>
        <b>{tr(p.planet)}</b>
        <small>{p.g.toFixed(2)} m/s²</small>
      </div>
      <ChevronDown className="ml-auto" />
      <select
        aria-label={tr("Planet")}
        value={tr(p.planet)}
        onChange={(e) =>
          update({
            ...p,
            planet: e.target.value,
            g: planets[e.target.value] ?? p.g,
          })
        }
      >
        {[...Object.keys(planets), "Custom"].map((n) => (
          <option key={n} value={n}>
            {tr(n)}
          </option>
        ))}
      </select>
    </div>
  );
}
export function Icon({ o }: { o: Item }) {
  return o.shape === "cup" ? (
    <GlassWater />
  ) : o.shape === "ball" ? (
    <Circle />
  ) : (
    <Box />
  );
}
export function Explorer({
  closePanel,
  p,
  i,
  select,
  update,
  open,
  load,
}: {
  p: Project;
  i: number;
  select: (i: number) => void;
  update: (p: Project) => void;
  open: (s: string) => void;
  load: (i: number) => void;
  closePanel: () => void;
}) {
  const tr = useText();
  return (
    <>
      <h2>
        <Layers3 />
        {tr("Objects")}
        <button
          disabled={!!p.lab}
          title={tr("Add object")}
          className="ml-auto add"
          onClick={() => open("Add object")}
        >
          ＋
        </button>
        <button
          className="closePanel"
          aria-label={tr("Close Objects")}
          title={tr("Close Objects")}
          onClick={closePanel}
        >
          <X />
        </button>
      </h2>
      <div className="list">
        {p.items.map((o, j) => (
          <div className={"object " + (i === j ? "selected" : "")} key={o.id}>
            <button onClick={() => select(j)}>
              <Icon o={o} />
              {displayName(o, tr)}
            </button>
            <button
              title={tr(o.hidden ? "Show" : "Hide")}
              onClick={() =>
                update({
                  ...p,
                  items: p.items.map((x, k) =>
                    j === k ? { ...x, hidden: !x.hidden } : x,
                  ),
                })
              }
            >
              {o.hidden ? <EyeOff /> : <Eye />}
            </button>
          </div>
        ))}
        <div className="object ground">
          <button onClick={() => open("World")}>
            <Grid2X2 />
            {tr("Ground plane")}
          </button>
        </div>
      </div>
      <button
        disabled={!!p.lab}
        className="addObject"
        onClick={() => open("Add object")}
      >
        ＋ {tr("Add object")}
      </button>
      <h3>{tr("Experiments")}</h3>
      {modes.slice(0, 3).map((name, j) => (
        <button
          key={name}
          className={"mode m" + j + (name === p.mode ? " chosen" : "")}
          onClick={() => load(j)}
        >
          <svg
            viewBox="0 0 46 38"
            style={{ width: 44, height: 38 }}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            {j === 0 ? (
              <>
                <ellipse cx="23" cy="32" rx="15" ry="3" opacity=".6" />
                <path d="M23 14v15m-4-4 4 4 4-4" strokeDasharray="3 1" />
                <circle cx="23" cy="8" r="5" fill="currentColor" />
              </>
            ) : j === 1 ? (
              <>
                <path d="M3 32Q20 -22 43 32" strokeDasharray="3 3" />
                <circle cx="11" cy="14" r="4" fill="currentColor" />
                <path d="M2 33h42" opacity=".5" />
              </>
            ) : (
              <>
                <circle cx="12" cy="21" r="8" />
                <circle
                  cx="34"
                  cy="21"
                  r="8"
                  fill="currentColor"
                  fillOpacity=".5"
                />
                <path d="m20 5 3 6 4-7m-7 31 3-6 4 7" />
              </>
            )}
          </svg>
          {tr(name)}
          <span className="ml-auto radio" />
        </button>
      ))}
      <div className="extras">
        {modes.slice(3).map((n, j) => {
          const Icon = [
            Mountain,
            Timer,
            UnfoldVertical,
            Thermometer,
            Waves,
            Split,
          ][j];
          return (
            <button
              key={n}
              className={n === p.mode ? "chosen" : ""}
              onClick={() => load(j + 3)}
            >
              <Icon />
              {tr(n)}
            </button>
          );
        })}
      </div>
      <h3>{tr("Environment")}</h3>
      <Planet p={p} update={update} />
    </>
  );
}
export function Inspector({
  closePanel,
  p,
  i,
  update,
  patch,
  world,
  setWorld,
  duplicate,
  remove,
}: {
  p: Project;
  i: number;
  update: (p: Project) => void;
  patch: (v: Partial<Item>) => void;
  world: boolean;
  setWorld: (v: boolean) => void;
  closePanel: () => void;
  duplicate: () => void;
  remove: () => void;
}) {
  const tr = useText();
  const o = p.items[i];
  const vec = (key: "v" | "pos" | "size", j: number, x: number) => {
    const a = [...o[key]] as Vec;
    a[j] = x;
    if (
      key === "size" &&
      !o.mesh &&
      ["cup", "cylinder", "ball", "coil", "bottle"].includes(o.shape)
    ) {
      a[2] = a[0];
      if (o.shape === "ball") a.fill(x);
    }
    patch({ [key]: a });
  };
  return (
    <>
      <h2>
        <SlidersHorizontal />
        {tr("Inspector")}
        <button
          className="closePanel ml-auto"
          aria-label={tr("Close Inspector")}
          title={tr("Close Inspector")}
          onClick={closePanel}
        >
          <X />
        </button>
      </h2>
      <div className="tabs">
        {[false, true].map((w) => (
          <button
            key={String(w)}
            className={world === w ? "on" : ""}
            onClick={() => setWorld(w)}
          >
            {w ? <Globe2 /> : <Box />}
            {tr(w ? "World" : "Object")}
          </button>
        ))}
      </div>
      {world ? (
        <>
          <Planet p={p} update={update} />
          <Field
            label="Gravity"
            range
            value={p.g}
            set={(g) => update({ ...p, g, planet: "Custom" })}
            unit="m/s²"
            limit={30}
          />
          {(!p.lab || p.mode === "Fracture") && (
            <>
              <Field
                label="Wind X"
                value={p.wind ?? 0}
                min={-100}
                max={100}
                set={(wind) => update({ ...p, wind })}
                unit="m/s"
              />
              <Field
                label="Air density"
                range
                max={10}
                value={p.air}
                unit="kg/m³"
                set={(air) => update({ ...p, air })}
              />
              <button
                className="wide"
                onClick={() => update({ ...p, air: p.air ? 0 : 1.225 })}
              >
                {tr(p.air ? "Switch to vacuum" : "Enable air resistance")}
              </button>
            </>
          )}
          <p>
            {tr(
              "Gravity acts along −Y. Zero air density gives vacuum. Gas giants use a reference gravity and artificial platform.",
            )}
          </p>
          <p>
            {tr(
              "Ground contact uses the object's friction and restitution. Editing initial conditions resets playback.",
            )}
          </p>
        </>
      ) : o ? (
        <div key={o.id}>
          <div className="titleRow">
            <Icon o={o} />
            <input
              aria-label={tr("Object name")}
              value={displayName(o, tr)}
              onChange={(e) =>
                patch({ name: e.target.value, customName: true })
              }
            />
            <button
              disabled={!!p.lab}
              title={tr("Duplicate")}
              onClick={duplicate}
            >
              <Copy />
            </button>
            <button disabled={!!p.lab} title={tr("Delete")} onClick={remove}>
              <Trash2 />
            </button>
          </div>
          {p.lab && (
            <div className="config">
              <b>{tr(p.mode)}</b>
              {inputs[p.lab.type].map((k) => (
                <Field
                  key={k}
                  label={tr(k)}
                  value={p.lab![k]}
                  min={limits[k][0]}
                  max={limits[k][1]}
                  unit={limits[k][2]}
                  set={(v) => update({ ...p, lab: { ...p.lab!, [k]: v } })}
                />
              ))}
              {p.mode === "Fracture" && (
                <p>
                  {tr("Educational estimate")} · σ ≈ E/(Aδ) · {profile(o)[2]}{" "}
                  MPa
                </p>
              )}
              {p.mode === "Thermal" && (
                <p>
                  c = {profile(o)[0]} J/(kg·K) · α = {profile(o)[1]} µ/K
                </p>
              )}
              {p.mode === "Buoyancy" && (
                <p>F = ρgV · {tr("Box approximation")}</p>
              )}
            </div>
          )}
          <h4>{tr("Physical properties")}</h4>
          <label className="field">
            {tr("Material")}
            <span className="mat">
              <i style={{ background: materials[o.material][3] }} />
              <select
                aria-label={tr("Material")}
                value={o.material}
                onChange={(e) => patch(material(o, e.target.value))}
              >
                {Object.keys(materials).map((n) => (
                  <option key={n} value={n}>
                    {tr(n)}
                  </option>
                ))}
              </select>
            </span>
          </label>
          <Field
            label="Mass"
            unit="kg"
            range
            min={0.000001}
            max={1e6}
            limit={Math.max(2, 10 ** Math.ceil(Math.log10(o.mass)))}
            value={o.mass}
            set={(mass) => patch({ mass, locked: true })}
          />
          {(!p.lab || ["Fracture", "Buoyancy"].includes(p.mode)) && (
            <Field
              label="Height"
              unit="m"
              range
              limit={25}
              value={o.pos[1]}
              set={(y) => vec("pos", 1, y)}
            />
          )}
          {(!p.lab || p.mode === "Fracture") && (
            <Field
              label="Restitution"
              unit=""
              range
              max={1}
              value={o.bounce}
              set={(bounce) => patch({ bounce })}
            />
          )}
          {(!p.lab || ["Fracture", "Incline"].includes(p.mode)) && (
            <Field
              label="Friction"
              unit=""
              range
              max={2}
              value={o.friction}
              set={(friction) => patch({ friction })}
            />
          )}
          {(!p.lab || p.mode === "Fracture") && (
            <>
              <h4>
                {tr("Initial velocity")} <small className="ml-auto">m/s</small>
              </h4>
              <div className="vectors">
                {o.v.map((v, j) => (
                  <Field
                    key={j}
                    label={"XYZ"[j]}
                    unit=""
                    min={-100}
                    value={v}
                    set={(x) => vec("v", j, x)}
                  />
                ))}
              </div>
              <details open={p.mode === "Projectile motion"}>
                <summary>{tr("Launch angle & speed")}</summary>
                <Field
                  label="Angle"
                  unit="°"
                  min={-90}
                  max={90}
                  value={(Math.atan2(o.v[1], o.v[0]) * 180) / Math.PI}
                  set={(a) => {
                    const s = Math.hypot(...o.v) || 10;
                    patch({
                      v: [
                        s * Math.cos((a * Math.PI) / 180),
                        s * Math.sin((a * Math.PI) / 180),
                        0,
                      ],
                    });
                  }}
                />
                <Field
                  label="Speed"
                  unit="m/s"
                  value={Math.hypot(...o.v)}
                  set={(s) => {
                    const a = Math.atan2(o.v[1], o.v[0]);
                    patch({ v: [s * Math.cos(a), s * Math.sin(a), 0] });
                  }}
                />
              </details>
            </>
          )}
          <MaterialEditor o={o} patch={patch} />
          <details>
            <summary>{tr("Geometry & position")}</summary>
            {(!p.lab || p.mode === "Fracture") &&
              [0, 2].map((j) => (
                <Field
                  key={j}
                  label={tr("Position") + " " + "XYZ"[j]}
                  min={-100}
                  unit="m"
                  value={o.pos[j]}
                  set={(x) => vec("pos", j, x)}
                />
              ))}
            {o.size.map((v, j) =>
              (!o.mesh && o.shape === "ball" && j > 0) ||
              (!o.mesh &&
                ["cup", "cylinder", "coil", "bottle"].includes(o.shape) &&
                j === 2) ? null : (
                <Field
                  key={j}
                  label={["Width", "Body height", "Depth"][j]}
                  unit="m"
                  value={v}
                  min={0.001}
                  max={3}
                  set={(x) => vec("size", j, x)}
                />
              ),
            )}
            {!o.fill && (
              <Field
                label="Wall (0 solid)"
                value={o.wall}
                max={0.499 * Math.min(...o.size)}
                unit="m"
                set={(wall) => patch({ wall })}
              />
            )}
            <Field
              label="Density"
              unit="kg/m³"
              value={o.density}
              min={1}
              max={30000}
              set={(density) => patch({ density })}
            />
            <p>
              {tr("Material volume")} {(volume(o) * 1e6).toFixed(2)} cm³
            </p>
            <label>
              <input
                type="checkbox"
                checked={o.locked}
                onChange={(e) => patch({ locked: e.target.checked })}
              />{" "}
              {tr("Keep mass constant")}
            </label>
          </details>
        </div>
      ) : (
        <p>{tr("Select or add an object.")}</p>
      )}
    </>
  );
}
function MaterialEditor({
  o,
  patch,
}: {
  o: Item;
  patch: (x: Partial<Item>) => void;
}) {
  const tr = useText(),
    key = "RealityOS.materials.v1";
  const [saved, set] = useState<Partial<Item>[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(key) ?? "[]");
    } catch {
      return [];
    }
  });
  const [err, error] = useState(false);
  const [cp, alpha, strength] = profile(o);
  const data = o.profile ?? {
    name: tr(o.material) + " +",
    cp,
    alpha,
    strength,
  };
  const change = (v: Partial<typeof data>) =>
    patch({ profile: { ...data, ...v } });
  return (
    <details>
      <summary>
        {tr("Custom material")} · {o.profile?.name ?? tr(o.material)}
      </summary>
      <label className="field">
        {tr("Profile name")}
        <input
          style={{ width: "50%" }}
          maxLength={32}
          value={data.name}
          onChange={(e) => change({ name: e.target.value })}
        />
        <input
          type="color"
          aria-label={tr("Color")}
          value={o.color ?? materials[o.material][3]}
          onChange={(e) => patch({ profile: data, color: e.target.value })}
        />
      </label>
      <Field
        label="Density"
        unit="kg/m³"
        value={o.density}
        min={1}
        max={30000}
        set={(density) => patch({ profile: data, density })}
      />
      <Field
        label="c"
        value={cp}
        set={(cp) => change({ cp })}
        unit="J/kg·K"
        min={1}
        max={100000}
      />
      <Field
        label="α"
        value={alpha}
        set={(alpha) => change({ alpha })}
        unit="µ/K"
        max={400}
      />
      <Field
        label="σ"
        value={strength}
        set={(strength) => change({ strength })}
        unit="MPa"
        max={1e6}
      />
      <button
        className="wide"
        disabled={!data.name.trim()}
        onClick={() => {
          const a = {
            profile: data,
            color: o.color,
            material: o.material,
            friction: o.friction,
            bounce: o.bounce,
            density: o.density,
          };
          const all = [
            a,
            ...saved.filter((x) => x.profile?.name !== data.name),
          ];
          try {
            localStorage.setItem(key, JSON.stringify(all));
            set(all);
            patch(a);
            error(false);
          } catch {
            error(true);
          }
        }}
      >
        {tr("Save by name")}
      </button>
      {err && <p>{tr("Storage unavailable. Export JSON instead.")}</p>}
      {saved.map((a) => (
        <button
          className="wide"
          key={a.profile?.name}
          onClick={() => patch({ ...a, color: a.color })}
        >
          {a.profile?.name}
        </button>
      ))}
    </details>
  );
}
