import { test } from "node:test";
import assert from "node:assert/strict";
import R from "@dimforge/rapier3d-compat";
import { Simulation } from "../src/physics";
import { preset } from "../src/data";
import { segment, reconstruct, stl } from "../src/reconstruct";
import { marker } from "../src/xr";
import { propose, explain } from "../src/newton";
import { selectLocale } from "../src/i18n";
await R.init();
test("Newton uses the experiment's gravity, mass and friction in Azerbaijani", () => {
  selectLocale("az");
  const p = propose("Marsda 2 kq topu 50 m hündürlükdən burax", preset(0))!;
  const s = new Simulation(p);
  try {
    const answer = explain("Cazibə nədir?", s, 0);
    assert.match(answer, /cəzb edir/);
    assert.match(answer, /7\.420 N/);
    assert.ok(
      explain("Sürtünmə nədir?", s, 0).includes(p.items[0].friction.toFixed(3)),
    );
  } finally {
    s.dispose();
    selectLocale("en");
  }
});
test("independent fragments preserve mass, move and retain replay poses", () => {
  const p = preset(8),
    s = new Simulation(p);
  try {
    for (let i = 0; i < 105; i++) s.next();
    const f = s.fracture!;
    assert.ok(f.bodies.length >= 6);
    assert.ok(!s.bodies[0].isEnabled());
    assert.ok(
      Math.abs(
        f.bodies.reduce((sum, b) => sum + b.mass(), 0) - p.items[0].mass,
      ) < 1e-5,
    );
    const first = s.frames.find((x) => x.values[0].pieces)!.values[0].pieces!;
    assert.notDeepEqual(first, s.frames[105].values[0].pieces);
    for (let i = 106; i <= 420; i++) {
      s.next();
      if (i >= 180)
        assert.ok(
          s.frames[i].values[0].ke < 0.005,
          "unexpected energy injection at frame " + i,
        );
    }
    assert.ok(s.frames.every((x) => Number.isFinite(x.values[0].total)));
  } finally {
    s.dispose();
  }
});
function view(width: number, angle: number) {
  const px = new Uint8ClampedArray(64 * 64 * 4);
  for (let x = 8; x < 8 + width; x++)
    for (let y = 8; y < 48; y++) px.set([255, 0, 225, 255], (x + y * 64) * 4);
  return segment(px, 64, 1, angle);
}
test("orthogonal silhouettes recover calibrated depth, STL in mm", () => {
  const v = view(40, 0),
    w = view(20, 90);
  const m = reconstruct([v, w]);
  assert.ok(Math.abs(m.depth - 0.5) < 0.01);
  assert.ok(m.fraction > 0.95);
  const o = preset(0).items[0];
  o.mesh = m.mesh;
  const bytes = stl(o);
  assert.equal(
    bytes.byteLength,
    84 + 50 * new DataView(bytes).getUint32(80, true),
  );
  assert.throws(() => reconstruct([view(0, 0)]));
});
test("marker position and rejection of empty frames", () => {
  assert.equal(marker(view(0, 0).pixels, 64, 64), undefined);
  const r = marker(view(20, 0).pixels, 64, 64)!;
  assert.ok(
    Math.abs(r.x - 17.5 / 64) < 0.001 && Math.abs(r.y - 27.5 / 64) < 0.001,
  );
});
test("Newton parses commands in four languages and distinguishes questions", () => {
  for (const cmd of [
    "Marsda 2 kq polad topu 50 m hündürlükdən burax",
    "Drop a 2 kg steel ball from 50 meters on Mars without air resistance",
    "Mars 2 kg 50 m bırak",
    "Сбрось 2 кг с 50 м на Марсе",
  ]) {
    const p = propose(cmd, preset(0))!;
    assert.equal(p.planet, "Mars", cmd);
    assert.equal(p.items[0].mass, 2);
    assert.equal(p.items[0].pos[1], 50);
  }
  assert.equal(propose("Why drop 2 kg from 50 m?", preset(0)), undefined);
});
