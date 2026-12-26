import { test } from "node:test";
import assert from "node:assert/strict";
import R from "@dimforge/rapier3d-compat";
import {
  make,
  materials,
  material,
  library,
  volume,
  validate,
  preset,
} from "../src/data";
import { Simulation } from "../src/physics";
await R.init();
test("16 objects × 16 materials retain valid mass and fall in vacuum", () => {
  const names = Object.keys(library),
    surfaces = Object.keys(materials);
  assert.equal(names.length, 16);
  assert.equal(surfaces.length, 16);
  for (const m of surfaces) {
    const p = preset(0);
    p.air = 0;
    p.items = names.map((n, i) => material(make(n, i * 2, 10), m));
    const sim = new Simulation(validate(p));
    try {
      for (let j = 0; j < 30; j++) sim.next();
      for (const [i, o] of p.items.entries()) {
        assert.equal(o.mass, materials[m][0] * volume(o));
        assert.ok(
          Math.abs(sim.frames[30].values[i].height - (10 - p.g / 8)) < 0.01,
          o.name + " " + m,
        );
      }
    } finally {
      sim.dispose();
    }
  }
});
