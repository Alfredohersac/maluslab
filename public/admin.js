const el = (id) => document.getElementById(id);
let report;
const labs = [
  "Sərbəst düşmə",
  "Atış hərəkəti",
  "Toqquşma",
  "Maili səth",
  "Rəqqas",
  "Yay",
  "İstilik",
  "Üzmə",
  "Sınma",
];
function node(tag, text) {
  const n = document.createElement(tag);
  n.textContent = text;
  return n;
}
function count(rows, key) {
  const result = new Map();
  for (const r of rows)
    for (const [field, n] of Object.entries(r))
      if (field.startsWith(key + ":")) {
        const label = field.slice(key.length + 1);
        result.set(label, (result.get(label) || 0) + n);
      }
  return result;
}
function bars(id, data) {
  const div = el(id);
  div.replaceChildren();
  const max = Math.max(1, ...data.values());
  for (const [label, value] of [...data].sort((a, b) => b[1] - a[1])) {
    const item = node("div", ""),
      p = node("progress", "");
    p.value = value;
    p.max = max;
    p.setAttribute("aria-label", label);
    item.className = "row";
    item.append(node("span", label), p, node("b", value));
    div.append(item);
  }
  if (!data.size) div.append(node("p", "Bu dövrdə ziyarət yoxdur."));
}
function render() {
  const days = Number(el("range").value),
    dates = Array.from({ length: days }, (_, j) =>
      new Date(Date.parse(report.today) - (days - 1 - j) * 86400000)
        .toISOString()
        .slice(0, 10),
    );
  const rows = report.rows.filter((r) => dates.includes(r.day));
  const sum = (k) => rows.reduce((n, r) => n + (r[k] || 0), 0);
  const sec = Math.round(sum("seconds") / (sum("visits") || 1));
  el("stamp").textContent =
    "Bakı vaxtı ilə " +
    new Date(report.now).toLocaleString("az-AZ", { timeZone: "Asia/Baku" }) +
    " · Son yenilənmə";
  el("cards").replaceChildren();
  for (const [label, val] of [
    ["Son 5 dəqiqə", report.active],
    ["Ziyarətlər", sum("visits")],
    ["Orta müddət", Math.floor(sec / 60) + " dəq " + (sec % 60) + " s"],
    ["Newton sorğuları", sum("newton")],
    ["Xətalar", sum("errors")],
  ]) {
    const box = node("article", "");
    box.append(node("small", label), node("strong", val));
    el("cards").append(box);
  }
  const totals = new Map(rows.map((r) => [r.day, r.visits || 0]));
  const chart = el("chart"),
    axis = el("dates");
  chart.replaceChildren();
  function show(day) {
    axis.replaceChildren(
      node("span", dates[0]),
      node("b", day + " · " + (totals.get(day) || 0) + " ziyarət"),
      node("span", dates.at(-1)),
    );
  }
  for (const day of dates) {
    const btn = node("button", ""),
      num = totals.get(day) || 0;
    btn.style.height =
      Math.max(2, (num * 100) / Math.max(1, ...totals.values())) + "%";
    btn.title = day + " · " + num;
    btn.setAttribute("aria-label", btn.title);
    btn.onclick = btn.onfocus = btn.onmouseenter = () => show(day);
    chart.append(btn);
  }
  show(report.today);
  bars(
    "labs",
    new Map(
      labs.map((label, j) => [
        label,
        rows.reduce((a, r) => a + (r["lab" + j] || 0), 0),
      ]),
    ),
  );
  bars("devices", count(rows, "device"));
  bars("sources", count(rows, "source"));
  const regions = new Intl.DisplayNames(["az-Latn-AZ", "en"], {
      type: "region",
    }),
    countries = count(rows, "country");
  bars(
    "countries",
    new Map(
      [...countries].map(([k, v]) => [
        k === "--" ? "Məlum deyil" : k === "AZ" ? "Azərbaycan" : regions.of(k),
        v,
      ]),
    ),
  );
  drawMap(countries);
}
function view(logged) {
  el("gate").hidden = logged;
  el("dashboard").hidden = el("out").hidden = !logged;
  if (!logged) {
    closeSettings();
    report = null;
    for (const k of [
      "cards",
      "chart",
      "dates",
      "labs",
      "devices",
      "sources",
      "countries",
      "map",
      "stamp",
    ])
      el(k).replaceChildren();
  }
}
async function call(body) {
  const r = await fetch("/api/insights", {
    method: body ? "POST" : "GET",
    headers: { "Content-Type": "application/json" },
    body: body && JSON.stringify(body),
    cache: "no-store",
  });
  if (!r.ok) throw r.status;
  return r.json();
}
let generation = 0;
async function load(body) {
  const current = ++generation;
  el("message").classList.remove("success");
  el("message").textContent = "";
  el("submit").disabled = true;
  try {
    if (body) await call(body);
    if (body?.action === "logout") {
      view(false);
      return;
    }
    const data = await call();
    if (generation !== current) return;
    report = data;
    render();
    view(true);
  } catch (e) {
    if (current !== generation) return;
    view(false);
    el("message").textContent =
      e === 401
        ? body
          ? "İstifadəçi adı və ya şifrə yanlışdır."
          : ""
        : e === 429
          ? "Çox cəhd etdin. 10 dəqiqədən sonra yenidən yoxla."
          : body?.action === "logout"
            ? "Çıxış təsdiqlənmədi. Bağlantını yoxla."
            : "Statistikanı yükləmək mümkün olmadı.";
  } finally {
    el("submit").disabled = false;
  }
}
el("login").onsubmit = (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target));
  e.target.elements.password.value = "";
  load({ ...data, action: "login" });
};

const dialog = el("security"),
  change = el("change");
el("settings").onclick = () => {
  generation++;
  el("message").textContent = "";
  dialog.showModal();
};
el("cancel").onclick = closeSettings;
dialog.oncancel = (e) => {
  e.preventDefault();
  if (!el("save").disabled) closeSettings();
};
function closeSettings() {
  change.reset();
  el("feedback").textContent = "";
  dialog.close();
}
change.onsubmit = async (e) => {
  e.preventDefault();
  if (el("save").disabled) return;
  const { password, newPassword, confirmPassword } = Object.fromEntries(
    new FormData(change),
  );
  const feedback = el("feedback");
  if (newPassword !== confirmPassword) {
    feedback.textContent = "Yeni şifrələr uyğun gəlmir.";
    return;
  }
  if (newPassword === password || !newPassword.trim()) {
    feedback.textContent = "Hazırkı şifrədən fərqli yeni şifrə seç.";
    return;
  }
  feedback.textContent = "";
  el("save").disabled = el("cancel").disabled = true;
  try {
    await call({ action: "changePassword", password, newPassword });
    closeSettings();
    el("message").classList.add("success");
    el("message").textContent =
      "Şifrə dəyişdirildi. Digər sessiyalar bağlandı.";
    setTimeout(() => {
      if (el("message").classList.contains("success"))
        el("message").textContent = "";
    }, 6000);
  } catch (status) {
    if (status === 401) {
      view(false);
      el("message").textContent = "Sessiya bitib. Yenidən daxil ol.";
      return;
    }
    feedback.textContent =
      status === 403
        ? "Hazırkı şifrə yanlışdır."
        : status === 429
          ? "Çox cəhd etdin. 10 dəqiqə sonra yenidən yoxla."
          : status === 400
            ? "16–128 simvoldan ibarət yeni şifrə seç."
            : "Dəyişikliyi təsdiqləmək mümkün olmadı. Bağlantını yoxla.";
    change.elements.password.value = "";
    change.elements.password.focus();
  } finally {
    el("save").disabled = el("cancel").disabled = false;
  }
};
el("out").onclick = () => load({ action: "logout" });
el("refresh").onclick = () => load();
el("range").onchange = render;
addEventListener("pagehide", () => view(false));
addEventListener("pageshow", (e) => {
  if (e.persisted) load();
});
setInterval(() => {
  if (report && !document.hidden && !el("security").open) load();
}, 60000);
load();

var shapes;
async function drawMap(countries) {
  const target = el("map");
  const current = report;
  try {
    shapes ??= await fetch("/admin-map.json").then((r) => r.json());
    if (!report || report !== current) return;
    const make = (name) =>
      document.createElementNS("http://www.w3.org/2000/svg", name);
    const svg = make("svg");
    svg.setAttribute("viewBox", "0 0 900 440");
    svg.setAttribute("aria-label", "Ölkələr üzrə ziyarətlər");
    svg.setAttribute("role", "img");
    const max = Math.max(1, ...countries.values());
    for (const [code, d] of shapes) {
      const path = make("path"),
        title = make("title"),
        n = code === "--" ? 0 : countries.get(code) || 0;
      path.setAttribute("d", d);
      path.setAttribute("stroke", "#081829");
      path.setAttribute(
        "fill",
        n ? "hsl(177 92% " + (26 + (25 * n) / max) + "%)" : "#294862",
      );
      title.textContent = code + " · " + n;
      path.append(title);
      svg.append(path);
    }
    target.replaceChildren(svg);
  } catch {
    target.replaceChildren();
  }
}
