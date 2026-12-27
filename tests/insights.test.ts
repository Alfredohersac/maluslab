import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes, scryptSync } from "node:crypto";
// @ts-expect-error Vercel Node handler in JavaScript
import handler, { clean } from "../api/insights.js";
test("Admin session and telemetry isolation", async (t) => {
  process.env.KV_REST_API_URL = "https://redis.invalid";
  process.env.KV_REST_API_TOKEN = "fake";
  const db = new Map();
  t.mock.method(globalThis, "fetch", async (_url: string, init: RequestInit) =>
    Response.json(
      JSON.parse(String(init.body)).map(
        ([cmd, key, val, ...args]: string[]) => {
          if (cmd === "EVAL" && Number(val) === 4) {
            const [
              auth,
              old,
              next,
              limit,
              expected,
              version,
              hash,
              newVersion,
            ] = args;
            if (db.get(auth) !== expected || db.get(old) !== version)
              return { result: 0 };
            db.set(auth, hash);
            db.set(next, newVersion);
            db.delete(old);
            db.delete(limit);
            return { result: 1 };
          }
          if (cmd === "SET") db.set(key, val);
          if (cmd === "DEL") db.delete(key);
          return {
            result: cmd === "GET" ? db.get(key) : cmd === "HGETALL" ? [] : 1,
          };
        },
      ),
    ),
  );
  const password = randomBytes(32).toString("hex");
  process.env.MALUS_SESSION_KEY = randomBytes(32).toString("hex");
  const salt = randomBytes(24).toString("hex");
  const initial =
    salt +
    ":" +
    scryptSync(password, salt, 64, {
      N: 32768,
      r: 8,
      p: 3,
      maxmem: 67108864,
    }).toString("hex");
  db.set("malus:admin:password:v1", initial);
  async function request(
    method: string,
    body: object = {},
    cookie = "",
    origin = "https://maluslab.tech",
  ) {
    const headers: Record<string, string> = {};
    let code = 0;
    const res = {
      setHeader(k: string, v: string) {
        headers[k] = v;
      },
      status(n: number) {
        code = n;
        return this;
      },
      json() {},
    };
    await handler(
      {
        headers: { origin, cookie, "content-type": "application/json" },
        method,
        body,
      },
      res,
    );
    return { code, headers };
  }
  assert.equal((await request("GET")).code, 401);
  const body = { action: "login", username: "hersac", password };
  assert.equal(
    (await request("POST", body, "", "https://example.com")).code,
    403,
  );
  assert.equal(
    (await request("POST", { ...body, password: "wrong" })).code,
    401,
  );
  const login = await request("POST", body);
  assert.equal(login.code, 200);
  const cookie = login.headers["Set-Cookie"];
  assert.equal((await request("GET", {}, cookie)).code, 200);
  assert.match(cookie, /HttpOnly; Secure; SameSite=Strict/);
  assert.equal(
    (await request("GET", {}, cookie.replace(/=\d+\./, "=100."))).code,
    401,
  );
  assert.equal(
    (await request("POST", { action: "logout" }, cookie)).headers[
      "Set-Cookie"
    ].includes("Max-Age=0"),
    true,
  );

  const other = (await request("POST", body)).headers["Set-Cookie"];
  const here = (await request("POST", body)).headers["Set-Cookie"];
  const change = {
    action: "changePassword",
    password,
    newPassword: randomBytes(24).toString("hex"),
  };
  assert.equal((await request("POST", change)).code, 401);
  assert.equal(
    (await request("POST", change, here, "https://example.com")).code,
    403,
  );
  for (const next of ["short", password, " ".repeat(20), "x".repeat(129)])
    assert.equal(
      (await request("POST", { ...change, newPassword: next }, here)).code,
      400,
    );
  assert.equal(
    (await request("POST", { ...change, password: "wrong" }, here)).code,
    403,
  );
  assert.equal(db.get("malus:admin:password:v1"), initial);
  const changed = await request("POST", change, here);
  assert.equal(changed.code, 200);
  assert.equal((await request("GET", {}, here)).code, 401);
  assert.equal((await request("GET", {}, other)).code, 401);
  assert.equal(
    (await request("GET", {}, changed.headers["Set-Cookie"])).code,
    200,
  );
  assert.equal((await request("POST", body)).code, 401);
  assert.equal(
    (await request("POST", { ...body, password: change.newPassword })).code,
    200,
  );
  assert.equal(clean({}), undefined);
  const row = clean({
    id: "1".repeat(32),
    source: "unknown",
    experiments: Array(9).fill(0),
    seconds: 0,
    newton: 1,
    errors: 0,
    question: "private",
  });
  assert.equal(row.source, "Birbaşa");
  assert.ok(!("question" in row));
  assert.equal((await request("GET", {}, cookie)).code, 401);
});
