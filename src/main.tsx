import { recordVisit } from "./visits";
import { newId } from "./id";
import {
  useText,
  displayName,
  selectLocale,
  useLocale,
  languages,
  Locale,
  translate,
} from "./i18n";
import React, { useState, useEffect, useMemo, useRef } from "react";
import { createRoot } from "react-dom/client";
import { create } from "zustand";
import { motion } from "motion/react";
import {
  FolderOpen,
  Undo2,
  Redo2,
  Save,
  Upload,
  Download,
  Settings,
  FlaskConical,
  Maximize,
  ChevronDown,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  MousePointer2,
  Move,
  Grid3X3,
  Ruler,
  Focus,
  Box,
  Layers,
  SlidersHorizontal,
  X,
  Plus,
  Orbit,
  Route,
  ArrowUpRight,
  Clock3,
} from "lucide-react";
import R from "@dimforge/rapier3d-compat";
import Scene from "./Scene";
import { Explorer, Inspector } from "./Inspector";
import {
  Project,
  Item,
  preset,
  validate,
  library,
  make,
  volume,
  modes,
} from "./data";
import { Simulation, fps } from "./physics";
import { Telemetry, download } from "./Telemetry";
import "@fontsource-variable/inter";
import "@fontsource/jetbrains-mono/latin-400.css";
import "./style.css";

import { route, urlFor, pageTitle } from "./routes";
const entry = route(location.pathname);
if (entry.id >= 0) selectLocale(entry.lang);
const Workbench = React.lazy(() => import("./Workbench"));
const useProject = create<{ p: Project; past: Project[]; future: Project[] }>(
  () => {
    const index =
      entry.id >= 0
        ? entry.id
        : Number(new URLSearchParams(location.search).get("experiment"));
    return {
      p: preset(
        Number.isInteger(index) && index >= 0 && index < modes.length
          ? index
          : 0,
      ),
      past: [],
      future: [],
    };
  },
);
const storageKey = "RealityOS.projects.v1";
function saved(): Project[] {
  try {
    return JSON.parse(localStorage.getItem(storageKey) || "[]").map(validate);
  } catch {
    return [];
  }
}
function Logo() {
  const language = useLocale();
  return (
    <a className="brand" href={urlFor(language === "tr" ? "en" : language)}>
      <img className="brandMark" src="/malus.svg" alt="" />
      <img className="brandName" src="/malus-word.svg" alt="MALUS" />
    </a>
  );
}
function App() {
  const tr = useText(),
    lang = useLocale();

  const { p, past, future } = useProject(),
    [i, select] = useState(0),
    [running, play] = useState(false),
    [speed, rate] = useState(1);

  useEffect(() => {
    document.documentElement.lang = lang;
    const id = modes.indexOf(p.mode);
    if(id>=0)recordVisit?.(id);
    const specific =
      id >= 0 &&
      lang !== "tr" &&
      (entry.id >= 0 || id !== 0 || location.search.includes("experiment="));
    const path = specific ? urlFor(lang, id) : "/lab.html";
    document.title = specific
      ? pageTitle(lang, id)
      : "MALUS — " + translate("Programmable Reality Laboratory", lang);
    if (location.pathname !== path) {
      window.history.replaceState(null, "", path);
      const canonical = document.querySelector<HTMLLinkElement>(
        'link[rel="canonical"]',
      );
      if (canonical) canonical.href = "https://maluslab.tech" + path;
    }
  }, [lang, p.mode]);
  const [world, setWorld] = useState(false),
    [modal, dialog] = useState(""),
    [sheet, panel] = useState(""),
    [message, msg] = useState("");
  const [view, camera] = useState("Perspective"),
    [reset, focus] = useState(0),
    [drag, move] = useState(false);
  const [options, optionsSet] = useState({
    grid: true,
    labels: true,
    trail: true,
    vectors: false,
    scale: true,
    shadows: true,
  });
  const [, render] = useState(0),
    refresh = () => render((x) => x + 1);
  const sim = useMemo(() => new Simulation(p), [p]),
    o = p.items[i];
  const file = useRef<HTMLInputElement>(null);
  const compact = useMemo(
    () => window.matchMedia("(max-width: 970px), (max-height: 660px)"),
    [],
  );
  useEffect(() => {
    const clearPanel = () => panel("");
    compact.addEventListener("change", clearPanel);
    return () => compact.removeEventListener("change", clearPanel);
  }, [compact]);
  const closePanel = () => panel("");
  useEffect(() => {
    if (sheet) {
      const el = document.querySelector<HTMLElement>("aside.shown");
      if (el) el.scrollTop = 0;
      el?.querySelector<HTMLButtonElement>(".closePanel")?.focus({
        preventScroll: true,
      });
    }
  }, [sheet]);
  useEffect(() => () => sim.dispose(), [sim]);
  useEffect(() => {
    const timer = setTimeout(() => msg(""), 2600);
    return () => clearTimeout(timer);
  }, [message]);
  useEffect(() => {
    if (!running) return;
    let id = 0,
      last = performance.now(),
      carry = 0;
    function tick(now: number) {
      carry += Math.min(0.12, (now - last) / 1000) * speed * fps;
      last = now;
      if (carry >= 1) {
        while (carry >= 1) {
          sim.next();
          carry--;
        }
        refresh();
      }
      if (sim.fault) {
        play(false);
        msg(sim.fault);
      } else if (sim.index >= 3600) play(false);
      else id = requestAnimationFrame(tick);
    }
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [running, speed, sim]);
  const toggle = () => {
    if (sim.index === 3600) sim.index = 0;
    play(!running);
  };
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") {
        dialog("");
        panel("");
      }
      if (
        e.code === "Space" &&
        !modal &&
        !sheet &&
        !["INPUT", "BUTTON", "TEXTAREA", "SELECT"].includes(
          (e.target as Element).tagName,
        )
      ) {
        e.preventDefault();
        toggle();
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  function update(next: Project, index = i) {
    try {
      validate(next);
      play(false);
      select(Math.min(Math.max(index, 0), Math.max(next.items.length - 1, 0)));
      useProject.setState({
        p: next,
        past: [...past.slice(-59), p],
        future: [],
      });
    } catch (e) {
      msg(e instanceof Error ? e.message : String(e));
    }
  }
  function history(back: boolean) {
    play(false);
    select(0);
    useProject.setState(
      back
        ? { p: past.at(-1)!, past: past.slice(0, -1), future: [p, ...future] }
        : { p: future[0], future: future.slice(1), past: [...past, p] },
    );
  }
  function patch(v: Partial<Item>) {
    const a = { ...o, ...v };
    if (v.material && !v.profile) a.color = undefined;
    if (!a.locked) a.mass = volume(a) * a.density;
    update({ ...p, items: p.items.map((b, j) => (j === i ? a : b)) });
  }
  function choose(j: number) {
    select(j);
    setWorld(false);
  }
  function add(a: Item) {
    if (p.items.length >= 32) {
      msg("32");
      return;
    }
    update({ ...p, items: [...p.items, a] }, p.items.length);
    setWorld(false);
    dialog("");
    panel("");
  }
  function load(j: number) {
    move(false);
    update(preset(j), 0);
    dialog("");
    panel("");
    setWorld(false);
    camera("Perspective");
    focus(reset + 1);
  }
  function open(s: string) {
    if (s === "World") {
      setWorld(true);
      if (compact.matches) panel("right");
    } else {
      play(false);
      closePanel();
      dialog(s);
    }
  }
  function save() {
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify([p, ...saved().filter((a) => a.name !== p.name)]),
      );
      msg("Saved on this device");
      dialog("");
    } catch {
      msg("Storage unavailable. Export JSON instead.");
    }
  }
  const seek = (j: number) => {
    play(false);
    sim.index = Math.min(sim.frames.length - 1, Math.max(0, j));
    refresh();
  };
  const t = sim.index / fps;
  const change = (k: keyof typeof options) =>
    optionsSet({ ...options, [k]: !options[k] });
  const explorerPanel = useMemo(
    () => (
      <Explorer
        closePanel={closePanel}
        {...{ p, i, select: choose, update, open, load }}
      />
    ),
    [p, i, past, world, reset, lang, compact],
  );
  const inspectorPanel = useMemo(
    () => (
      <Inspector
        closePanel={closePanel}
        {...{
          p,
          i,
          update,
          patch,
          world,
          setWorld,
          duplicate: () =>
            add({
              ...o,
              id: newId(),
              name: displayName(o, tr) + " " + tr("copy"),
              customName: true,
              pos: [o.pos[0] + 3, o.pos[1], o.pos[2]],
            }),
          remove: () =>
            update(
              {
                ...p,
                law: p.law?.id === o.id ? undefined : p.law,
                items: p.items.filter((_, j) => i !== j),
              },
              0,
            ),
        }}
      />
    ),
    [p, i, past, world, reset, lang, compact],
  );
  const recent = sim.events.filter((e) => e.t <= t).at(-1);
  return (
    <main>
      <header inert={!!(sheet || modal)}>
        <Logo />
        <div className="divider" />
        <button
          className="project"
          title={tr("Experiments")}
          onClick={() => open("Experiments")}
        >
          <FolderOpen />
          <b>{displayName(p, tr)}</b>
          <ChevronDown />
        </button>
        <button
          className="desktop"
          title={tr("New experiment")}
          onClick={() => open("New experiment")}
        >
          <Plus />
        </button>
        <div className="divider desktop" />
        <button
          className="desktop"
          title={tr("Undo")}
          disabled={!past.length}
          onClick={() => history(true)}
        >
          <Undo2 />
        </button>
        <button
          className="desktop"
          title={tr("Redo")}
          disabled={!future.length}
          onClick={() => history(false)}
        >
          <Redo2 />
        </button>
        <button
          className="ml-auto desktop"
          title={tr("Import JSON")}
          onClick={() => file.current?.click()}
        >
          <Upload />
          {tr("Import")}
        </button>
        <button
          className="desktop"
          title={tr("Export JSON")}
          onClick={() => download(p.name + ".json", JSON.stringify(p, null, 2))}
        >
          <Download />
          {tr("Export")}
        </button>
        <button className="save" title={tr("Save")} onClick={save}>
          <Save />
          <span className="desktop">{tr("Save")}</span>
        </button>
        <div className="divider desktop" />
        <button
          className="launchTools"
          title={tr("Tools")}
          onClick={() => open("Tools")}
        >
          <FlaskConical />
          <span className="desktop">{tr("Tools")}</span>
        </button>
        <button title={tr("Settings")} onClick={() => open("Settings")}>
          <Settings />
        </button>
        <button
          className="desktop"
          title={tr("Fullscreen")}
          onClick={() => {
            (document.fullscreenElement
              ? document.exitFullscreen()
              : document.documentElement.requestFullscreen()
            ).catch(() => msg("Fullscreen unavailable"));
          }}
        >
          <Maximize />
        </button>
        <input
          type="file"
          hidden
          accept=".json"
          ref={file}
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f)
              try {
                if (f.size > 10000000) throw Error();
                update(validate(JSON.parse(await f.text())), 0);
                dialog("");
              } catch {
                msg("Invalid MALUS file");
              }
          }}
        />
      </header>
      <div className="workspace" inert={!!modal}>
        {sheet && <div className="shade" onClick={() => panel("")} />}
        <aside className={"left " + (sheet === "left" ? "shown" : "")}>
          {explorerPanel}
        </aside>
        <section className="scene" inert={!!sheet}>
          <Scene
            {...{
              p,
              sim,
              selected: i,
              select: choose,
              move: (pos) => patch({ pos }),
              view,
              reset,
              drag,
              ...options,
            }}
          />
          <div className="view">
            <Box />
            <select
              aria-label={tr("View")}
              value={view}
              onChange={(e) => camera(e.target.value)}
            >
              {["Perspective", "Front", "Top"].map((n) => (
                <option key={n} value={n}>
                  {tr(n)}
                </option>
              ))}
            </select>
          </div>
          <div className={"status " + (running ? "live" : "")}>
            <i />
            {tr(running ? "Running" : t ? "Paused" : "Ready")}
          </div>
          <div className="tools">
            <button
              title={tr("Select")}
              className={!drag ? "on" : ""}
              onClick={() => move(false)}
            >
              <MousePointer2 />
            </button>
            <button
              disabled={!!p.lab && p.mode !== "Fracture"}
              title={tr("Move on release")}
              className={drag ? "on" : ""}
              onClick={() => {
                play(false);
                move(true);
              }}
            >
              <Move />
            </button>
            <button
              title={tr("Measure height")}
              className={options.labels ? "enabled" : ""}
              onClick={() => change("labels")}
            >
              <Ruler />
            </button>
            <hr />
            <button
              title={tr("Grid")}
              className={options.grid ? "enabled" : ""}
              onClick={() => change("grid")}
            >
              <Grid3X3 />
            </button>
            <button
              title={tr("Trajectory")}
              className={options.trail ? "enabled" : ""}
              onClick={() => change("trail")}
            >
              <Route />
            </button>
            <button
              title={tr("Velocity vector")}
              className={options.vectors ? "enabled" : ""}
              onClick={() => change("vectors")}
            >
              <ArrowUpRight />
            </button>
            <button title={tr("Reset view")} onClick={() => focus(reset + 1)}>
              <Focus />
            </button>
          </div>
          <div className="caption">
            <Orbit /> {tr("Orbit · Scroll to zoom")} <span> / </span>
            {options.scale && p.mode !== "Collision"
              ? tr("Magnified objects")
              : tr("True scale")}
          </div>
          {recent && t - recent.t < 1.25 && (
            <div className="impact">
              {tr("Impact")} · {recent.speed.toFixed(2)} m/s
            </div>
          )}
          <div className="mobile">
            <button onClick={() => panel("left")}>
              <Layers />
              {tr("Objects")}
            </button>
            <button onClick={() => panel("right")}>
              <SlidersHorizontal />
              {tr("Inspector")}
            </button>
          </div>
        </section>
        <aside className={"right " + (sheet === "right" ? "shown" : "")}>
          {inspectorPanel}
        </aside>
      </div>
      <div className="transport" inert={!!(sheet || modal)}>
        <button title={tr("Restart")} onClick={() => seek(0)}>
          <RotateCcw />
        </button>
        <button
          title={tr("Step backward")}
          disabled={!t}
          onClick={() => seek(sim.index - 1)}
        >
          <SkipBack />
        </button>
        <button
          className="play"
          title={tr(running ? "Pause" : "Play")}
          disabled={!p.items.length}
          onClick={toggle}
        >
          {running ? (
            <Pause fill="currentColor" />
          ) : (
            <Play fill="currentColor" />
          )}
        </button>
        <button
          title={tr("Step forward")}
          onClick={() => {
            play(false);
            sim.next();
            refresh();
          }}
        >
          <SkipForward />
        </button>
        <select
          aria-label={tr("Playback speed")}
          value={speed}
          onChange={(e) => rate(+e.target.value)}
        >
          {[0.01, 0.1, 0.25, 0.5, 1, 2, 5, 10].map((a) => (
            <option key={a} value={a}>
              {a}×
            </option>
          ))}
        </select>
        <div className="divider" />
        <span className="time">
          <Clock3 />
          {t.toFixed(3)} s
        </span>
        <input
          aria-label={tr("Timeline")}
          type="range"
          min={0}
          max={Math.max(1, sim.frames.length - 1)}
          value={sim.index}
          onChange={(e) => seek(+e.target.value)}
          style={{
            background:
              "linear-gradient(90deg,var(--cyan) " +
              (100 * sim.index) / Math.max(1, sim.frames.length - 1) +
              "%,#344053 0)",
          }}
        />
        <small>{((sim.frames.length - 1) / fps).toFixed(2)} s</small>
      </div>
      <div style={{ display: "contents" }} inert={!!(sheet || modal)}>
        <Telemetry key={p.mode} sim={sim} i={i} />
      </div>
      {modal && (
        <div
          className="backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) dialog("");
          }}
        >
          <motion.section
            className={
              [
                "Parallel realities",
                "Timelines",
                "Analysis",
                "Scan object",
                "Newton",
              ].includes(modal)
                ? "large"
                : ""
            }
            role="dialog"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            aria-modal="true"
            aria-label={tr(modal)}
          >
            <h2>
              {tr(modal)}
              <button
                className="ml-auto"
                title={tr("Close")}
                autoFocus
                onClick={() => dialog("")}
              >
                <X />
              </button>
            </h2>
            {![
              "Add object",
              "Settings",
              "Experiments",
              "New experiment",
            ].includes(modal) ? (
              <React.Suspense fallback={<p>MALUS…</p>}>
                <Workbench
                  key={modal}
                  tool={modal}
                  {...{ open, sim, i, add }}
                  apply={(q, run, j) => {
                    update(q, j);
                    dialog("");
                    panel("");
                    play(run);
                  }}
                />
              </React.Suspense>
            ) : modal === "Add object" ? (
              <div className="library">
                <button onClick={() => open("Scan object")}>
                  {tr("Scan object")}
                </button>
                <button onClick={() => open("Import mesh")}>
                  {tr("Import mesh")}
                </button>
                {Object.keys(library).map((n) => (
                  <button
                    key={n}
                    onClick={() =>
                      add(
                        make(
                          n,
                          p.items.length
                            ? 3 *
                                Math.ceil(p.items.length / 2) *
                                (p.items.length % 2 ? 1 : -1)
                            : 0,
                        ),
                      )
                    }
                  >
                    <Box />
                    {tr(n)}
                  </button>
                ))}
              </div>
            ) : modal === "Settings" ? (
              <>
                <label className="setting language">
                  <span>{tr("Language")}</span>
                  <select
                    aria-label={tr("Language")}
                    value={lang}
                    onChange={(e) => selectLocale(e.target.value as Locale)}
                  >
                    {Object.entries(languages).map(([code, label]) => (
                      <option key={code} value={code} lang={code}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
                {Object.entries({
                  scale: "Magnify outside Collision (up to 25×)",
                  grid: "Ground grid",
                  trail: "Trajectory",
                  labels: "Height measurement",
                  vectors: "Velocity vector",
                  shadows: "Contact shadows",
                }).map(([k, v]) => (
                  <label className="setting" key={k}>
                    <input
                      type="checkbox"
                      checked={options[k as keyof typeof options]}
                      onChange={() => change(k as keyof typeof options)}
                    />
                    {tr(v)}
                  </label>
                ))}
                <p>{tr("One Apple. Infinite Discoveries.")}</p>
                <p>
                  {tr(
                    "Fixed 240 Hz · Magnification affects rendering only. Contact shapes and materials are approximations. Height uses the upright base as zero. The dashed preview assumes unobstructed vacuum flight.",
                  )}
                </p>
              </>
            ) : (
              <>
                {modal === "Experiments" && (
                  <>
                    <input
                      className="rename"
                      aria-label={tr("Experiment name")}
                      value={displayName(p, tr)}
                      onChange={(e) =>
                        update({ ...p, name: e.target.value, customName: true })
                      }
                    />
                    <button className="wide" onClick={save}>
                      {tr("Save by name")}
                    </button>
                    <button
                      className="wide"
                      onClick={() => file.current?.click()}
                    >
                      {tr("Import JSON")}
                    </button>
                    <button
                      className="wide"
                      onClick={() =>
                        download(p.name + ".json", JSON.stringify(p, null, 2))
                      }
                    >
                      {tr("Export JSON")}
                    </button>
                    {saved().length > 0 && <h3>{tr("Saved locally")}</h3>}
                    {saved().map((a) => (
                      <button
                        key={a.name}
                        className="wide"
                        onClick={() => {
                          update(a, 0);
                          dialog("");
                        }}
                      >
                        {displayName(a, tr)}
                      </button>
                    ))}
                  </>
                )}
                <h3>{tr("Start new experiment")}</h3>
                {modes.map((n, j) => (
                  <button key={n} className="wide" onClick={() => load(j)}>
                    {tr(n)}
                  </button>
                ))}
              </>
            )}
          </motion.section>
        </div>
      )}
      {message && <div className="toast">{tr(message)}</div>}
    </main>
  );
}
if (import.meta.env.PROD && "serviceWorker" in navigator)
  navigator.serviceWorker.register("/sw.js").catch(console.warn);
const tagline = document.getElementById("tagline");
if (tagline)
  tagline.textContent = translate("One Apple. Infinite Discoveries.");
const root = createRoot(document.getElementById("root")!);
R.init()
  .then(() => root.render(<App />))
  .catch(() =>
    root.render(
      <p>
        {translate(
          "Physics initialization failed. Please reload with WebAssembly enabled.",
        )}
      </p>,
    ),
  );
