import type { Simulation } from "./physics";
import { translate as tr, displayName } from "./i18n";
function save(blob: Blob, name: string) {
  const a = document.createElement("a"),
    url = URL.createObjectURL(blob);
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}
export function report(sim: Simulation, i: number, png = false) {
  const page = document.createElement("canvas");
  page.width = 1240;
  page.height = 1754;
  const c = page.getContext("2d")!;
  const p = sim.project,
    o = p.items[i],
    f = sim.frames[sim.index],
    r = f.values[i];
  const rows = sim.frames.slice(0, sim.index + 1);
  const event = sim.events.find((e) => e.id === o.id && e.t <= f.t);
  c.fillStyle = "#0d1523";
  c.fillRect(0, 0, page.width, page.height);
  function line(s: string, y: number, size = 29, color = "#ebf6ff", x = 65) {
    c.fillStyle = color;
    c.font = size + "px Arial";
    c.fillText(s, x, y, 1170 - x);
  }
  const logo = document.querySelector<HTMLImageElement>(".brandMark");
  const name = document.querySelector<HTMLImageElement>(".brandName");
  if (logo?.naturalWidth && name?.naturalWidth) {
    c.drawImage(logo, 65, 34, 80, 80);
    c.drawImage(name, 160, 63, 184, 31);
    line("/   " + tr(p.mode), 94, 43, "#00d4ff", 380);
  } else line("MALUS   /   " + tr(p.mode), 100, 48, "#00d4ff");
  line(displayName(p, tr), 170, 42);
  line(
    displayName(o, tr) +
      "   ·   " +
      (o.profile?.name ?? tr(o.material)) +
      "   ·   " +
      o.mass.toPrecision(5) +
      " kg",
    235,
  );
  line(
    tr(p.planet) +
      "    g₀ = " +
      p.g +
      " m/s²     ρ₀ = " +
      p.air +
      " kg/m³    t = " +
      f.t.toFixed(3) +
      " s",
    295,
  );
  const scene = document.querySelector<HTMLCanvasElement>(".scene canvas");
  if (scene) {
    const s = Math.min(1100 / scene.width, 480 / scene.height);
    c.drawImage(
      scene,
      (1240 - s * scene.width) / 2,
      320,
      scene.width * s,
      scene.height * s,
    );
  }
  line(
    "h = " +
      r.height.toFixed(3) +
      " m     |v| = " +
      r.speed.toFixed(3) +
      " m/s" +
      (p.mode === "Thermal" ? "      T = " + r.temp.toFixed(2) + " K" : ""),
    854,
  );
  line(
    "Eₖ = m|v|²/2 = " +
      r.ke.toFixed(4) +
      " J      Eₚ = " +
      r.pe.toFixed(4) +
      " J      |p| = " +
      r.momentum.toFixed(4) +
      " kg·m/s",
    910,
  );
  if (event)
    line(
      tr("First contact") +
        "   " +
        event.t.toFixed(3) +
        " s   ·   " +
        event.speed.toFixed(3) +
        " m/s   ·   " +
        event.energy.toFixed(3) +
        " J",
      965,
    );
  const series =
    p.mode === "Thermal"
      ? (["temp", "heat"] as const)
      : (["height", "speed"] as const);
  series.forEach((k, j) => {
    const y = 1050 + j * 285,
      col = j ? "#b792ff" : "#00d4ff";
    const data = rows.map((a) => a.values[i][k]),
      lo = Math.min(0, ...data),
      hi = Math.max(1, ...data);
    line(
      tr(
        { temp: "Temperature", heat: "Heat", height: "Height", speed: "Speed" }[
          k
        ],
      ) +
        "   " +
        lo.toFixed(2) +
        " … " +
        hi.toFixed(2) +
        " " +
        { temp: "K", heat: "J", height: "m", speed: "m/s" }[k],
      y,
      28,
      col,
    );
    c.fillStyle = "#182639";
    c.fillRect(65, y + 20, 1100, 175);
    c.beginPath();
    data.forEach((v, j) =>
      c.lineTo(
        65 + (j * 1100) / Math.max(1, data.length - 1),
        y + 195 - ((v - lo) * 175) / (hi - lo),
      ),
    );
    c.strokeStyle = col;
    c.lineWidth = 4;
    c.stroke();
    line("0 s", y + 228, 22);
    line(f.t.toFixed(2) + " s", y + 228, 22, "white", 1050);
  });
  line(
    tr("Educational estimate") + "   ·   Rapier / RK4   ·   240 Hz   ·   SI",
    1670,
    24,
    "#99adc2",
  );
  if (png) {
    page.toBlob((blob) => {
      if (blob) save(blob, "MALUS.png");
    });
    return;
  }
  const jpeg = Uint8Array.from(
    atob(page.toDataURL("image/jpeg", 0.94).split(",")[1]),
    (x) => x.charCodeAt(0),
  );
  const parts: BlobPart[] = [],
    offsets: number[] = [];
  let size = 0;
  function put(s: string | Uint8Array) {
    const buf = typeof s === "string" ? new TextEncoder().encode(s) : s;
    size += buf.length;
    parts.push(buf.slice().buffer);
  }
  function obj(s: string) {
    offsets.push(size);
    put(offsets.length + " 0 obj\n" + s + "\nendobj\n");
  }
  put("%PDF-1.4\n");
  obj("<< /Type /Catalog /Pages 2 0 R >>");
  obj("<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
  obj(
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Plot 5 0 R >> >> /Contents 4 0 R >>",
  );
  const commands = "q 595 0 0 842 0 0 cm /Plot Do Q";
  obj(
    "<< /Length " +
      commands.length +
      " >>\nstream\n" +
      commands +
      "\nendstream",
  );
  offsets.push(size);
  put(
    "5 0 obj\n<< /Type /XObject /Subtype /Image /Width 1240 /Height 1754 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " +
      jpeg.length +
      " >>\nstream\n",
  );
  put(jpeg);
  put("\nendstream\nendobj\n");
  const xref = size;
  put(
    "xref\n0 6\n0000000000 65535 f \n" +
      offsets.map((x) => String(x).padStart(10, "0") + " 00000 n \n").join("") +
      "trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n" +
      xref +
      "\n%%EOF",
  );
  save(new Blob(parts, { type: "application/pdf" }), "MALUS.pdf");
}
