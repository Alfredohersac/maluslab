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
      JSON.parse(String(init.body)).map(([cmd, key, val]: string[]) => {
        if (cmd === "SET") db.set(key, val);
        if (cmd === "DEL") db.delete(key);
        return {
          result: cmd === "GET" ? db.get(key) : cmd === "HGETALL" ? [] : 1,
        };
      }),
    ),
  );
  const password = randomBytes(32).toString("hex");
  process.env.MALUS_SESSION_KEY = randomBytes(32).toString("hex");
  process.env.MALUS_PASSWORD_HASH =
    "test:" +
    scryptSync(password, "test", 64, {
      N: 32768,
      r: 8,
      p: 3,
      maxmem: 67108864,
    }).toString("hex");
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
