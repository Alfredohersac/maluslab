import { newId } from "./id";
import { lab, validLab, types, type Lab } from "./models";
import { compile } from "./laws";
// Nominal teaching presets. SI, dry contacts, not measured coefficients.
export const materials: Record<string, [number, number, number, string]> = {
  Glass: [2500, 0.35, 0.4, "#abdfff"],
  Aluminum: [2700, 0.45, 0.45, "#bbcbdc"],
  Steel: [7850, 0.6, 0.5, "#899aae"],
  Titanium: [4500, 0.5, 0.4, "#adb3c3"],
  Copper: [8960, 0.4, 0.5, "#c47a53"],
  Gold: [19300, 0.3, 0.45, "#f8bf46"],
  Silver: [10490, 0.4, 0.4, "#dce2ef"],
  Wood: [650, 0.35, 0.5, "#c69254"],
  Rubber: [1100, 0.82, 0.8, "#ed663f"],
  Plastic: [950, 0.45, 0.3, "#639eff"],
  Concrete: [2400, 0.12, 0.65, "#93969b"],
  Ice: [917, 0.2, 0.04, "#9bdeff"],
  Water: [1000, 0, 0, "#1489dc"],
  Diamond: [3510, 0.6, 0.2, "#dbfaff"],
  Ceramic: [2400, 0.25, 0.4, "#eadec7"],
  "Carbon fiber": [1600, 0.4, 0.3, "#434755"],
};
export const planets: Record<string, number> = {
  Earth: 9.81,
  Moon: 1.62,
  Mars: 3.71,
  Mercury: 3.7,
  Venus: 8.87,
  Jupiter: 24.79,
  Saturn: 10.44,
  Uranus: 8.69,
  Neptune: 11.15,
  Pluto: 0.62,
  "Zero gravity": 0,
};
export const library: Record<
  string,
  [string, string, number, number, number, number?]
> = {
  "Glass cup": ["cup", "Glass", 0.08, 0.12, 0.08, 0.003],
  "Water bottle": ["bottle", "Plastic", 0.08, 0.25, 0.08, 0.002],
  "Wooden cube": ["box", "Wood", 0.25, 0.25, 0.25],
  "Metal sphere": ["ball", "Steel", 0.15, 0.15, 0.15],
  "Rubber ball": ["ball", "Rubber", 0.2, 0.2, 0.2],
  Smartphone: ["box", "Aluminum", 0.075, 0.15, 0.009],
  Book: ["box", "Wood", 0.22, 0.04, 0.3],
  Stone: ["rock", "Concrete", 0.25, 0.2, 0.22],
  Brick: ["box", "Ceramic", 0.24, 0.08, 0.11],
  Cylinder: ["cylinder", "Aluminum", 0.2, 0.4, 0.2],
  Pendulum: ["ball", "Steel", 0.1, 0.1, 0.1],
  Spring: ["coil", "Steel", 0.12, 0.32, 0.12],
  "Small vehicle": ["car", "Plastic", 0.45, 0.18, 0.22],
  Feather: ["leaf", "Wood", 0.05, 0.2, 0.001],
  Coin: ["cylinder", "Copper", 0.04, 0.003, 0.04],
  Basketball: ["ball", "Rubber", 0.24, 0.24, 0.24, 0.003],
};
export type Vec = [number, number, number];
export type Item = {
  id: string;
  name: string;
  customName?: boolean;
  kind?: string;
  profile?: { name: string; cp: number; alpha: number; strength: number };
  fill?: number;
  mesh?: number[];
  color?: string;
  orientation?: [number, number, number, number];
  spin?: Vec;
  shape: string;
  material: string;
  size: Vec;
  wall: number;
  mass: number;
  density: number;
  bounce: number;
  friction: number;
  pos: Vec;
  v: Vec;
  hidden: boolean;
  locked: boolean;
};
export type Project = {
  name: string;
  customName?: boolean;
  lab?: Lab;
  wind?: number;
  offset?: number;
  seed?: number[];
  timeline?: string;
  law?: { code: string; id: string };
  mode: string;
  planet: string;
  g: number;
  air: number;
  items: Item[];
};
export function volume(o: Item) {
  const [w, h, d] = o.size;
  if (o.fill && o.mesh) return o.fill * w * h * d;
  const factor = ["ball", "rock"].includes(o.shape)
    ? Math.PI / 6
    : ["cup", "cylinder", "bottle", "coil"].includes(o.shape)
      ? Math.PI / 4
      : 1;
  const t = o.wall;
  return (
    factor *
    (w * h * d -
      (t
        ? (w - 2 * t) * (h - (o.shape === "cup" ? t : 2 * t)) * (d - 2 * t)
        : 0))
  );
}
export function material(o: Item, m: string) {
  const [density, bounce, friction] = materials[m];
  return {
    ...o,
    material: m,
    profile: undefined,
    density,
    bounce,
    friction,
    mass: o.locked ? o.mass : density * volume(o),
  };
}
export function make(name: string, x = 0, y = 10): Item {
  const [shape, m, w, h, d, wall = 0] = library[name];
  return material(
    {
      id: newId(),
      name,
      kind: name,
      shape,
      size: [w, h, d],
      pos: [x, y, 0],
      v: [0, 0, 0],
      mass: 1,
      wall,
      material: m,
      density: 0,
      bounce: 0,
      friction: 0,
      hidden: false,
      locked: false,
    },
    m,
  );
}
export const modes = ["Free fall", "Projectile motion", "Collision", ...types];
export function preset(i = 0): Project {
  if (i >= 3) {
    const type = types[i - 3],
      o = make(
        [
          "Wooden cube",
          "Pendulum",
          "Metal sphere",
          "Wooden cube",
          "Wooden cube",
          "Glass cup",
        ][i - 3],
        0,
        type === "Buoyancy" ? 1.4 : type === "Fracture" ? 10 : 0,
      );
    if (type === "Spring") {
      o.mass = 1;
      o.locked = true;
    }
    if (type === "Incline") o.friction = 0.32;
    return {
      air: 0,
      name: type,
      mode: type,
      g: 9.81,
      planet: "Earth",
      items: [o],
      lab: lab(type),
    };
  }
  const a = make(
    i ? "Rubber ball" : "Glass cup",
    i === 1 ? -5 : i === 2 ? -0.45 : 0,
    i === 0 ? 10 : i === 1 ? 1 : 0,
  );
  const items = [a];
  if (i === 1) a.v = [7, 10, 0];
  if (i === 2) {
    const b = make("Rubber ball", 0.45, 0);
    a.v = [0.5, 0, 0];
    b.v = [-0.5, 0, 0];
    b.name = "Rubber ball B";
    a.name = "Rubber ball A";
    a.friction = b.friction = 0;
    a.bounce = b.bounce = 1;
    items.push(b);
  }
  return {
    name: ["Free Fall Experiment", "Projectile Motion", "Elastic Collision"][i],
    mode: modes[i],
    planet: "Earth",
    g: 9.81,
    air: 0,
    items,
  };
}
export function validate(p: Project) {
  const n = (x: number, min: number, max: number) =>
    Number.isFinite(x) && x >= min && x <= max;
  if (
    typeof p.name !== "string" ||
    !modes.includes(p.mode) ||
    !n(p.g, 0, 100) ||
    !n(p.air, 0, 10) ||
    !(Object.hasOwn(planets, p.planet) || p.planet === "Custom") ||
    !Array.isArray(p.items) ||
    p.items.length > 32 ||
    new Set(p.items.map((o) => o.id)).size !== p.items.length
  )
    throw Error("Invalid experiment");
  if (
    (p.offset !== undefined && !n(p.offset, 0, 1e7)) ||
    (p.timeline !== undefined && typeof p.timeline !== "string") ||
    (p.seed !== undefined &&
      (!Array.isArray(p.seed) ||
        p.seed.length !== 2 ||
        !p.seed.every((x) => n(x, -1e9, 1e9))))
  )
    throw Error("Invalid experiment");
  if (p.law) {
    compile(p.law.code);
    if (!p.items.some((o) => o.id === p.law?.id))
      throw Error("Invalid experiment");
  }
  if (
    (p.wind !== undefined && !n(p.wind, -100, 100)) ||
    (p.lab
      ? !validLab(p.lab) ||
        p.lab.type !== p.mode ||
        p.items.length !== 1 ||
        !!p.law ||
        p.items[0].mass < 0.01 ||
        (p.mode === "Buoyancy" &&
          (p.lab.fluid * p.g * p.items[0].size[0] * p.items[0].size[2]) /
            p.items[0].mass >
            100000)
      : modes.indexOf(p.mode) >= 3)
  )
    throw Error("Invalid experiment");
  for (const o of p.items) {
    if (
      o.profile &&
      (!n(o.profile.cp, 1, 1e5) ||
        !n(o.profile.alpha, 0, 400) ||
        !n(o.profile.strength, 0, 1e6) ||
        typeof o.profile.name !== "string")
    )
      throw Error("Invalid experiment");
    if (o.fill !== undefined && !n(o.fill, 0.000001, 1))
      throw Error("Invalid experiment");
    if (
      o.mesh !== undefined &&
      (!Array.isArray(o.mesh) ||
        o.mesh.length < 9 ||
        o.mesh.length > 270000 ||
        o.mesh.length % 9 ||
        !o.mesh.every((v) => n(v, -1, 1)))
    )
      throw Error("Invalid experiment");
    if (o.color !== undefined && !/^#[0-9a-f]{6}$/i.test(o.color))
      throw Error("Invalid experiment");
    if (
      o.spin &&
      (!Array.isArray(o.spin) ||
        o.spin.length !== 3 ||
        !o.spin.every((x) => n(x, -1e5, 1e5)))
    )
      throw Error("Invalid experiment");
    if (
      o.orientation &&
      (!Array.isArray(o.orientation) ||
        o.orientation.length !== 4 ||
        !o.orientation.every((x) => n(x, -1, 1)) ||
        Math.abs(Math.hypot(...o.orientation) - 1) > 0.001)
    )
      throw Error("Invalid experiment");
    if (
      typeof o.hidden !== "boolean" ||
      typeof o.locked !== "boolean" ||
      !Object.hasOwn(materials, o.material) ||
      !Object.values(library).some((a) => a[0] === o.shape) ||
      typeof o.name !== "string" ||
      typeof o.id !== "string" ||
      ![o.size, o.pos, o.v].every(
        (v) =>
          Array.isArray(v) && v.length === 3 && v.every((x) => n(x, -100, 100)),
      ) ||
      o.pos[1] < 0 ||
      !o.size.every((x) => n(x, 0.001, 3)) ||
      !n(o.wall, 0, 0.499 * Math.min(...o.size)) ||
      !n(o.mass, 0.000001, 1e6) ||
      !n(o.density, 1, 30000) ||
      !n(o.bounce, 0, 1) ||
      !n(o.friction, 0, 2)
    )
      throw Error("Invalid object dimensions or properties");
  }
  return p;
}

