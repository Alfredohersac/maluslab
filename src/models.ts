import type { Item, Vec, Project } from "./data";
export const types = [
  "Incline",
  "Pendulum",
  "Spring",
  "Thermal",
  "Buoyancy",
  "Fracture",
] as const;
export type Type = (typeof types)[number];
// Illustrative presets for a lumped body: heat capacity, expansion, failure stress
export const properties: Record<string, number[]> = {
  Glass: [840, 9, 40],
  Aluminum: [900, 23, 100],
  Steel: [490, 12, 250],
  Titanium: [520, 9, 300],
  Copper: [385, 17, 70],
  Gold: [129, 14, 50],
  Silver: [235, 19, 60],
  Wood: [1700, 5, 30],
  Rubber: [1900, 150, 15],
  Plastic: [1800, 95, 25],
  Concrete: [880, 10, 3],
  Ice: [2100, 51, 1],
  Water: [4184, 70, 0],
  Diamond: [510, 1, 2000],
  Ceramic: [850, 7, 55],
  "Carbon fiber": [800, 2, 600],
};
export function profile(o: Item) {
  const a = o.profile;
  return a ? [a.cp, a.alpha, a.strength] : properties[o.material];
}
export const defaults = {
  angle: 30,
  staticMu: 0.55,
  length: 2,
  k: 20,
  damping: 0.12,
  stretch: 0.5,
  temp: 360,
  ambient: 293,
  power: 0,
  transfer: 30,
  fluid: 1000,
  stop: 0.0002,
  area: 0.00025,
};
export type Lab = { type: Type } & typeof defaults;
export function lab(type: Type): Lab {
  return { ...defaults, type };
}
export const limits: Record<keyof typeof defaults, [number, number, string]> = {
  angle: [0, 85, "°"],
  staticMu: [0, 2, ""],
  length: [0.2, 6, "m"],
  k: [0.1, 250, "N/m"],
  damping: [0, 3, "s⁻¹"],
  stretch: [0.01, 1.5, "m"],
  temp: [1, 2000, "K"],
  ambient: [1, 2000, "K"],
  power: [0, 5000, "W"],
  transfer: [0.01, 500, "W/K"],
  fluid: [1, 14000, "kg/m³"],
  stop: [0.000001, 0.1, "m"],
  area: [0.000001, 1, "m²"],
};
export const inputs: Record<Type, (keyof typeof defaults)[]> = {
  Incline: ["angle", "staticMu"],
  Pendulum: ["angle", "length", "damping"],
  Spring: ["stretch", "k", "damping"],
  Thermal: ["temp", "ambient", "transfer", "power"],
  Buoyancy: ["fluid"],
  Fracture: ["stop", "area"],
};
export function validLab(l: Lab) {
  return (
    types.includes(l.type) &&
    Object.entries(limits).every(([k, [a, b]]) => {
      const v = l[k as keyof typeof defaults];
      return Number.isFinite(v) && v >= a && v <= b;
    })
  );
}
export function pair(
  x: number,
  v: number,
  h: number,
  acc: (x: number, v: number) => number,
) {
  const a = acc(x, v),
    b = acc(x + (v * h) / 2, v + (a * h) / 2),
    c = acc(x + ((v + (a * h) / 2) * h) / 2, v + (b * h) / 2),
    d = acc(x + (v + (b * h) / 2) * h, v + c * h);
  return [
    x + h * (v + (h * (a + b + c)) / 6),
    v + (h * (a + 2 * b + 2 * c + d)) / 6,
  ];
}
export function model(p: Project, o: Item, previous: number[], dt: number) {
  const l = p.lab!,
    g = p.g,
    m = o.mass,
    A = (l.angle * Math.PI) / 180,
    L = l.length,
    [w, h, d] = o.size;
  let [x, v] = previous.length
    ? previous
    : [
        l.type === "Pendulum"
          ? A
          : l.type === "Spring"
            ? l.stretch
            : l.type === "Thermal"
              ? l.temp
              : l.type === "Buoyancy"
                ? o.pos[1]
                : 0,
        0,
      ];
  let pos: Vec = [0, 0, 0],
    vel: Vec = [0, 0, 0],
    rot = 0,
    normal = 0,
    temp = l.temp,
    expansion = 1,
    submerged = 0,
    period = 0,
    pe = 0,
    liquid = -1,
    heat = 0;
  if (l.type === "Incline") {
    normal = m * g * Math.cos(A);
    const a =
      Math.sin(A) <= l.staticMu * Math.cos(A)
        ? 0
        : Math.max(0, g * Math.sin(A) - (o.friction * normal) / m);
    x += v * dt + 0.5 * a * dt ** 2;
    v += a * dt;
    if (x >= 5) {
      x = 5;
      v = 0;
    }
    rot = -A;
    pos = [(x - 2.5) * Math.cos(A), 0.3 + (5 - x) * Math.sin(A), 0];
    vel = [v * Math.cos(A), -v * Math.sin(A), 0];
    pe = m * g * pos[1];
  } else if (l.type === "Pendulum") {
    [x, v] = pair(x, v, dt, (a, b) => (-g / L) * Math.sin(a) - l.damping * b);
    pos = [L * Math.sin(x), 0.4 + L * (1 - Math.cos(x)), 0];
    vel = [L * v * Math.cos(x), L * v * Math.sin(x), 0];
    period = g ? 2 * Math.PI * Math.sqrt(L / g) : 0;
    pe = m * g * L * (1 - Math.cos(x));
  } else if (l.type === "Spring") {
    [x, v] = pair(x, v, dt, (a, b) => (-l.k / m) * a - l.damping * b);
    pos = [0, 2 + x, 0];
    vel = [0, v, 0];
    pe = 0.5 * l.k * x * x;
    period = 2 * Math.PI * Math.sqrt(m / l.k);
  } else if (l.type === "Thermal") {
    const [cp, alpha] = profile(o);
    if (!o.profile && ["Ice", "Water"].includes(o.material)) {
      const latent = 333500,
        ref = 273.15;
      const initial =
        l.temp < ref ? 2100 * (l.temp - ref) : latent + 4184 * (l.temp - ref);
      v += (dt * (l.power + l.transfer * (l.ambient - x))) / m;
      const H = initial + v;
      liquid = Math.min(1, Math.max(0, H / latent));
      x =
        H < 0 ? ref + H / 2100 : H <= latent ? ref : ref + (H - latent) / 4184;
      temp = x;
      heat = m * v;
      expansion = 1 + alpha * 1e-6 * (x - l.temp);
    } else {
      const equilibrium = l.ambient + l.power / l.transfer;
      x += (equilibrium - x) * -Math.expm1((-dt * l.transfer) / (cp * m));
      temp = x;
      expansion = 1 + alpha * 1e-6 * (x - l.temp);
      heat = m * cp * (temp - l.temp);
    }
  } else if (l.type === "Buoyancy") {
    const displaced = (y: number) => w * d * Math.min(h, Math.max(0, 1 - y));
    [x, v] = pair(
      x,
      v,
      dt,
      (y, u) => g * ((l.fluid * displaced(y)) / m - 1) - 3 * u,
    );
    if (x < 0) {
      x = 0;
      v = Math.max(v, 0);
    }
    submerged = displaced(x);
    normal = g * l.fluid * submerged;
    pos = [0, x, 0];
    vel = [0, v, 0];
    pe = m * g * x;
  }
  return {
    state: [x, v],
    p: pos,
    v: vel,
    q: [0, 0, Math.sin(rot / 2), Math.cos(rot / 2)] as [
      number,
      number,
      number,
      number,
    ],
    height: pos[1],
    normal,
    temp,
    expansion,
    submerged,
    liquid,
    period,
    pe,
    heat,
  };
}
