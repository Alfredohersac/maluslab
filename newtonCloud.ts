import type { Connect, Plugin } from "vite";
import { loadEnv } from "vite";
import { MODEL, validConversation, askFree } from "./src/cloudProtocol";
export function cloudHandler(
  key: string,
  request: typeof fetch = fetch,
): Connect.NextHandleFunction {
  let busy = false;
  const calls: number[] = [];
  return async (req, res) => {
    const host = req.headers.host ?? "";
    const reply = (status: number, data: object) => {
      if (!res.destroyed)
        res
          .writeHead(status, {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "no-store",
          })
          .end(JSON.stringify(data));
    };
    if (
      !["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(
        req.socket.remoteAddress ?? "",
      ) ||
      !/^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/.test(host)
    )
      return reply(403, { error: "origin" });
    if (req.method === "GET")
      return reply(200, { configured: !!key, model: MODEL });
    if (
      req.method !== "POST" ||
      !["http://" + host, "https://" + host].includes(
        req.headers.origin ?? "",
      ) ||
      req.headers["content-type"] !== "application/json"
    )
      return reply(403, { error: "origin" });
    if (!key) return reply(503, { error: "missing" });
    while (calls.length && calls[0] < Date.now() - 60000) calls.shift();
    if (busy || calls.length >= 12) return reply(429, { error: "limit" });
    let body;
    try {
      let buf = "";
      req.setEncoding("utf8");
      for await (const chunk of req) {
        buf += chunk;
        if (buf.length > 54000) return reply(413, { error: "length" });
      }
      body = JSON.parse(buf);
      if (!validConversation(body)) return reply(400, { error: "invalid" });
    } catch {
      return reply(400, { error: "invalid" });
    }
    if (busy || calls.length >= 12) return reply(429, { error: "limit" });
    busy = true;
    calls.push(Date.now());
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 60000);
    res.on("close", () => controller.abort());
    try {
      const text = await askFree(key, body, controller.signal, request);
      reply(200, { text });
    } catch (e) {
      const reason = e instanceof Error ? e.message : "";
      reply(reason === "limit" ? 429 : 502, {
        error: ["auth", "limit"].includes(reason) ? reason : "provider",
      });
    } finally {
      clearTimeout(timeout);
      busy = false;
    }
  };
}
export function newtonCloud(): Plugin {
  function install(s: {
    config: { mode: string; envDir: string | false };
    middlewares: Connect.Server;
  }) {
    const key =
      process.env.OPENROUTER_API_KEY ||
      (s.config.envDir &&
        loadEnv(s.config.mode, s.config.envDir, "OPENROUTER_API_KEY")
          .OPENROUTER_API_KEY) ||
      "";
    s.middlewares.use("/__newton/free", cloudHandler(key.trim()));
  }
  return {
    name: "newton-cloud",
    configureServer: install,
    configurePreviewServer: install,
  };
}
