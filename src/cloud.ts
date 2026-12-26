import { askFree, type Conversation } from "./cloudProtocol";
import type { Turn } from "./dialogue";
import type { Locale } from "./i18n";
import { facts } from "./newton";
import type { Simulation } from "./physics";
export type Engine = "free" | "external" | "offline";
export async function hasServer() {
  try {
    const res = await fetch("/__newton/free", {
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    return (
      res.ok &&
      res.headers.get("Content-Type")?.includes("application/json") &&
      (await res.json()).configured === true
    );
  } catch {
    return false;
  }
}
export function conversation(
  question: string,
  history: Turn[],
  lang: Locale,
  sim: Simulation,
  i: number,
  include: boolean,
): Conversation {
  return {
    question,
    history: history.slice(-8).map((t) => ({
      question: t.question.slice(0, 2000),
      answer: t.answer.slice(0, 2500),
    })),
    lang,
    measurements: include ? facts(sim, i) : undefined,
  };
}

export async function askCloud(
  key: string,
  body: Conversation,
  signal: AbortSignal,
) {
  if (key) return askFree(key, body, signal);
  const res = await fetch("/__newton/free", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
    redirect: "error",
  });
  const data = await res.json();
  if (!res.ok) throw Error(data.error ?? "provider");
  if (typeof data.text !== "string" || !data.text.trim())
    throw Error("provider");
  return data.text.trim();
}
