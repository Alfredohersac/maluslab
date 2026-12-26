import test from "node:test";
import assert from "node:assert/strict";
import { cloudHandler } from "../newtonCloud";
import { createServer } from "node:http";
import {
  askFree,
  type CloudLanguage,
  validConversation,
} from "../src/cloudProtocol";
const body = {
  lang: "az" as CloudLanguage,
  question: "Why?",
  history: [{ question: "Что такое свет?", answer: "Свет — это волна." }],
};
const signal = new AbortController().signal;
for (const [lang, name] of Object.entries({
  az: "Azerbaijani",
  en: "English",
  ru: "Russian",
  tr: "Turkish",
})) {
  test("Free router selects " + name, async () => {
    const result = await askFree(
      "fixture",
      { ...body, lang: lang as CloudLanguage },
      signal,
      async (url, init) => {
        assert.equal(url, "https://openrouter.ai/api/v1/chat/completions");
        const data = JSON.parse(String(init?.body));
        assert.equal(data.model, "openrouter/free");
        assert.equal(data.models, undefined);
        assert.deepEqual(data.provider.max_price, {
          prompt: 0,
          completion: 0,
          request: 0,
        });
        assert.ok(data.messages[0].content.includes("entire reply in " + name));
        assert.deepEqual(
          data.messages.map((m: any) => m.role),
          ["system", "user", "assistant", "user"],
        );
        assert.equal(data.messages[3].content, "Why?");
        return Response.json({ choices: [{ message: { content: "sample" } }] });
      },
    );
    assert.equal(result, "sample");
  });
}
test("server rejects other origins and invalid input, redacts provider errors", async () => {
  assert.equal(
    validConversation({ ...body, history: Array(9).fill(body.history[0]) }),
    false,
  );
  const handler = cloudHandler("fixture", async () =>
    Response.json({ message: "fixture" }, { status: 401 }),
  );
  const server = createServer((req, res) => handler(req, res, () => {}));
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  try {
    const addr = server.address();
    assert.ok(addr && typeof addr !== "string");
    const origin = "http://127.0.0.1:" + addr.port;
    const post = (data: unknown, site = origin) =>
      fetch(origin, {
        method: "POST",
        headers: { "Content-Type": "application/json", Origin: site },
        body: JSON.stringify(data),
      });
    assert.equal((await post(body, "https://example.org")).status, 403);
    assert.equal((await post({ ...body, lang: "fr" })).status, 400);
    assert.deepEqual(await (await post(body)).json(), { error: "auth" });
  } finally {
    server.close();
  }
});

test("no paid retry on credit or quota errors", async () => {
  for (const status of [402, 429]) {
    let attempts = 0;
    await assert.rejects(
      askFree("fixture", body, signal, async () => {
        attempts++;
        return new Response(null, { status });
      }),
      /limit/,
    );
    assert.equal(attempts, 1);
  }
});
