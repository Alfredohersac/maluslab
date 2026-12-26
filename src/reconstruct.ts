import type { Vec, Item } from "./data";
export type View = {
  pixels: Uint8ClampedArray;
  mask: Uint8Array;
  size: number;
  aspect: number;
  angle: number;
  threshold: number;
};
export function segment(
  pixels: Uint8ClampedArray,
  size: number,
  aspect: number,
  angle: number,
  threshold = 48,
): View {
  const count = size * size;
  const edges: number[] = [];
  for (let x = 0; x < size; x++)
    edges.push(x, count - 1 - x, x * size, (x + 1) * size - 1);
  const bg = [0, 1, 2, 3].map(
    (k) =>
      edges.map((i) => pixels[i * 4 + k]).sort((a, b) => a - b)[
        edges.length >> 1
      ],
  );
  const keep = new Uint8Array(count);
  for (let i = 0; i < count; i++) {
    const d = 4 * i;
    if (
      pixels[d + 3] > 40 &&
      (bg[3] < 40 ||
        Math.hypot(
          pixels[d] - bg[0],
          pixels[d + 1] - bg[1],
          pixels[d + 2] - bg[2],
        ) > threshold)
    )
      keep[i] = 1;
  }
  // Connected components suppress isolated edges and speckles.
  const mask = new Uint8Array(count),
    labels = new Int32Array(count);
  let largest = 0,
    id = 0,
    best = 0;
  for (let i = 0; i < count; i++) {
    if (!keep[i] || labels[i]) continue;
    const queue = [i];
    labels[i] = ++id;
    for (let j = 0; j < queue.length; j++) {
      const p = queue[j];
      for (const q of [p + 1, p - 1, p + size, p - size]) {
        if (
          q < 0 ||
          q >= count ||
          !keep[q] ||
          labels[q] ||
          Math.abs((q % size) - (p % size)) > 1
        )
          continue;
        labels[q] = id;
        queue.push(q);
      }
    }
    if (queue.length > largest) {
      best = id;
      largest = queue.length;
    }
  }
  if (best) for (let i = 0; i < count; i++) if (labels[i] === best) mask[i] = 1;
  return { pixels, mask, size, angle, threshold, aspect };
}
export function describe(v: View) {
  const { mask, size, pixels } = v;
  let x0 = size,
    y0 = size,
    x1 = 0,
    y1 = 0,
    n = 0;
  const rgb = [0, 0, 0];
  for (let i = 0; i < mask.length; i++)
    if (mask[i]) {
      const x = i % size,
        y = Math.floor(i / size);
      n++;
      x0 = Math.min(x, x0);
      x1 = Math.max(x, x1);
      y0 = Math.min(y, y0);
      y1 = Math.max(y, y1);
      for (let c = 0; c < 3; c++) rgb[c] += pixels[i * 4 + c];
    }
  const w = x1 - x0 + 1,
    h = y1 - y0 + 1;
  if (n < 50 || n > size * size * 0.98 || Math.min(w, h) < 4)
    throw Error("Plain background");
  const ratio = h / (w * v.aspect),
    fill = n / (h * w);
  const type =
    ratio > 2
      ? "Water bottle"
      : ratio > 1.2
        ? "Glass cup"
        : ratio < 0.68
          ? "Brick"
          : fill < 0.89
            ? "Rubber ball"
            : "Wooden cube";
  const color =
    "#" +
    rgb
      .map((x) =>
        Math.round(x / n)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("");
  const angle = (v.angle * Math.PI) / 180;
  return {
    ratio,
    fill,
    type,
    color,
    c: Math.cos(angle),
    s: Math.sin(angle),
    hit: (u: number, y: number) => {
      const a = Math.floor((u + 0.5) * w),
        b = Math.floor((0.5 - y) * h);
      return (
        a >= 0 &&
        a < w &&
        b >= 0 &&
        b < h &&
        mask[(b + y0) * size + a + x0] === 1
      );
    },
  };
}
export function reconstruct(views: View[], N = 32) {
  if (!views.length) throw Error("Plain background");
  const silhouettes = views.map(describe),
    front = silhouettes[0];
  const side = silhouettes.find((v) => Math.abs(v.c) < 0.001);
  const depth = side
    ? Math.max(0.05, Math.min(10, front.ratio / side.ratio))
    : 1;
  const grid = new Uint8Array(N ** 3);
  const at = (i: number, j: number, k: number) => i + N * (j + N * k);
  const inside = (i: number, j: number, k: number) =>
    Math.min(i, j, k) >= 0 && Math.max(i, j, k) < N && grid[at(i, j, k)] === 1;
  let count = 0;
  const rounded =
    views.length === 1 && !["Brick", "Wooden cube"].includes(front.type);
  for (let i = 0; i < N; i++)
    for (let j = 0; j < N; j++)
      for (let k = 0; k < N; k++) {
        const x = (i + 0.5) / N - 0.5,
          y = (j + 0.5) / N - 0.5,
          z = (k + 0.5) / N - 0.5;
        if (
          !silhouettes.every((v) =>
            v.hit(((x * v.c + z * depth * v.s) * v.ratio) / front.ratio, y),
          )
        )
          continue;
        if (rounded && !front.hit(Math.sign(x || 1) * Math.hypot(x, z), y))
          continue;
        grid[at(i, j, k)] = 1;
        count++;
      }
  if (!count) throw Error("Plain background");
  // Greedy merging of coplanar faces, oriented outwards.
  const mesh: number[] = [];
  for (let axis = 0; axis < 3; axis++)
    for (const sign of [-1, 1])
      for (let i = 0; i < N; i++) {
        const coords = (a: number, b: number, c: number): Vec =>
          axis === 0 ? [a, b, c] : axis === 1 ? [c, a, b] : [b, c, a];
        const faces = new Uint8Array(N * N);
        for (let u = 0; u < N; u++)
          for (let v = 0; v < N; v++)
            if (
              inside(...coords(i, u, v)) &&
              !inside(...coords(i + sign, u, v))
            )
              faces[u + v * N] = 1;
        for (let v = 0; v < N; v++)
          for (let u = 0; u < N; u++) {
            if (!faces[u + v * N]) continue;
            let a = 1,
              b = 1;
            while (u + a < N && faces[u + a + v * N]) a++;
            rows: while (v + b < N) {
              for (let x = 0; x < a; x++)
                if (!faces[u + x + (v + b) * N]) break rows;
              b++;
            }
            for (let y = v; y < v + b; y++)
              faces.fill(0, y * N + u, y * N + u + a);
            for (const n of sign > 0
              ? [0, 1, 2, 0, 2, 3]
              : [0, 2, 1, 0, 3, 2]) {
              mesh.push(
                ...coords(
                  i + (sign > 0 ? 1 : 0),
                  u + (n === 1 || n === 2 ? a : 0),
                  v + (n >= 2 ? b : 0),
                ).map((x) => x / N - 0.5),
              );
            }
          }
      }
  if (mesh.length > 270000 && N > 16) return reconstruct(views, 16);
  return { mesh, depth, fraction: count / N ** 3, ...front };
}
export function stl(o: Item) {
  const mesh = o.mesh!,
    buffer = new ArrayBuffer(84 + (mesh.length / 9) * 50),
    v = new DataView(buffer);
  v.setUint32(80, mesh.length / 9, true);
  for (let k = 0; k < mesh.length; k += 9) {
    const offset = 84 + 50 * (k / 9),
      p = mesh.slice(k, k + 9).map((x, i) => x * o.size[i % 3] * 1000);
    const a = p.slice(3, 6).map((x, i) => x - p[i]),
      b = p.slice(6).map((x, i) => x - p[i]);
    const n = [0, 1, 2].map(
      (_, i) =>
        a[(i + 1) % 3] * b[(i + 2) % 3] - a[(i + 2) % 3] * b[(i + 1) % 3],
    );
    const len = Math.hypot(...n) || 1;
    [...n.map((x) => x / len), ...p].forEach((x, i) =>
      v.setFloat32(offset + i * 4, x, true),
    );
  }
  return buffer;
}
