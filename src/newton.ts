import {
  make,
  preset,
  material,
  materials,
  planets,
  validate,
  library,
  modes,
  type Project,
} from "./data";
import { translate, useLocale, type Locale } from "./i18n";
import { languagePrompt } from "./dialogue";
import { forecast, type Simulation } from "./physics";

const norm = (s: string) =>
  s
    .toLowerCase()
    .replaceAll("i̇", "i")
    .replace(/(\d),(\d)/g, "$1.$2");
const languages: Locale[] = ["en", "az", "tr", "ru"];
const pattern = (s: string, k: string) =>
  languages.some((l) => s.includes(norm(translate(k, l))));
const units = (s: string, unit: string) =>
  s.match(new RegExp("(-?\\d+(?:\\.\\d+)?)\\s*(?:" + unit + ")", "i"))?.[1];
function read(s: string, unit: string) {
  const a = units(s, unit);
  return a === undefined ? undefined : Number(a);
}
export function propose(text: string, current: Project) {
  const s = norm(text).replace(/(mars)[\x27]ta/g, "$1ta");
  const mass = read(s, "kg|kq|кг"),
    height = read(s, "m(?![m/²])|м(?![м/²])");
  const speed = read(s, "m/s|м/с"),
    angle = read(s, "°|deg|dərəcə|derece|град"),
    temp = read(s, "k(?![gq])|к(?!г)");
  const mode = modes.findIndex((n) => pattern(s, n));
  const standard =
    mode >= 0
      ? mode
      : /(sürtünmə|friction|sürtünme|трени)/.test(s)
        ? 3
        : /rəqqas|pendul|маятник|sarkaç/.test(s)
          ? 4
          : /heat|cool|istilik|qızdır|soyut|нагре|ısıt/.test(s)
            ? 6
            : /float|buoy|üzmə|üzən|плаван|yüzme/.test(s)
              ? 7
              : /break|sındır|sınma|разб|kır/.test(s)
                ? 8
                : speed !== undefined || angle !== undefined
                  ? 1
                  : 0;
  const action =
    /drop|fall|burax|atış|atıl|sərbəst|düşür|bırak|сброс|брос|launch|throw|create|qur|yarat|созда|deney|sına/.test(
      s,
    );
  if (
    !action &&
    !(height !== undefined && mass !== undefined) &&
    !(
      (speed !== undefined || angle !== undefined || temp !== undefined) &&
      mode >= 0
    )
  )
    return;
  if (
    /\?|^how |^what |why|what if|niyə|necə|nə olar|почему|neden|nasıl|^как /.test(
      s,
    )
  )
    return;
  const p = preset(standard);
  const planet = Object.keys(planets)
    .sort((a, b) => b.length - a.length)
    .find((n) =>
      languages.some((l) => {
        const word = norm(translate(n, l));
        return s
          .split(/[^\p{L}]+/u)
          .some(
            (w) =>
              w === word ||
              (w.startsWith(word) &&
                [
                  "da",
                  "də",
                  "de",
                  "ta",
                  "te",
                  "ın",
                  "in",
                  "dəki",
                  "dağı",
                  "е",
                  "а",
                ].includes(w.slice(word.length))),
          );
      }),
    );
  const vacuum =
    /vacuum|vakuum|without air|без сопротивления|müqavimətsiz|müqaviməti olmadan|dirençsiz/.test(
      s,
    );
  p.air =
    !vacuum && /air resistance|hava müqavimət|hava direnci|сопротивлен/.test(s)
      ? 1.225
      : 0;
  p.planet = planet ?? current.planet;
  p.g = planets[p.planet] ?? current.g;
  if (!p.lab && standard !== 2) {
    const kind =
      Object.keys(library).find((k) => pattern(s, k)) ??
      (/glass|şüşə|stəkan|bardak|стакан/.test(s)
        ? "Glass cup"
        : /rubber|rezin|lastik/.test(s)
          ? "Rubber ball"
          : /cube|kub|куб/.test(s)
            ? "Wooden cube"
            : "Metal sphere");
    const o = make(
      kind,
      standard === 1 ? -5 : 0,
      height ?? (standard === 1 ? 1 : 10),
    );
    const mat = Object.keys(materials).find((k) => pattern(s, k));
    p.items[0] = mat ? material(o, mat) : o;
    if (standard === 1) {
      const a = ((angle ?? 45) * Math.PI) / 180;
      p.items[0].v = [
        (speed ?? 10) * Math.cos(a),
        (speed ?? 10) * Math.sin(a),
        0,
      ];
    }
  }
  if (p.lab?.type === "Incline" || p.lab?.type === "Pendulum")
    p.lab.angle = angle ?? p.lab.angle;
  if (p.lab?.type === "Pendulum") p.lab.length = height ?? p.lab.length;
  if (p.lab?.type === "Thermal") p.lab.temp = temp ?? p.lab.temp;
  if (p.lab?.type === "Fracture") p.items[0].pos[1] = height ?? 10;
  if (mass !== undefined) {
    p.items[0].mass = mass;
    p.items[0].locked = true;
  }
  return validate(p);
}
export function facts(sim: Simulation, i: number) {
  const p = sim.project,
    o = p.items[i],
    f = sim.frames[sim.index],
    r = f.values[i],
    first = sim.events.find((e) => e.id === o.id && e.t <= f.t);
  return {
    experiment: p.mode,
    material: o.material,
    mass_kg: o.mass,
    time_s: f.t,
    g_initial: p.g,
    air_kg_m3: p.air,
    height_m: r.height,
    speed_m_s: r.speed,
    velocity: r.v,
    KE_J: r.ke,
    PE_J: r.pe,
    temperature_K: p.mode === "Thermal" ? r.temp : undefined,
    first_contact: first && { seconds: first.t, speed: first.speed },
    initial_position: o.pos,
    initial_velocity: o.v,
    scripted: !!p.law,
    period_s: r.period || undefined,
    normal_N: r.normal,
    lab: p.lab,
  };
}
export function explain(s: string, sim: Simulation, i: number) {
  const p = sim.project,
    o = p.items[i],
    r = sim.frames[sim.index].values[i],
    tr = (k: string) => translate(k);
  const n = norm(s),
    fmt = (x: number) => (Number.isFinite(x) ? x.toFixed(3) : "—");
  if (
    /gravity|cazibə|ağırlıq|yerçekimi|kütleçekim|гравитац|тяжест/.test(n) &&
    !/compare|müqayisə|karşılaştır|сравн/.test(n)
  ) {
    return (
      tr(
        "Gravity attracts masses. In this simulation it accelerates objects downward.",
      ) +
      "\ng₀ = " +
      fmt(p.g) +
      " m/s² · F₀ = mg₀ = " +
      fmt(o.mass * p.g) +
      " N"
    );
  }
  if (/sürtünmə|sürtünme|friction|трени/.test(n)) {
    return (
      tr("Friction opposes relative sliding between surfaces.") +
      "\n|Fₖ| = μₖN · μₖ = " +
      fmt(o.friction)
    );
  }
  const energy = r.pieces
    ? "Eₖ = Σ ½mᵢvᵢ² = " + fmt(r.ke) + " J"
    : "Eₖ = ½ × " +
      fmt(o.mass) +
      " × " +
      fmt(r.speed) +
      "² = " +
      fmt(r.ke) +
      " J\nEₖ + Eₚ = " +
      fmt(r.total) +
      " J";
  if (/equation|düstur|tənlik|denklem|уравнен/.test(n))
    return (
      (
        {
          Spring: "mx″ = −kx − mγx′",
          Pendulum: "θ″ = −g sin θ/L − γθ′",
          Incline: "a = g(sin θ − μ cos θ)",
          Thermal: "mcT′ = P − H(T − Tₐ)",
          Buoyancy: "Fᵦ = ρgV",
          Fracture: "σ ≈ E/(Aδ)",
        } as Record<string, string>
      )[p.mode] ?? "m a = ΣF · Fᵧ = −mg + Fᵧ,ext"
    );
  if (/bounce|restitution|sıçra|отскок|отскак|sekme|zıpla/.test(n))
    return tr("Bounce answer") + " e = " + o.bounce + "\n|vₙ′| ≈ e |vₙ|";
  if (/mass|kütlə|kütle|масс|same speed|eyni sürət/.test(n))
    return (
      tr("Mass answer") +
      "\nm → 2m = " +
      fmt(o.mass * 2) +
      " kg · |v| = " +
      fmt(r.speed) +
      " m/s\nEₖ → " +
      fmt(2 * r.ke) +
      " J"
    );
  if (/energy|enerji|энерги/.test(n)) return energy;
  if (/compare|mars|müqayisə|сравн|karşılaştır/.test(n))
    return (
      tr("Ideal ground intercept") +
      " · " +
      ["Earth", "Mars"]
        .map(
          (name) => tr(name) + " " + fmt(forecast(o, planets[name]).t) + " s",
        )
        .join(" / ")
    );
  if (
    /time|speed|height|impact|vaxt|müddət|sürət|hündürlük|zərbə|izah|explain|step|скорост|объясн|açıkla|hız/.test(
      n,
    )
  ) {
    const a = facts(sim, i);
    return (
      "1. m = " +
      fmt(o.mass) +
      " kg · g₀ = " +
      fmt(p.g) +
      " m/s²\n2. t = " +
      fmt(a.time_s) +
      " s · h = " +
      fmt(r.height) +
      " m · |v| = " +
      fmt(r.speed) +
      " m/s\n3. " +
      energy +
      (a.first_contact
        ? "\n" +
          tr("First contact") +
          " · " +
          fmt(a.first_contact.seconds) +
          " s · " +
          fmt(a.first_contact.speed) +
          " m/s"
        : "")
    );
  }
  return "";
}
export async function localReply(
  question: string,
  sim: Simulation,
  i: number,
  history: string,
  signal: AbortSignal,
  lang: Locale = useLocale.getState(),
) {
  const prompt =
    languagePrompt(lang) +
    ". Use only these simulation observations. Distinguish predictions from measurements. Do not invent observations. Keep answers brief. JSON: " +
    JSON.stringify(facts(sim, i)) +
    "\n" +
    history.slice(-1700) +
    "\nQuestion: " +
    question;
  const LM = (globalThis as any).LanguageModel;
  if (LM && (await LM.availability()) === "available") {
    const session = await LM.create({ signal });
    try {
      return String(await session.prompt(prompt, { signal }));
    } finally {
      session.destroy();
    }
  }
  const url = "http://127.0.0.1:11434/api/";
  const tags = await fetch(url + "tags", { signal });
  const model = (await tags.json()).models?.[0]?.name;
  if (!model) throw Error("Ollama");
  const response = await fetch(url + "generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal,
    body: JSON.stringify({
      model,
      prompt,
      stream: false,
      options: { num_predict: 350, temperature: 0.1 },
    }),
  });
  if (!response.ok) throw Error("Ollama");
  const result = await response.json();
  if (typeof result.response !== "string") throw Error("Ollama");
  return result.response;
}
