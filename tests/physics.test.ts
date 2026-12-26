import { test } from "node:test";
import assert from "node:assert/strict";
import R from "@dimforge/rapier3d-compat";
import { Simulation, energy, rk4, forecast } from "../src/physics";
import { preset, validate } from "../src/data";
await R.init();
function near(actual: number, expected: number, tol: number) {
  assert.ok(Math.abs(actual - expected) < tol, actual + " vs " + expected);
}
test("Earth vacuum fall time and impact speed", () => {
  const p = preset(),
    s = new Simulation(p);
  const ideal = forecast(p.items[0], p.g);
  near(ideal.t, 1.428, 0.001);
  near(ideal.speed, 14.007, 0.001);
  for (let j = 0; j < 100; j++) s.next();
  console.log(s.events[0]);
  near(s.events[0].t, ideal.t, 0.01);
  near(s.events[0].speed, ideal.speed, 0.09);
  s.dispose();
});
test("potential energy", () => near(energy(2, 0, 10, 9.81).pe, 196.2, 1e-8));
test("uniform fall independent of mass, energy conserved before contact", () => {
  const p = preset();
  for (const m of [0.1, 20]) {
    p.items[0].mass = m;
    const s = new Simulation(p);
    for (let j = 0; j < 60; j++) s.next();
    const r = s.frames[60].values[0];
    near(r.height, 5.095, 0.01);
    near(r.total / (98.1 * m), 1, 0.001);
    s.index = 0;
    s.next();
    assert.equal(s.index, 1);
    assert.equal(s.frames.length, 61);
    s.dispose();
  }
});
test("isolated elastic spheres conserve momentum and kinetic energy", () => {
  const p = preset(2);
  p.g = 0;
  const s = new Simulation(p);
  for (let j = 0; j < 65; j++) s.next();
  const [a, b] = s.frames[65].values;
  near(a.v[0], -0.5, 0.005);
  near((a.v[0] + b.v[0]) * p.items[0].mass, 0, 0.001);
  near((a.ke + b.ke) / (s.frames[0].values[0].ke * 2), 1, 0.01);
  s.dispose();
});
test("RK4 convergence for exponential decay", () => {
  const err = (n: number) =>
    Math.abs(
      Array.from({ length: n }).reduce<number>(
        (v, _, i) => rk4(v, i / n, 1 / n, (_, y) => -y),
        1,
      ) - Math.exp(-1),
    );
  assert.ok(err(10) < err(5) / 12);
});
test("projectile follows constant gravity and reaches the ground", () => {
  const p = preset(1),
    s = new Simulation(p);
  for (let j = 0; j < 60; j++) s.next();
  const r = s.frames[60].values[0];
  near(r.p[0], 2, 0.001);
  near(r.height, 6.095, 0.01);
  for (let j = 0; j < 80; j++) s.next();
  near(s.events[0].t, forecast(p.items[0], p.g).t, 0.01);
  s.dispose();
});
test("reject invalid mass", () => {
  const p = preset();
  p.items[0].mass = -1;
  assert.throws(() => validate(p));
});
