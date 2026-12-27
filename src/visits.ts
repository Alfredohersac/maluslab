type Visit = {
  day: string;
  id: string;
  source: string;
  experiments: number[];
  seconds: number;
  newton: number;
  errors: number;
};
function start() {
  if (
    !import.meta.env.PROD ||
    location.hostname !== "maluslab.tech" ||
    navigator.doNotTrack === "1" ||
    (navigator as Navigator & { globalPrivacyControl?: boolean })
      .globalPrivacyControl
  )
    return;
  const key = "malus.visit";
  const day = () => new Date(Date.now() + 14400000).toISOString().slice(0, 10);
  const host = document.referrer ? new URL(document.referrer).hostname : "";
  function fresh(): Visit {
    return {
      day: day(),
      id: Array.from(crypto.getRandomValues(new Uint8Array(16)), (x) =>
        x.toString(16).padStart(2, "0"),
      ).join(""),
      source:
        !host || host === location.hostname
          ? "Birbaşa"
          : [
              "Google",
              "Bing",
              "GitHub",
              "LinkedIn",
              "Instagram",
              "Facebook",
              "YouTube",
            ].find((x) => host.split(".").includes(x.toLowerCase())) || "Digər",
      experiments: Array(9).fill(0),
      seconds: 0,
      newton: 0,
      errors: 0,
    };
  }
  let v: Visit = JSON.parse(sessionStorage.getItem(key) || "null") || fresh();
  let tick = performance.now(),
    visible = !document.hidden,
    mode = -1;
  function update() {
    const now = performance.now();
    if (v.day !== day()) {
      v = fresh();
      if (mode >= 0) v.experiments[mode]++;
    } else if (visible) v.seconds += Math.max(0, (now - tick) / 1000);
    tick = now;
  }
  let prev = "";
  function flush() {
    update();
    sessionStorage.setItem(key, JSON.stringify(v));
    const body = JSON.stringify({
      ...v,
      seconds: Math.floor(v.seconds),
      action: "visit",
    });
    if (prev === body) return;
    prev = body;
    void fetch("/api/insights", {
      method: "POST",
      keepalive: true,
      credentials: "omit",
      headers: { "Content-Type": "application/json" },
      body,
    }).catch(() => {});
  }
  addEventListener("error", () => {
    v.errors++;
  });
  addEventListener("unhandledrejection", () => {
    v.errors++;
  });
  addEventListener("pagehide", flush);
  addEventListener("pageshow", (e) => {
    if (e.persisted) {
      v = JSON.parse(sessionStorage.getItem(key) || "null") || fresh();
      tick = performance.now();
      visible = !document.hidden;
    }
  });
  document.addEventListener("visibilitychange", () => {
    update();
    visible = !document.hidden;
    if (!visible) flush();
  });
  setInterval(() => {
    if (visible) flush();
  }, 240000);
  setTimeout(() => {
    if (visible) flush();
  }, 1500);
  return (i: number) => {
    update();
    if (i === -1) v.newton++;
    else if (i >= 0 && i < 9 && mode !== i) {
      mode = i;
      v.experiments[i]++;
    }
  };
}
function init() {
  try {
    return start();
  } catch {
    return undefined;
  }
}
export const recordVisit = init();
