import { test } from "node:test";
import { pathPrediction } from "../src/forecast";
import assert from "node:assert/strict";
import R from "@dimforge/rapier3d-compat";
import { Simulation } from "../src/physics";
import { preset, validate } from "../src/data";
import { applyLaw, compile } from "../src/laws";
await R.init();
function measure(j: number, n: number, options = {}) {
  const p = preset(j);
  Object.assign(p.lab!, options);
  const s = new Simulation(validate(p));
  for (let k = 0; k < n; k++) s.next();
  const r = s.frames[n].values[0];
  s.dispose();
  return r;
}
test("static and sliding friction", () => {
  assert.equal(measure(3, 60, { angle: 10 }).speed, 0);
  assert.ok(measure(3, 30).speed > 1);
});
test("pendulum and spring energy", () => {
  for (const j of [4, 5]) {
    const a = measure(j, 0, { damping: 0 }),
      b = measure(j, 77, { damping: 0 });
    assert.ok(Math.abs(a.total - b.total) < 0.00001);
    assert.ok(b.period > 0);
  }
});
test("cooling and heating", () => {
  assert.ok(measure(6, 300).temp < 360);
  assert.ok(measure(6, 300, { power: 4000 }).temp > 360);
});
test("buoyancy, displacement and bottom", () => {
  const a = measure(7, 900);
  assert.ok(Math.abs(a.height - 0.8375) < 0.002);
  assert.ok(measure(7, 300, { fluid: 100 }).height < 0.001);
});
test("impact and threshold", () => {
  assert.equal(measure(8, 95).broken, true);
  assert.equal(measure(8, 95, { stop: 0.05 }).broken, false);
});
test("restricted rules and force", () => {
  for (const code of [
    "force.y=window.open()",
    "force.x=globalThis",
    "force.y=3;alert(1)",
    "world.gravity=" + "2+".repeat(100) + "1",
  ])
    assert.throws(() => compile(code));
  const { project } = applyLaw(
    preset(),
    0,
    "world.gravity = 0\nobject.mass = 2\nforce.x = 10*cos(time)",
  );
  const s = new Simulation(project);
  for (let n = 0; n < 60; n++) s.next();
  assert.ok(Math.abs(s.frames[60].values[0].v[0] - 5 * Math.sin(1)) < 0.01);
  s.dispose();
});
test("ice melts at fixed temperature before warming", () => {
  const p = preset(6);
  const o = p.items[0];
  o.material = "Ice";
  o.mass = 0.1;
  p.lab!.temp = 272;
  p.lab!.power = 1000;
  p.lab!.ambient = 273.15;
  const s = new Simulation(validate(p));
  for (let i = 0; i < 120; i++) s.next();
  const r = s.frames[120].values[0];
  assert.equal(r.temp, 273.15);
  assert.ok(r.liquid > 0 && r.liquid < 1);
  s.dispose();
});
test("downwind RK4 preview follows drag before collision", () => {
  const p = preset(1);
  p.air = 1.225;
  const a = pathPrediction(p.items[0], p).at(-1)!;
  p.wind = 10;
  const b = pathPrediction(p.items[0], p).at(-1)!;
  assert.ok(b[0] > a[0]);
  assert.equal(b[1], 0);
});
