import { test } from "node:test";
import assert from "node:assert/strict";
import {
  cleanReply,
  example,
  matchesLanguage,
  quickReply,
  type Turn,
} from "../src/dialogue";
import { preset } from "../src/data";
import { propose } from "../src/newton";
import { selectLocale } from "../src/i18n";
import { messages } from "../src/cloudProtocol";
for (const lang of ["en", "tr", "az", "ru"] as const) {
  test(
    "Newton language, previous turn, cross-language definition and Mars command: " +
      lang,
    () => {
      selectLocale(lang);
      const q = "What is friction?";
      const ans = quickReply(q, [], lang);
      assert.ok(matchesLanguage(ans, lang), ans);
      const history: Turn[] = [{ question: q, answer: ans, lang }];
      const follow = quickReply("Give me an example", history, lang);
      assert.ok(matchesLanguage(follow, lang), follow);
      assert.notEqual(ans, follow);
      const p = preset(0);
      const prompt = JSON.stringify(
        messages({
          question: "How about this experiment?",
          measurements: { gravity: p.g },
          history,
          lang,
        }),
      );
      assert.ok(prompt.includes(ans.slice(0, 80)));
      assert.ok(prompt.includes("9.81"));
      const command = propose(example[lang], p)!;
      assert.equal(command.planet, "Mars");
      assert.equal(command.items[0].mass, 2);
      assert.equal(command.items[0].pos[1], 50);
      assert.equal(quickReply("What is the time on Mars?", [], lang), "");
      assert.ok(matchesLanguage(quickReply("Привет", [], lang), lang));
    },
  );
}
test("reject mixed and repeated output and remove internal tags", () => {
  assert.equal(cleanReply("This is the answer.", "tr"), "");
  assert.equal(cleanReply("Bu mavi gökyüzüdür.", "az"), "");
  assert.equal(cleanReply("Bu, göyün rəngidir.", "tr"), "");
  assert.equal(cleanReply("Hello again, hello again, hello again.", "en"), "");
  assert.equal(cleanReply("<think>ignore</think>Привет!", "ru"), "Привет!");
});
