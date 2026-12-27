import { randomBytes, createHmac, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
const derive = promisify(scrypt),
  ttl = 14400;
const sign = (v) =>
  createHmac("sha256", process.env.MALUS_SESSION_KEY).update(v).digest("hex");
const same = (x, y) =>
  typeof x === "string" &&
  Buffer.byteLength(x) === Buffer.byteLength(y) &&
  timingSafeEqual(Buffer.from(x), Buffer.from(y));
async function redis(...commands) {
  const res = await fetch(process.env.KV_REST_API_URL.trim() + "/pipeline", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + process.env.KV_REST_API_TOKEN.trim(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(commands),
    signal: AbortSignal.timeout(7000),
  });
  if (!res.ok) throw Error("Redis unavailable");
  const values = await res.json();
  if (values.length !== commands.length || values.some((v) => v.error))
    throw Error("Redis operation failed");
  return values.map((v) => v.result);
}
const prefix = "malus:";
async function read() {
  const now = Date.now(),
    day = today();
  const dates = Array.from({ length: 30 }, (_, i) =>
    new Date(Date.parse(day) - 86400000 * i).toISOString().slice(0, 10),
  );
  const [active, ...days] = await redis(
    ["ZCOUNT", prefix + "active", now - 300000, "+inf"],
    ...dates.map((d) => ["HGETALL", prefix + "day:" + d]),
  );
  const rows = days.map((arr, i) => {
    const row = { day: dates[i] };
    for (let j = 0; j < arr.length; j += 2) row[arr[j]] = Number(arr[j + 1]);
    return row;
  });
  return { today: day, now, active, rows };
}
// Merge cumulative counters atomically. Late deliveries and retries must not double-count visits.
const merge = `
local old = redis.call('GET',KEYS[1])
local counters = cjson.decode(ARGV[1])
local prev = {}
if old then
 prev=cjson.decode(old)
else
 redis.call('HINCRBY',KEYS[2],'visits',1)
 for i=2,4 do redis.call('HINCRBY',KEYS[2],ARGV[i],1) end
end
for field,value in pairs(counters) do
 local delta=value-(prev[field] or 0)
 if delta>0 then redis.call('HINCRBY',KEYS[2],field,delta) end
 counters[field]=math.max(value,prev[field] or 0)
end
redis.call('SET',KEYS[1],cjson.encode(counters),'EX',86400)
redis.call('EXPIRE',KEYS[2],2592000)
redis.call('ZREMRANGEBYSCORE',KEYS[3],'-inf',tonumber(ARGV[5])-300000)
redis.call('ZADD',KEYS[3],ARGV[5],KEYS[1])
redis.call('EXPIRE',KEYS[3],310)
return 1`;
async function save(req, event) {
  const day = today(),
    country = req.headers["x-vercel-ip-country"] || "";
  const device = /ipad|tablet/i.test(req.headers["user-agent"])
    ? "Planşet"
    : /Mobile|Android|iPhone/i.test(req.headers["user-agent"])
      ? "Telefon"
      : "Kompüter";
  const counters = {
    seconds: event.seconds,
    newton: event.newton,
    errors: event.errors,
  };
  event.experiments.forEach((n, i) => {
    counters["lab" + i] = n;
  });
  await redis([
    "EVAL",
    merge,
    3,
    prefix + "visit:" + sign(day + event.id),
    prefix + "day:" + day,
    prefix + "active",
    JSON.stringify(counters),
    "country:" + (/^[A-Z]{2}$/.test(country) ? country : "--"),
    "device:" + device,
    "source:" + event.source,
    Date.now(),
  ]);
}

const today = () => new Date(Date.now() + 14400000).toISOString().slice(0, 10);
export function clean(b) {
  const { id, source, experiments, seconds, newton, errors } = b;
  if (
    typeof id !== "string" ||
    !/^[a-f0-9]{32}$/.test(id) ||
    !Array.isArray(experiments) ||
    experiments.length !== 9 ||
    ![...experiments, newton, errors, seconds].every(
      (x) => Number.isInteger(x) && x >= 0 && x <= 86400,
    )
  )
    return;
  return {
    id,
    source: [
      "Google",
      "Bing",
      "LinkedIn",
      "GitHub",
      "Instagram",
      "Facebook",
      "YouTube",
      "Digər",
    ].includes(source)
      ? source
      : "Birbaşa",
    experiments,
    seconds,
    newton,
    errors,
  };
}
function authenticated(req) {
  const session = req.headers.cookie?.match(
    /(?:^|; )__Host-malus=([0-9]+)\.([a-f0-9]{32})\.([a-f0-9]{64})(?:;|$)/,
  );
  if (!session) return false;
  const [, exp, nonce, mac] = session;
  return +exp > Date.now() && same(mac, sign("admin:" + exp + "." + nonce));
}
const sessionKey = (req) =>
  prefix +
  "session:" +
  sign(req.headers.cookie.match(/__Host-malus=([^;]+)/)[1]);
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  const done = (code, data = {}) => res.status(code).json(data);
  const cookie = (value, age) =>
    res.setHeader(
      "Set-Cookie",
      "__Host-malus=" +
        value +
        "; Path=/; Max-Age=" +
        age +
        "; HttpOnly; Secure; SameSite=Strict",
    );
  if (!process.env.MALUS_SESSION_KEY || !process.env.MALUS_PASSWORD_HASH)
    return done(503);
  try {
    if (req.method === "GET") {
      if (!authenticated(req)) return done(401);
      if ((await redis(["GET", sessionKey(req)]))[0] !== "1") return done(401);
      return done(200, await read());
    }
    if (req.method !== "POST") return done(405);
    if (
      req.headers.origin !== "https://maluslab.tech" ||
      !req.headers["content-type"]?.startsWith("application/json")
    )
      return done(403);
    const b = req.body;
    if (!b || JSON.stringify(b).length > 1500) return done(400);
    if (b.action === "logout") {
      cookie("", 0);
      if (authenticated(req)) await redis(["DEL", sessionKey(req)]);
      return done(200);
    }
    if (b.action === "login") {
      const ip = sign("limit:" + (req.headers["x-real-ip"] || "local"));
      const rateKey = prefix + "limit:" + ip;
      const [attempts] = await redis([
        "EVAL",
        "local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('EXPIRE',KEYS[1],600) end; return n",
        1,
        rateKey,
      ]);
      if (attempts > 6) return done(429);
      if (typeof b.password !== "string" || b.password.length > 256)
        return done(400);
      const [salt, hash] = process.env.MALUS_PASSWORD_HASH.trim().split(":");
      const candidate = await derive(b.password, salt, 64, {
        N: 32768,
        r: 8,
        p: 3,
        maxmem: 67108864,
      });
      if (!same(candidate.toString("hex"), hash) || b.username !== "hersac")
        return done(401);

      const token =
        Date.now() + ttl * 1000 + "." + randomBytes(16).toString("hex");
      const value = token + "." + sign("admin:" + token);
      await redis(
        ["SET", prefix + "session:" + sign(value), "1", "EX", ttl],
        ["DEL", rateKey],
      );
      cookie(value, ttl);
      return done(200);
    }
    if (b.action !== "visit") return done(400);
    const event = clean(b);
    if (!event) return done(400);
    await save(req, event);
    return done(200);
  } catch {
    return done(503);
  }
}
