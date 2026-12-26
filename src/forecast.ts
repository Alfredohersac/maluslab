import type { Item, Project, Vec } from "./data";
// Preview integrates a separate point mass up to the first ground intercept.
export function pathPrediction(o: Item, p: Project) {
  const step = 1 / 120;
  const k = (0.5 * p.air * 0.47 * o.size[0] * o.size[2]) / o.mass;
  const rate = (s: number[]) => {
    const [, , , vx, vy, vz] = s,
      u = vx - (p.wind ?? 0),
      drag = k * Math.hypot(u, vy, vz);
    return [vx, vy, vz, -drag * u, -p.g - drag * vy, -drag * vz];
  };
  let state = [...o.pos, ...o.v];
  const result: Vec[] = [[...o.pos]];
  for (let j = 0; j < 1200; j++) {
    const at = (a: number[], fraction: number) =>
      state.map((x, i) => x + step * fraction * a[i]);
    const a = rate(state),
      b = rate(at(a, 0.5)),
      c = rate(at(b, 0.5)),
      d = rate(at(c, 1));
    const next = state.map(
      (x, i) => x + (step * (a[i] + 2 * b[i] + 2 * c[i] + d[i])) / 6,
    );
    if (next.some((x) => !Number.isFinite(x) || Math.abs(x) > 3000)) break;
    if (next[1] <= 0) {
      const f = state[1] / (state[1] - next[1] || 1);
      result.push([
        state[0] + (next[0] - state[0]) * f,
        0,
        state[2] + (next[2] - state[2]) * f,
      ]);
      break;
    }
    state = next;
    if (j % 4 === 0) result.push([state[0], state[1], state[2]]);
  }
  return result;
}
