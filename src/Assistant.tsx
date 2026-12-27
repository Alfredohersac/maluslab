import { recordVisit } from "./visits";
import { useRef, useState, useEffect } from "react";
import { type Project, planets, make, preset, validate } from "./data";
import { Simulation, forecast } from "./physics";
import {
  useText,
  translate,
  useLocale,
  selectLocale,
  languages,
  type Locale,
} from "./i18n";
import { applyLaw } from "./laws";
export type Apply = (p: Project, run: boolean, i: number) => void;
const samples = [
  'world.gravity = 3.71\nworld.air_density = 0\nobject.material = "Titanium"\nobject.mass = 2\nobject.position = [0, 15, 0]\nsimulation.run()',
  "world.gravity = 9.81 * sin(time)\nforce.x = 10 * cos(time)\nforce.y = -0.5 * velocity.y\nsimulation.run()",
];
export function Editor({
  p,
  i,
  apply,
}: {
  p: Project;
  i: number;
  apply: Apply;
}) {
  const tr = useText();
  const [code, set] = useState(p.law?.code ?? samples[0]);
  const input = useRef<HTMLTextAreaElement>(null);
  let result: ReturnType<typeof applyLaw> | undefined,
    err = "";
  try {
    result = applyLaw(p, i, code);
  } catch (e) {
    err = String(e);
  }
  const value = result?.project;
  const cursor = useRef(0);
  return (
    <>
      <div className="compareBar">
        {samples.map((x, j) => (
          <button key={j} onClick={() => set(x)}>
            {tr("Example")} {j + 1}
          </button>
        ))}
      </div>
      <textarea
        spellCheck={false}
        aria-label="RealityScript"
        value={code}
        ref={input}
        onSelect={(e) => (cursor.current = e.currentTarget.selectionStart)}
        onChange={(e) => set(e.target.value)}
        maxLength={1600}
      />
      <select
        aria-label={tr("Insert")}
        value=""
        onChange={(e) => {
          const start = cursor.current;
          const prefix = code.slice(0, start).match(/[\w.]+$/)?.[0] ?? "";
          const word = e.target.value;
          const left =
            code.slice(
              0,
              start - (word.startsWith(prefix) ? prefix.length : 0),
            ) + word;
          set(left + code.slice(start));
          requestAnimationFrame(() => {
            input.current?.focus();
            input.current?.setSelectionRange(left.length, left.length);
          });
        }}
      >
        <option value="">{tr("Insert")}</option>
        {"world.gravity world.air_density object.mass object.position object.material force.x force.y force.z velocity.x velocity.y time simulation.run() sin( cos( tan( sqrt( exp( log( abs( min( max( pow("
          .split(" ")
          .map((x) => (
            <option key={x}>{x}</option>
          ))}
      </select>
      <pre>
        {code.split(/([\w.]+|"[^"]*")/g).map((x, k) => (
          <span
            key={k}
            style={{
              color: /^\d/.test(x)
                ? "#eeba72"
                : x.includes(".")
                  ? "#26d8ff"
                  : "#b597ef",
            }}
          >
            {x}
          </span>
        ))}
      </pre>
      <output>
        {err ||
          "t = 0 s · g = " +
            value?.g +
            " m/s² · m = " +
            value?.items[i].mass +
            " kg"}
      </output>
      <button
        className="wide chosen"
        disabled={!result}
        onClick={() => result && apply(result.project, result.run, i)}
      >
        {tr("Apply")}
      </button>
      <button
        className="wide"
        onClick={() => apply({ ...p, law: undefined }, false, i)}
      >
        {tr("Remove law")}
      </button>
    </>
  );
}
import {
  quickReply,
  example,
  cleanReply,
  practice,
  type Turn,
} from "./dialogue";
import { reference } from "./reference";

import { askCloud, conversation, hasServer, type Engine } from "./cloud";

import { propose, explain, localReply } from "./newton";
export function Newton({
  sim,
  i,
  apply,
}: {
  sim: Simulation;
  i: number;
  apply: Apply;
}) {
  const tr = useText(),
    [q, ask] = useState(""),
    p = sim.project,
    o = p.items[i],
    r = sim.frames[sim.index].values[i];
  const lang = useLocale();
  const [engine, choose] = useState<Engine>("offline");
  const [configured, config] = useState(false);
  const [key, saveKey] = useState("");
  const [draft, edit] = useState("");
  const [error, warn] = useState("");
  const [include, share] = useState(false);
  const [online, network] = useState(navigator.onLine);
  const manual = useRef(false);
  const [history, set] = useState<(Turn & { source: Engine })[]>([]);
  const [busy, wait] = useState(false);
  const controller = useRef<AbortController | null>(null);
  const log = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let active = true;
    const update = () => network(navigator.onLine);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    if (online)
      hasServer().then((ok) => {
        if (!active) return;
        config(!!ok);
        if (!manual.current) choose("free");
      });
    return () => {
      active = false;
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, [online]);
  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [history]);
  const cloud = engine === "free";
  const ready = cloud && online && (configured || !!key);
  let response = "",
    next: Project | undefined;
  const quiz = practice(q, history, lang);
  try {
    next = quiz ? undefined : propose(q, p);
    if (next) {
      const a = next.items[0];
      response = [
        tr(next.mode),
        tr(a.name),
        tr(a.material),
        tr(next.planet),
        a.mass.toPrecision(4) + " kg",
        "y₀ = " + a.pos[1] + " m",
        "v₀ = " + a.v.map((x) => x.toFixed(2)).join(", ") + " m/s",
        "ρ = " + next.air + " kg/m³",
        next.lab?.type === "Thermal" ? next.lab.temp + " K" : "",
      ]
        .filter(Boolean)
        .join(" · ");
    } else
      response =
        quiz?.answer || quickReply(q, history, lang) || explain(q, sim, i);
  } catch {
    response = tr("Invalid experiment");
  }
  const definition = reference(q, history, lang);
  const more = definition
    ? reference(
        "Give me an example",
        [...history, { question: q, answer: definition, lang }],
        lang,
      )
    : "";
  async function send(withExample = false) {
    const question = q.trim();
    if (!question || busy) return;
    recordVisit?.(-1);
    warn("");
    const source = ready || engine === "external" ? engine : "offline";
    let answer = withExample ? definition + "\n\n" + more : response;
    if (source !== "offline") {
      const abort = new AbortController();
      controller.current = abort;
      wait(true);
      const timer = setTimeout(() => abort.abort("timeout"), 65000);
      const previous = history.filter((t) => t.source === source);
      try {
        answer =
          source === "external"
            ? cleanReply(
                await localReply(
                  question,
                  sim,
                  i,
                  previous.map((t) => t.question + "\n" + t.answer).join("\n"),
                  abort.signal,
                  lang,
                ),
                lang,
              )
            : await askCloud(
                key,
                conversation(question, previous, lang, sim, i, include),
                abort.signal,
              );
        abort.signal.throwIfAborted();
        if (!answer) throw Error();
      } catch (e) {
        if (abort.signal.aborted && abort.signal.reason !== "timeout") return;
        const reason = e instanceof Error ? e.message : "";
        if (reason === "auth" && !configured) saveKey("");
        if (reason === "limit") {
          choose("offline");
          manual.current = true;
          share(false);
        }
        warn(
          reason === "limit"
            ? "Usage limit reached"
            : reason === "auth"
              ? "Check provider access"
              : "Connection failed",
        );
        return;
      } finally {
        clearTimeout(timer);
        if (controller.current === abort) {
          controller.current = null;
          wait(false);
        }
      }
    }
    if (!answer) {
      warn("Connect for open chat");
      return;
    }
    set((a) => [
      ...a.slice(-9),
      {
        question,
        answer,
        lang,
        source,
        exercise: source === "offline" ? quiz?.exercise : undefined,
      },
    ]);
    ask("");
  }
  return (
    <>
      <label className="setting language">
        <span>{tr("Language")}</span>
        <select
          aria-label={tr("Language")}
          disabled={busy}
          value={lang}
          onChange={(e) => selectLocale(e.target.value as Locale)}
        >
          {Object.entries(languages).map(([code, name]) => (
            <option value={code} key={code}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <label className="setting language">
        <span>{tr("AI provider")}</span>
        <select
          aria-label={tr("AI provider")}
          disabled={busy}
          value={engine}
          onChange={(e) => {
            manual.current = true;
            choose(e.target.value as Engine);
            share(false);
            warn("");
          }}
        >
          <option value="free">{tr("Free chat")} · OpenRouter</option>
          <option value="offline">{tr("Offline physics")}</option>
          <option value="external">LanguageModel / Ollama</option>
        </select>
      </label>
      {cloud && (
        <>
          {!configured && !key && (
            <div className="compareBar">
              <a
                href="https://openrouter.ai/settings/keys"
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  color: "var(--accent, #50deff)",
                  textDecoration: "underline",
                }}
              >
                {tr("Get a free API key")}
              </a>
              <input
                type="password"
                className="rename"
                autoComplete="off"
                aria-label="OpenRouter API key"
                placeholder="OpenRouter API key"
                value={draft}
                onChange={(e) => edit(e.target.value)}
              />
              <button
                disabled={!draft.trim() || busy}
                onClick={() => {
                  saveKey(draft.trim());
                  edit("");
                  warn("");
                }}
              >
                {tr("Use for this chat")}
              </button>
            </div>
          )}
          {key && (
            <button
              disabled={busy}
              onClick={() => {
                saveKey("");
                share(false);
                set([]);
                warn("");
              }}
            >
              {tr("Forget key")}
            </button>
          )}
          <p>
            {!ready && tr("Offline physics") + " · "}
            {tr(
              "Only free models. OpenRouter receives your question and recent messages when connected.",
            )}
          </p>
          {ready && (
            <label className="setting">
              <input
                type="checkbox"
                disabled={busy}
                checked={include}
                onChange={(e) => share(e.target.checked)}
              />
              {tr("Include experiment readings")}
            </label>
          )}
        </>
      )}
      {error && <p role="alert">{tr(error)}</p>}
      {history.length > 0 && (
        <>
          <div className="chat" ref={log}>
            {history.map((a, j) => (
              <output key={j}>
                <strong dir="auto">{a.question}</strong>
                <br />
                <span lang={a.lang}>{a.answer}</span>
              </output>
            ))}
          </div>
          <button disabled={busy} onClick={() => set([])}>
            {tr("Delete")}
          </button>
        </>
      )}
      <div className="compareBar">
        {[
          "Energy",
          "Equation",
          "Mass",
          "Earth / Mars",
          "Drop 2 kg 50 m Mars",
        ].map((x) => (
          <button
            disabled={busy}
            key={x}
            onClick={() => ask(x.startsWith("Drop") ? example[lang] : tr(x))}
          >
            {tr(x)}
          </button>
        ))}
      </div>
      <textarea
        aria-label="Newton"
        disabled={busy}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            send();
          }
        }}
        placeholder={example[lang]}
        value={q}
        maxLength={2000}
        onChange={(e) => ask(e.target.value)}
      />
      <output>
        {tr(p.mode)} · t = {sim.frames[sim.index].t.toFixed(3)} s ·{" "}
        {r.speed.toFixed(3)} m/s
        <br />
        {(next || !ready) && (response || tr("Choose a topic"))}
      </output>
      {busy && (
        <output role="status">
          {engine} · {tr("Loading…")}
        </output>
      )}
      <div className="compareBar">
        <button
          className="chosen"
          disabled={!busy && !q.trim()}
          onClick={() => {
            if (busy) {
              controller.current?.abort();
              controller.current = null;
              wait(false);
            } else send();
          }}
        >
          {tr(busy ? "Cancel" : engine === "external" ? "Local AI" : "Send")}
        </button>
        {!ready && engine !== "external" && more && more !== definition && (
          <button disabled={busy} onClick={() => send(true)}>
            {tr("Explain with an example")}
          </button>
        )}
      </div>
      <small>{tr("Check AI answers against the measurements.")}</small>
      {next && !busy && (
        <button
          className="wide chosen"
          onClick={() => next && apply(next, true, 0)}
        >
          {tr("Start new experiment")}
        </button>
      )}
    </>
  );
}
