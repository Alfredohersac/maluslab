import { materials, material, validate, type Project, type Vec } from "./data";
type Context = { time: number; v: Vec };
type Formula = (c: Context) => number;
const math: Record<string, (...x: number[]) => number> = {
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  sqrt: Math.sqrt,
  exp: Math.exp,
  log: Math.log,
  abs: Math.abs,
  min: Math.min,
  max: Math.max,
  pow: Math.pow,
};
export function expression(source: string): Formula {
  const tokens =
    source.match(/(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?|[a-z_][\w.]*|[^\s]/gi) ??
    [];
  if (!tokens.length || tokens.length > 80) throw Error("Expression limit");
  let j = 0;
  function take(x: string) {
    if (tokens[j] !== x) throw Error("Expected " + x);
    j++;
  }
  function parse(min = 0): Formula {
    const a = tokens[j++];
    let fn: Formula;
    if (a === "-") {
      const f = parse(3);
      fn = (c) => -f(c);
    } else if (a === "(") {
      fn = parse();
      take(")");
    } else if (a === "time") fn = (c) => c.time;
    else if (/^velocity\.[xyz]$/.test(a))
      fn = (c) => c.v["xyz".indexOf(a.at(-1)!)];
    else if (Object.hasOwn(math, a)) {
      take("(");
      const args = [parse()];
      while (tokens[j] === ",") {
        j++;
        args.push(parse());
      }
      take(")");
      if (!["min", "max"].includes(a) && args.length !== (a === "pow" ? 2 : 1))
        throw Error(a + " argument count");
      fn = (c) => math[a](...args.map((f) => f(c)));
    } else if (Number.isFinite(Number(a))) fn = () => Number(a);
    else throw Error("Invalid token " + a);
    while (j < tokens.length) {
      const op = tokens[j],
        level = op === "+" || op === "-" ? 1 : op === "*" || op === "/" ? 2 : 0;
      if (!level || level < min) break;
      j++;
      const left = fn,
        right = parse(level + 1);
      fn = (c) =>
        op === "+"
          ? left(c) + right(c)
          : op === "-"
            ? left(c) - right(c)
            : op === "*"
              ? left(c) * right(c)
              : left(c) / right(c);
    }
    return fn;
  }
  const f = parse();
  if (j !== tokens.length) throw Error("Unexpected " + tokens[j]);
  return (c) => {
    const n = f(c);
    if (!Number.isFinite(n) || Math.abs(n) > 1e6) throw Error("Invalid result");
    return n;
  };
}
export function compile(code: string) {
  if (code.length > 1600 || code.split("\n").length > 24)
    throw Error("Script limit");
  const rules = new Map<string, Formula>();
  let mat = "",
    run = false;
  for (const [i, line] of code.split("\n").entries()) {
    const s = line.split("#")[0].trim();
    if (!s) continue;
    if (s === "simulation.run()") {
      run = true;
      continue;
    }
    const [key, rhs, ...rest] = s.split("=").map((a) => a.trim());
    try {
      if (!rhs || rest.length) throw Error("=");
      if (key === "object.material") {
        if (
          !/^"[^"]+"$/.test(rhs) ||
          !Object.hasOwn(materials, rhs.slice(1, -1))
        )
          throw Error("material");
        mat = rhs.slice(1, -1);
      } else if (key === "object.position") {
        if (!/^\[.*\]$/.test(rhs)) throw Error("[x,y,z]");
        const parts = rhs.slice(1, -1).split(",");
        if (parts.length !== 3) throw Error("[x,y,z]");
        parts.forEach((x, i) => rules.set("p" + i, expression(x)));
      } else if (
        /^(world\.(gravity|air_density)|object\.mass|force\.[xyz])$/.test(key)
      )
        rules.set(key, expression(rhs));
      else throw Error(key);
    } catch (e) {
      throw Error("L" + (i + 1) + " " + String(e));
    }
  }
  return { rules, mat, run };
}
export function applyLaw(p: Project, i: number, code: string) {
  const { rules, mat, run } = compile(code);
  const q = structuredClone(p);
  let o = q.items[i];
  if (!o || q.lab) throw Error("Free fall / Projectile motion / Collision");
  if (mat) o = q.items[i] = material(o, mat);
  for (const [k, fn] of rules) {
    const n = fn({ time: 0, v: o.v });
    if (k === "world.gravity") q.g = n;
    if (k === "world.air_density") q.air = n;
    if (k === "object.mass") {
      o.mass = n;
      o.locked = true;
    }
    if (k.startsWith("p")) o.pos[+k[1]] = n;
  }
  q.planet = "Custom";
  q.law = { code, id: o.id };
  return { project: validate(q), run };
}
