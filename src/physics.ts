import { pose, split, type Pose } from "./fracture";
import { model, profile } from "./models";
import { compile } from "./laws";
import R from "@dimforge/rapier3d-compat";
import type { Item, Project, Vec } from "./data";
export const dt = 1 / 240,
  fps = 60;
export const energy = (m: number, v: number, h: number, g: number) => ({
  ke: (m * v * v) / 2,
  pe: m * g * h,
});
export function forecast(o: Item, g: number) {
  const [vx, vy, vz] = o.v,
    h = o.pos[1];
  const t = g
    ? (vy + Math.sqrt(vy * vy + 2 * g * h)) / g
    : vy < 0
      ? -h / vy
      : Infinity;
  return { t, speed: Math.sqrt(vx * vx + vy * vy + vz * vz + 2 * g * h) };
}
export function rk4(
  y: number,
  t: number,
  h: number,
  f: (t: number, y: number) => number,
) {
  const a = f(t, y),
    b = f(t + h / 2, y + (h * a) / 2),
    c = f(t + h / 2, y + (h * b) / 2),
    d = f(t + h, y + h * c);
  return y + (h * (a + 2 * b + 2 * c + d)) / 6;
}
export type Reading = {
  pieces?: Pose[];
  liquid: number;
  temp: number;
  normal: number;
  heat: number;
  submerged: number;
  expansion: number;
  period: number;
  acc: number;
  force: number;
  spin: Vec;
  stress: number;
  broken: boolean;
  p: Vec;
  v: Vec;
  q: [number, number, number, number];
  speed: number;
  ke: number;
  pe: number;
  height: number;
  momentum: number;
  total: number;
};
export type Frame = { state?: number[]; t: number; values: Reading[] };
export class Simulation {
  rules?: ReturnType<typeof compile>["rules"];
  fracture?: ReturnType<typeof split>;
  state: number[] = [];
  fault = "";
  world: R.World;
  queue = new R.EventQueue(true);
  frames: Frame[] = [];
  events: {
    t: number;
    id: string;
    name: string;
    speed: number;
    impulse: number;
    energy: number;
  }[] = [];
  bodies: R.RigidBody[] = [];
  index = 0;
  constructor(public project: Project) {
    this.state = project.seed ?? [];
    const { items, g } = project;
    if (project.law) this.rules = compile(project.law.code).rules;
    this.world = new R.World({ x: 0, y: -g, z: 0 });
    this.world.timestep = dt;
    this.world.createCollider(
      (project.mode === "Fracture"
        ? new R.ColliderDesc(new R.HalfSpace({ x: 0, y: 1, z: 0 }))
        : R.ColliderDesc.cuboid(10000, 0.1, 10000).setTranslation(0, -0.1, 0)
      )
        .setRestitution(0)
        .setFriction(1),
    );
    for (const o of items) {
      const [x, y, z] = o.pos,
        [w, h, d] = o.size;
      const b = this.world.createRigidBody(
        R.RigidBodyDesc.dynamic()
          .setTranslation(x, y + h / 2, z)
          .setLinvel(...o.v)
          .setCcdEnabled(true),
      );
      if (o.orientation) {
        const [x, y, z, w] = o.orientation;
        b.setRotation({ x, y, z, w }, true);
      }
      if (o.spin) {
        const [x, y, z] = o.spin;
        b.setAngvel({ x, y, z }, true);
      }
      const cloud =
        o.fill && o.mesh
          ? new Float32Array(o.mesh.map((a, k) => a * o.size[k % 3]))
          : undefined;
      const c = cloud
        ? (R.ColliderDesc.convexHull(cloud) ??
          R.ColliderDesc.cuboid(w / 2, h / 2, d / 2))
        : o.shape === "ball" && w === h && w === d
          ? R.ColliderDesc.ball(w / 2)
          : ["cup", "bottle", "coil", "cylinder"].includes(o.shape)
            ? R.ColliderDesc.cylinder(h / 2, w / 2)
            : R.ColliderDesc.cuboid(w / 2, h / 2, d / 2);
      this.world.createCollider(
        c
          .setMass(o.mass)
          .setFriction(o.friction)
          .setFrictionCombineRule(R.CoefficientCombineRule.Min)
          .setRestitution(o.bounce)
          .setRestitutionCombineRule(R.CoefficientCombineRule.Max)
          .setActiveEvents(R.ActiveEvents.COLLISION_EVENTS),
        b,
      );
      this.bodies.push(b);
    }
    this.record();
  }
  record() {
    const values = this.bodies.map((b, i): Reading => {
      const o = this.project.items[i],
        { x, y, z } = b.translation(),
        q = b.rotation(),
        u = b.linvel();
      const speed = Math.hypot(u.x, u.y, u.z),
        height = Math.max(0, y - o.size[1] / 2);
      const { pe } = energy(o.mass, speed, height, this.world.gravity.y * -1);
      const aux =
        this.project.lab && this.project.lab.type !== "Fracture"
          ? model(this.project, o, this.state, 0)
          : null;
      const out = aux ?? {
        p: [x, height, z] as Vec,
        height,
        q: [q.x, q.y, q.z, q.w] as Reading["q"],
        v: [u.x, u.y, u.z] as Vec,
        pe,
        liquid: -1,
        temp: 293,
        normal: 0,
        heat: 0,
        submerged: 0,
        expansion: 1,
        period: 0,
      };
      const pieces = this.fracture?.bodies.map(pose);
      let shardEnergy = 0,
        shardPotential = 0;
      if (pieces && this.fracture) {
        const parts = this.fracture.parts;
        for (let j = 0; j < 3; j++) {
          out.p[j] =
            pieces.reduce((s, a, k) => s + a.p[j] * parts[k].mass, 0) / o.mass;
          out.v[j] =
            pieces.reduce((s, a, k) => s + a.v[j] * parts[k].mass, 0) / o.mass;
        }
        out.height = out.p[1];
        shardEnergy = pieces.reduce(
          (s, a, k) => s + (parts[k].mass * Math.hypot(...a.v) ** 2) / 2,
          0,
        );
        shardPotential = o.mass * this.project.g * (out.height - o.size[1] / 2);
        out.pe = shardPotential;
      }
      const prev = this.frames.at(-1)?.values[i];
      const sp = Math.hypot(...out.v),
        K = pieces ? shardEnergy : 0.5 * o.mass * sp ** 2;
      const acc = prev
        ? Math.hypot(...out.v.map((n, j) => n - prev.v[j])) * fps
        : 0;
      const a = b.angvel(),
        l = this.project.lab;
      const stress =
        l?.type === "Fracture"
          ? (this.events[0]?.energy ?? 0) / (l.stop * l.area * 1e6)
          : 0;
      return {
        ...out,
        stress,
        pieces,
        broken: !!pieces,
        spin: [a.x, a.y, a.z],
        acc,
        force: acc * o.mass,
        speed: sp,
        ke: K,
        total: K + out.pe,
        momentum: o.mass * sp,
      };
    });
    this.frames.push({
      state: this.state.length ? [...this.state] : undefined,
      t: this.frames.length / fps,
      values,
    });
  }
  next() {
    if (this.index < this.frames.length - 1) {
      this.index++;
      return;
    }
    if (this.index >= 3600) return;
    if (this.fault) return;
    for (let k = 0; k < 4; k++) {
      if (this.fracture) {
        this.world.step(this.queue);
        continue;
      }
      if (this.project.lab && this.project.lab.type !== "Fracture") {
        this.state = model(
          this.project,
          this.project.items[0],
          this.state,
          dt,
        ).state;
        continue;
      }
      let air = this.project.air;
      if (this.rules) {
        const idx = this.project.items.findIndex(
            (o) => o.id === this.project.law?.id,
          ),
          body = this.bodies[idx],
          u = body.linvel();
        const c = {
          time: (this.project.offset ?? 0) + this.index / fps + k * dt,
          v: [u.x, u.y, u.z] as Vec,
        };
        try {
          const g = this.rules.get("world.gravity")?.(c) ?? this.project.g;
          air = this.rules.get("world.air_density")?.(c) ?? air;
          const [x, y, z] = ["x", "y", "z"].map(
            (a) => (this.rules!.get("force." + a)?.(c) ?? 0) * dt,
          );
          if (
            Math.abs(g) > 100 ||
            air < 0 ||
            air > 10 ||
            Math.hypot(x, y, z) / this.project.items[idx].mass > 500
          )
            throw Error("Limit");
          this.world.gravity = { x: 0, y: -g, z: 0 };
          body.applyImpulse({ x, y, z }, true);
        } catch {
          this.fault = "RealityScript · " + c.time.toFixed(3) + " s";
          return;
        }
      }
      const prior = this.bodies.map((b) => b.linvel());
      const before = this.bodies.map((b, i) => {
        const u = b.linvel(),
          s = Math.hypot(u.x, u.y, u.z),
          o = this.project.items[i];
        if (air) {
          const vx = u.x - (this.project.wind ?? 0);
          const a =
            -0.5 *
            air *
            0.47 *
            o.size[0] *
            o.size[2] *
            Math.hypot(vx, u.y, u.z) *
            dt;
          const impulse = Math.max(a, -o.mass);
          b.applyImpulse(
            { x: vx * impulse, y: u.y * impulse, z: u.z * impulse },
            false,
          );
        }
        return s;
      });
      this.world.step(this.queue);
      this.queue.drainCollisionEvents((a, b, start) => {
        if (!start || this.events.length > 500) return;
        const t = this.index / fps + (k + 1) * dt;
        this.bodies.forEach((body, i) => {
          if ([a, b].includes(body.collider(0).handle) && before[i] > 0.05) {
            const o = this.project.items[i];
            const v = body.linvel(),
              a = prior[i];
            this.events.push({
              impulse: o.mass * Math.hypot(v.x - a.x, v.y - a.y, v.z - a.z),
              t,
              id: o.id,
              name: o.name,
              speed: before[i],
              energy: (o.mass * before[i] ** 2) / 2,
            });
          }
        });
      });
      const l = this.project.lab,
        event = this.events[0];
      if (l?.type === "Fracture" && event) {
        const o = this.project.items[0],
          stress = event.energy / (l.stop * l.area * 1e6);
        if (profile(o)[2] > 0 && stress > profile(o)[2])
          this.fracture = split(
            this.world,
            this.bodies[0],
            o,
            event.energy,
            stress,
          );
      }
    }
    this.index++;
    this.record();
  }
  dispose() {
    this.queue.free();
    this.world.free();
  }
}
