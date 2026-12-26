import { Vector3, Quaternion } from "three";
import R from "@dimforge/rapier3d-compat";
import type { Item, Vec } from "./data";
import { profile } from "./models";
export type Piece = { mesh: number[]; center: Vec; mass: number };
export type Pose = {
  p: Vec;
  q: [number, number, number, number];
  v: Vec;
  spin: Vec;
};
export function pose(b: R.RigidBody): Pose {
  const { x, y, z, w } = b.rotation();
  const vec = (u: R.Vector): Vec => [u.x, u.y, u.z];
  return {
    q: [x, y, z, w],
    p: vec(b.translation()),
    v: vec(b.linvel()),
    spin: vec(b.angvel()),
  };
}
// Partition the open shell into non-overlapping angular strips and a bottom ring.
export function partition(o: Item, count: number) {
  const [w, h, d] = o.size,
    t = o.wall || Math.min(w, h, d) * 0.45;
  const cells: Piece[] = [];
  const row = (j: number, i: number) =>
    [0, t, h * (0.45 + 0.13 * Math.sin(13 * (i % count))), h][j];
  for (let i = 0; i < count; i++)
    for (let j = 0; j < 3; j++) {
      const points: Vec[] = [];
      for (const level of [j, j + 1])
        for (const [edge, inner] of [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ]) {
          const a = (2 * Math.PI * (i + edge)) / count;
          const y = row(level, i + edge);
          const scale = inner ? (j === 0 ? 0.0001 : 1 - (2 * t) / w) : 1;
          points.push([
            w * 0.5 * scale * Math.cos(a),
            y - h / 2,
            d * 0.5 * scale * Math.sin(a),
          ]);
        }
      const center = [0, 1, 2].map((k) =>
        points.reduce((s, a) => s + a[k] / 8, 0),
      ) as Vec;
      const mesh: number[] = [];
      for (const [a, b, c, f] of [
        [0, 1, 2, 3],
        [4, 7, 6, 5],
        [0, 4, 5, 1],
        [1, 5, 6, 2],
        [2, 6, 7, 3],
        [3, 7, 4, 0],
      ]) {
        for (const index of [a, b, c, a, c, f])
          mesh.push(...points[index].map((v, k) => (v - center[k]) * 0.997));
      }
      const thickness = points
        .slice(4)
        .reduce((s, v, k) => s + (v[1] - points[k][1]) / 4, 0);
      cells.push({
        mesh,
        center,
        mass: thickness * (j === 0 ? 1 : 1 - (1 - (2 * t) / w) ** 2),
      });
    }
  const sum = cells.reduce((s, a) => s + a.mass, 0);
  for (const cell of cells) cell.mass *= o.mass / sum;
  return cells;
}
export function split(
  world: R.World,
  body: R.RigidBody,
  o: Item,
  energy: number,
  stress: number,
) {
  const limit = profile(o)[2];
  const parts = partition(
    o,
    Math.min(16, 6 + Math.floor(2 * Math.sqrt(stress / limit))),
  );
  const pos = body.translation(),
    rot = body.rotation();
  const q = new Quaternion(rot.x, rot.y, rot.z, rot.w);
  const offset = parts.map((p) => new Vector3(...p.center).applyQuaternion(q));
  let bottom = 0;
  parts.forEach(({ mesh }, i) => {
    const point = new Vector3();
    for (let j = 0; j < mesh.length; j += 3)
      bottom = Math.min(
        bottom,
        offset[i].y + point.fromArray(mesh, j).applyQuaternion(q).y,
      );
  });
  const created: R.RigidBody[] = [];
  // Reserve work for crack initiation, dissipate most remaining energy.
  const budget =
    energy * (1 - limit / stress) * Math.min(0.25, 0.06 + 0.18 * o.bounce);
  const velocities = parts.map(({ center: [x, y, z] }, j): Vec => [
    (2 * x) / o.size[0],
    0.28 + 0.16 * (1 + Math.cos(j * 7)) + (0.25 * y) / o.size[1],
    (2 * z) / o.size[2],
  ]);
  for (const k of [0, 2]) {
    const mean =
      parts.reduce((s, p, j) => s + p.mass * velocities[j][k], 0) / o.mass;
    velocities.forEach((v) => (v[k] -= mean));
  }
  const speed = Math.sqrt(
    (2 * budget) /
      parts.reduce(
        (s, p, j) => s + p.mass * Math.hypot(...velocities[j]) ** 2,
        0,
      ),
  );
  const hulls = parts.map((a) =>
    R.ColliderDesc.convexHull(new Float32Array(a.mesh)),
  );
  if (hulls.some((h) => !h)) return;
  body.setEnabled(false);
  parts.forEach((a, j) => {
    const { x, y, z } = offset[j],
      v = velocities[j];
    const b = world.createRigidBody(
      R.RigidBodyDesc.dynamic()
        .setTranslation(
          pos.x + x,
          Math.max(pos.y, -bottom + 0.001) + y,
          pos.z + z,
        )
        .setRotation(rot)
        .setLinvel(v[0] * speed, v[1] * speed, v[2] * speed)
        .setCcdEnabled(true)
        .setAngularDamping(0.35),
    );
    world.createCollider(
      hulls[j]!.setFriction(o.friction)
        .setRestitution(o.bounce * 0.5)
        .setMass(a.mass),
      b,
    );
    created.push(b);
  });
  return { parts, bodies: created, budget };
}
