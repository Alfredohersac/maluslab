import {
  locales,
  names,
  pageTitle,
  slugs,
  urlFor,
  type Language,
} from "./src/routes";
import type { Plugin } from "vite";
import { readFileSync } from "node:fs";

const site = "https://maluslab.tech";
const descriptions = {
  en: [
    "Explore free fall, projectile motion and collisions in MALUS Lab. Change the settings and compare results on live graphs.",
    "Drop a glass from different heights. Compare its speed and time to impact on Earth and the Moon, then switch on air resistance.",
    "Launch a ball at different angles with the same initial speed. Compare the range, peak height and flight time on the trajectory plot.",
    "Change the masses and velocities of two objects. Compare momentum and kinetic energy before and after the collision.",
    "Adjust the slope and friction of an inclined plane. Find the angle at which the block starts sliding and track its acceleration.",
    "Change the pendulum length and release angle. Time a complete swing and compare its period under different gravitational fields.",
    "Attach a mass to a spring. Compare how stiffness and mass affect the oscillation period and track the exchange of energy.",
    "Follow a body's temperature as heat flows between it and its surroundings. Change the initial temperature and compare the cooling curves.",
    "Lower a block into a liquid. Compare its density with the liquid's and observe how submerged volume changes as the block floats or sinks.",
    "Drop a glass onto a surface from different heights. Compare impact energy and stress and observe when the glass breaks into fragments.",
  ],
  az: [
    "MALUS laboratoriyasında sərbəst düşmə, atış və toqquşma təcrübələrini sına. Parametrləri dəyiş və nəticələri canlı qrafiklərdə müqayisə et.",
    "Stəkanı müxtəlif hündürlüklərdən burax. Yerdə və Ayda düşmə vaxtını və zərbə anındakı sürəti müqayisə et. Hava müqavimətini də sına.",
    "Topu eyni başlanğıc sürəti ilə müxtəlif bucaqlar altında at. Uçuş məsafəsini, ən böyük hündürlüyü və uçuş vaxtını müqayisə et.",
    "İki cismin kütləsini və sürətini dəyiş. Toqquşmadan əvvəl və sonra ümumi impulsu və kinetik enerjini müqayisə et.",
    "Maili səthin bucağını və sürtünmə əmsalını dəyiş. Cismin hansı bucaqda sürüşməyə başladığını müəyyən et və təcilini izlə.",
    "Rəqqasın uzunluğunu və başlanğıc bucağını dəyiş. Bir tam rəqsin müddətini ölç və müxtəlif cazibə şəraitində periodu müqayisə et.",
    "Yaya yük bağla. Yayın sərtliyinin və yükün kütləsinin rəqs perioduna təsirini araşdır, enerji çevrilmələrini izlə.",
    "Cisimlə mühit arasında istilik mübadiləsi zamanı temperaturun necə dəyişdiyini izlə. İlkin temperaturu dəyiş və soyuma qrafiklərini müqayisə et.",
    "Cismi mayeyə sal. Cismin və mayenin sıxlığını müqayisə et, cisim üzəndə və batanda mayeyə daxil olan hissənin həcmini izlə.",
    "Şüşə stəkanı müxtəlif hündürlüklərdən burax. Zərbə enerjisini və mexaniki gərginliyi müqayisə et, şüşənin hansı şəraitdə parçalandığını müşahidə et.",
  ],
  ru: [
    "Изучай свободное падение, движение тела под углом и столкновения в MALUS Lab. Меняй условия опытов и сравнивай графики в реальном времени.",
    "Отпусти стакан с разной высоты. Сравни время падения и скорость удара на Земле и Луне, а затем включи сопротивление воздуха.",
    "Бросай мяч под разными углами с одной начальной скоростью. Сравни дальность, максимальную высоту и время полёта.",
    "Меняй массы и скорости двух тел. Сравни суммарный импульс и кинетическую энергию до и после столкновения.",
    "Изменяй угол наклонной плоскости и коэффициент трения. Найди угол, при котором брусок начинает скользить, и измерь ускорение.",
    "Измени длину маятника и угол отклонения. Измерь время полного колебания и сравни периоды при разной силе тяжести.",
    "Подвесь груз к пружине. Проверь, как жёсткость пружины и масса груза влияют на период колебаний и превращение энергии.",
    "Проследи за изменением температуры тела при теплообмене с окружающей средой. Меняй начальную температуру и сравнивай кривые охлаждения.",
    "Погрузи брусок в жидкость. Сравни плотности тела и жидкости и проследи за объёмом погружённой части при всплытии и погружении.",
    "Отпусти стакан с разной высоты. Сравни энергию удара и механическое напряжение и выясни, когда стекло разбивается на осколки.",
  ],
};
const pages = locales.flatMap((lang) =>
  [-1, ...slugs.keys()].map((id) => ({ lang, id, path: urlFor(lang, id) })),
);
export const pagePaths = pages.map((p) => p.path);
function escapeHTML(s: string) {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;");
}
function render(template: string, lang: Language, id: number, wasm?: string) {
  const title = escapeHTML(pageTitle(lang, id)),
    description = escapeHTML(descriptions[lang][id + 1]);
  const url = site + urlFor(lang, id);
  const links = [...locales, "x-default" as const]
    .map(
      (code) =>
        '<link rel="alternate" hreflang="' +
        code +
        '" href="' +
        site +
        urlFor(code === "x-default" ? "en" : code, id) +
        '" />',
    )
    .join("\n");
  const head =
    links +
    '\n<meta property="og:description" content="' +
    description +
    '" />' +
    (wasm
      ? '<link rel="preload" as="fetch" crossorigin href="/' + wasm + '" />'
      : "");
  let html = template
    .replace(/<html lang="en">/, '<html lang="' + lang + '">')
    .replace(/<title>.*?<\/title>/, "<title>" + title + "</title>")
    .replace(
      /<meta name="description" content="[^"]*"\s*\/>/,
      '<meta name="description" content="' + description + '" />',
    )
    .replace(
      /<link rel="canonical" href="[^"]*"\s*\/>/,
      '<link rel="canonical" href="' + url + '" />',
    )
    .replace(
      /<meta property="og:title" content="[^"]*"\s*\/>/,
      '<meta property="og:title" content="' + title + '" />',
    )
    .replace(
      /<meta property="og:url" content="[^"]*"\s*\/>/,
      '<meta property="og:url" content="' + url + '" />',
    )
    .replace("</head>", head + "\n</head>");
  if (id < 0) {
    const cards = slugs
      .map(
        (_, i) =>
          '<a href="' + urlFor(lang, i) + '">' + names[lang][i] + "</a>",
      )
      .join(" ");
    const js = {
      en: "Enable JavaScript to run the experiments.",
      az: "Təcrübələr üçün JavaScript-i aktiv et.",
      ru: "Включи JavaScript для запуска опытов.",
    };
    html = html.replace(
      /<main>[\s\S]*?<\/main>/,
      "<main><h1>" +
        title +
        "</h1><p>" +
        description +
        "</p><nav>" +
        cards +
        "</nav><noscript>" +
        js[lang] +
        "</noscript></main>",
    );
  } else {
    html = html.replace(
      /<\/span>\s*<\/div>/,
      '</span>\n      </div><section style="max-width:36rem;text-align:center;padding:0 1rem"><h1 style="font-size:1.1rem">' +
        names[lang][id] +
        "</h1><p>" +
        description +
        "</p></section>",
    );
  }
  return html;
}
export function searchPages(): Plugin {
  return {
    name: "malus-pages",
    enforce: "post",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const path = req.url?.split("?")[0] ?? "";
        const p = pages.find((x) => x.path === path || x.path === path + "/");
        if (
          !p ||
          req.method !== "GET" ||
          !req.headers.accept?.includes("text/html")
        )
          return next();
        try {
          const html = render(
            readFileSync(p.id < 0 ? "index.html" : "lab.html", "utf8"),
            p.lang,
            p.id,
          );
          res.setHeader("Content-Type", "text/html; charset=utf-8");
          res.end(await server.transformIndexHtml(path, html));
        } catch (err) {
          next(err);
        }
      });
    },
    generateBundle(_, bundle) {
      const home = bundle["index.html"],
        lab = bundle["lab.html"];
      if (home?.type !== "asset" || lab?.type !== "asset")
        this.error("Missing page templates");
      const h = String(home.source),
        l = String(lab.source);
      const wasm = Object.keys(bundle).find((x) => x.endsWith(".wasm"));
      if (wasm)
        lab.source = l.replace(
          "</head>",
          '<link rel="preload" as="fetch" crossorigin href="/' +
            wasm +
            '" /></head>',
        );
      for (const { path, id, lang } of pages) {
        const source = render(
          id < 0 ? h : l,
          lang,
          id,
          id < 0 ? undefined : wasm,
        );
        if (path === "/") home.source = source;
        else
          this.emitFile({
            type: "asset",
            fileName: path.slice(1) + "index.html",
            source,
          });
      }
      const urls = [...pagePaths, "/lab.html"]
        .map((path) => "  <url><loc>" + site + path + "</loc></url>")
        .join("\n");
      this.emitFile({
        type: "asset",
        fileName: "sitemap.xml",
        source:
          '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
          urls +
          "\n</urlset>\n",
      });
    },
  };
}
