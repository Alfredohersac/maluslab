import { useState, useRef, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowRight,
  ArrowUpRight,
  Play,
  Pause,
  X,
  Menu,
  Mail,
} from "lucide-react";
import { names, locales, urlFor, route, type Language } from "./routes";
import "@fontsource-variable/inter";
import "./home.css";

const copy = {
  az: [
    "Ana səhifə",
    "Təcrübələr",
    "Haqqında",
    "Əlaqə",
    "3D fizika",
    "laboratoriyası",
    "Fizika qanunlarını interaktiv təcrübələrlə kəşf et. Parametrləri dəyiş və nəticəni real vaxtda izlə.",
    "Təcrübələrə başla",
    "Videoya bax",
    "Hamısına bax",
    "Daha az göstər",
    "Layihənin yaradıcısı",
    "Bütün hüquqlar qorunur.",
    "Hündürlüyü dəyişəndə düşmə müddəti necə dəyişir? MALUS-da cismi seç, onu müxtəlif hündürlüklərdən burax və nəticələri canlı qrafiklərdə müqayisə et. Eyni təcrübəni Ayda və Marsda da sına.",
    "Bağla",
    "Menyu",
  ],
  en: [
    "Home",
    "Experiments",
    "About",
    "Contact",
    "3D physics",
    "laboratory",
    "Explore physics through interactive experiments. Change the settings and see the results in real time.",
    "Start experimenting",
    "Watch video",
    "View all",
    "Show less",
    "Created by",
    "All rights reserved.",
    "How does height affect fall time? Choose an object in MALUS, drop it from different heights and compare the results on live graphs. Try the same experiment on the Moon and Mars.",
    "Close",
    "Menu",
  ],
  ru: [
    "Главная",
    "Опыты",
    "О проекте",
    "Контакты",
    "Физическая",
    "3D-лаборатория",
    "Изучай физику с помощью интерактивных опытов. Меняй параметры и наблюдай за результатами в реальном времени.",
    "Начать опыты",
    "Смотреть видео",
    "Все опыты",
    "Свернуть",
    "Автор проекта",
    "Все права защищены.",
    "Как высота влияет на время падения? Выбери объект в MALUS, отпусти его с разной высоты и сравни результаты на графиках в реальном времени. Повтори опыт на Луне и Марсе.",
    "Закрыть",
    "Меню",
  ],
};
function remember(lang: Language) {
  try {
    localStorage.setItem("RealityOS.language", lang);
  } catch {}
}
const lang = route(location.pathname).lang;
function Orbit({ lang }: { lang: keyof typeof copy }) {
  const [paused, setPaused] = useState(false);
  const label = {
    az: ["Orbiti dayandır", "Orbiti hərəkətə gətir"],
    en: ["Pause orbit", "Play orbit"],
    ru: ["Остановить орбиту", "Запустить орбиту"],
  }[lang][paused ? 1 : 0];
  const trailLength = 64;
  return (
    <>
      <button
        className="orbit-toggle"
        aria-label={label}
        title={label}
        onClick={() => setPaused(!paused)}
      >
        {paused ? <Play size={15} /> : <Pause size={15} />}
      </button>
      <svg
        className="orbit"
        data-paused={paused}
        viewBox="170 75 915 925"
        aria-hidden="true"
      >
        {[0, 1, 2].map((i) => (
          <ellipse
            key={i}
            cx="630"
            cy="570"
            rx={550 + i * 89}
            ry={315 + i * 49}
            transform="rotate(-22 630 570)"
            stroke="#1188ab"
            opacity=".21"
            fill="none"
            strokeWidth="1.5"
          />
        ))}
        <defs>
          <g id="ring">
            <ellipse
              rx="437"
              ry="104"
              stroke="#00eff4"
              fill="none"
              strokeWidth="9"
              className="light ring-light"
            />
            {Array.from({ length: trailLength }, (_, i) => (
              <g
                key={i}
                className="spin trail"
                style={{ animationDelay: -5.96 + (i + 1) * 0.01 + "s" }}
              >
                <circle
                  r={14 - (10 * i) / trailLength}
                  opacity={0.58 * (1 - i / trailLength) ** 2}
                  fill="#19fff6"
                />
              </g>
            ))}
            <g className="spin spark" style={{ animationDelay: "-5.96s" }}>
              <path
                className="light"
                fill="white"
                transform="rotate(16)"
                stroke="#056382"
                strokeWidth="5"
                strokeLinejoin="round"
                paintOrder="stroke fill"
                d="M0 -52 Q7 -7 52 0 Q7 7 0 52 Q-7 7 -52 0 Q-7 -7 0 -52 Z"
              />
            </g>
          </g>
          <clipPath id="front">
            <rect x="-550" y="0" width="1100" height="250" />
          </clipPath>
          <clipPath id="back">
            <rect x="-550" y="-250" width="1100" height="250" />
          </clipPath>
          {/* Keep the rear arc hidden even in the gaps between the M and its lid. */}
          <clipPath id="outsideCube">
            <path d="M100 75H321V1000H100Z M933 75H1200V1000H933Z" />
          </clipPath>
        </defs>
        <g clipPath="url(#outsideCube)">
          <g transform="translate(630 656) rotate(-16)">
            <use href="#ring" clipPath="url(#back)" />
          </g>
        </g>
        <path
          fill="#fff"
          d="M655 323Q639 132 873 113C842 284 718 251 655 323Z"
        />
        <path
          fill="#00eff4"
          d="M335 408 624 267 633 272C628 359 641 387 655 365Q681 321 734 306L920 408 630 557Z"
        />
        <path
          fill="#00eff4"
          d="M630 560 610 560 513 610 421 478 321 425V783L421 839V657L494 760 540 724V889L630 941Z"
        />
        <path
          fill="#0660ff"
          d="M630 560 737 613 832 479 933 425V783L834 839V657L762 760 717 726V889L630 941Z"
        />
        <g transform="translate(630 656) rotate(-16)">
          <use href="#ring" clipPath="url(#front)" />
        </g>
      </svg>
    </>
  );
}
function Scene({ id }: { id: number }) {
  return (
    <svg viewBox="0 0 320 200" aria-hidden="true">
      <defs>
        <radialGradient id={"ball" + id} cx=".35" cy=".2" r=".8">
          <stop stopColor="white" />
          <stop offset=".24" stopColor={id === 1 ? "#ffb878" : "#bddeff"} />
          <stop offset=".68" stopColor={id === 1 ? "#ce5f2c" : "#557da1"} />
          <stop offset="1" stopColor={id === 1 ? "#692839" : "#17253a"} />
        </radialGradient>
        <linearGradient id="glass">
          <stop stopColor="#c3edff" />
          <stop offset=".13" stopColor="#173553" />
          <stop offset=".25" stopColor="#99d8ff" />
          <stop offset=".35" stopColor="#447298" stopOpacity=".2" />
          <stop offset=".7" stopColor="#448aaa" stopOpacity=".3" />
          <stop offset=".92" stopColor="#b4e4ff" />
          <stop offset="1" stopColor="#34567b" />
        </linearGradient>
      </defs>
      {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
        <path
          key={i}
          d={
            "M" +
            i * 40 +
            " 85L" +
            (i * 90 - 200) +
            " 200 M0 " +
            (90 + i * i * 1.7) +
            "h320"
          }
          stroke="#468bcb"
          opacity=".17"
        />
      ))}
      {[0, 1].includes(id) && (
        <ellipse
          className="light"
          cx={id ? 282 : 160}
          cy="168"
          rx={id ? 16 : 39}
          ry={id ? 5 : 11}
          fill="#04efff33"
          stroke="cyan"
          strokeWidth="2"
        />
      )}
      {id === 0 ? (
        <g stroke="#c7edff">
          <path
            d="M130 30L137 107Q160 117 183 107L190 30Z"
            fill="url(#glass)"
          />
          <ellipse cx="160" cy="30" rx="30" ry="6" fill="#0e2943" />
          <ellipse cx="160" cy="106" rx="22" ry="5" fill="#96eaff88" />
          <path d="M160 114V168" strokeDasharray="4 5" />
        </g>
      ) : id === 1 ? (
        <>
          <path
            d="M21 167 Q159 -67 282 168"
            stroke="#d7ebff"
            strokeWidth="1.6"
            fill="none"
            strokeDasharray="4 4"
          />
          <circle cx="107" cy="65" r="26" fill="url(#ball1)" />
        </>
      ) : id === 4 ? (
        <>
          <path
            d="M44 111Q160 225 276 111"
            fill="none"
            stroke="#b8deff"
            strokeDasharray="3 5"
          />
          {[-40, -22, -4, 14, 34].map((a) => (
            <g
              key={a}
              transform={"rotate(" + a + " 160 -8)"}
              opacity={a === -4 ? 1 : 0.23}
            >
              <path d="M160 -8V156" stroke="#ddedff" strokeWidth="2" />
              <circle cx="160" cy="156" r="21" fill="url(#ball4)" />
            </g>
          ))}
        </>
      ) : (
        <g fill="none" stroke="#73efff" strokeWidth="4" strokeLinejoin="round">
          <path
            d={
              [
                "",
                "",
                "M105 100a25 25 0 1 1 0 .1M215 100a25 25 0 1 1 0 .1M38 100h49l-12 -12m208 12h-49l12 -12",
                "M63 157H256V69ZM137 123l-20 -44 44 -20 20 44",
                "",
                "M102 32H218M160 32v17l30 10 -60 15 60 15 -60 15 60 15 -30 10v15M160 144a15 15 0 1 0 .1 0",
                "M150 129V44a10 10 0 0 1 20 0V129a21 21 0 1 1 -20 0M160 148V75M182 60h19M182 80h12",
                "M120 122V48H200V122ZM54 101q26 -22 53 0t53 0t53 0t53 0M54 143q26 -22 53 0t53 0t53 0t53 0",
                "M95 33H225L210 162H110ZM181 33l-36 55 28 14 -25 60M145 88L100 74M173 102l44 -26",
              ][id]
            }
          />
        </g>
      )}
    </svg>
  );
}
type InstallEvent = Event & { prompt: () => Promise<unknown> };
function Install({ lang }: { lang: keyof typeof copy }) {
  const [event, save] = useState<InstallEvent | null>(null);
  const [installed, mark] = useState(
    () =>
      matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true,
  );
  const [help, show] = useState(false);
  useEffect(() => {
    function ready(e: Event) {
      e.preventDefault();
      save(e as InstallEvent);
      show(false);
    }
    function done() {
      mark(true);
      save(null);
    }
    window.addEventListener("beforeinstallprompt", ready);
    window.addEventListener("appinstalled", done);
    return () => {
      window.removeEventListener("beforeinstallprompt", ready);
      window.removeEventListener("appinstalled", done);
    };
  }, []);
  if (installed) return null;
  const [label, http, manual] = {
    az: [
      "MALUS-u quraşdır",
      "Bu Wi-Fi linkində tam quraşdırma üçün HTTPS lazımdır. Hələlik brauzer menyusundan ana ekrana qısayol əlavə edə bilərsən.",
      "Brauzer menyusunda “Ana ekrana əlavə et” seç. iPhone-da Safari-nin paylaşma menyusunu aç.",
    ],
    en: [
      "Install MALUS",
      "Installation requires HTTPS on this Wi-Fi address. You can add a shortcut from the browser menu instead.",
      "Choose Add to Home Screen in the browser menu. On iPhone, open the Share menu in Safari.",
    ],
    ru: [
      "Установить MALUS",
      "Для установки по этому адресу Wi-Fi требуется HTTPS. Через меню браузера можно добавить ярлык.",
      "Выбери «На экран Домой» в меню браузера. На iPhone открой меню «Поделиться» в Safari.",
    ],
  }[lang];
  return (
    <div className="install">
      <button
        onClick={async () => {
          if (!event) {
            show(!help);
            return;
          }
          save(null);
          try {
            await event.prompt();
          } catch {
            show(true);
          }
        }}
      >
        {label}
      </button>
      {help && (
        <div role="status">{window.isSecureContext ? manual : http}</div>
      )}
    </div>
  );
}
function Home() {
  const [all, expand] = useState(false),
    [menu, toggle] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null),
    video = useRef<HTMLVideoElement>(null);
  const t = copy[lang];
  useEffect(() => {
    document.documentElement.lang = lang;
    if (lang !== "en") remember(lang);
  }, [lang]);
  function open(movie: boolean) {
    dialog.current!.showModal();
    if (movie) video.current?.play().catch(() => {});
  }
  return (
    <main id="home">
      <header>
        <a href="#home" className="logo">
          <img src="/malus.svg" alt="" />
          <img src="/malus-word.svg" alt="MALUS" />
        </a>
        <nav className={menu ? "visible" : ""}>
          {["home", "experiments", "about", "contact"].map((s, i) => (
            <a
              key={s}
              href={"#" + s}
              onClick={(e) => {
                toggle(false);
                if (i === 2) {
                  e.preventDefault();
                  open(false);
                }
              }}
            >
              {t[i]}
            </a>
          ))}
        </nav>
        <div className="languages">
          {locales.map((l) => (
            <a
              key={l}
              role="button"
              href={urlFor(l)}
              hrefLang={l}
              aria-pressed={lang === l}
              onClick={(e) => {
                remember(l);
                if (l === lang) e.preventDefault();
              }}
              onKeyDown={(e) => {
                if (e.key === " ") {
                  e.preventDefault();
                  e.currentTarget.click();
                }
              }}
            >
              {l.toUpperCase()}
            </a>
          ))}
        </div>
        <button
          className="menu"
          aria-label={t[15]}
          aria-expanded={menu}
          onClick={() => toggle(!menu)}
        >
          {menu ? <X /> : <Menu />}
        </button>
      </header>
      <section className="hero">
        <article>
          <h1>
            {t[4]}
            <br />
            <em>{t[5]}</em>
          </h1>
          <p>{t[6]}</p>
          <div className="actions">
            <a href="/lab.html" onClick={() => remember(lang)}>
              {t[7]} <ArrowRight />
            </a>
            <button onClick={() => open(true)}>
              <Play fill="currentColor" />
              {t[8]}
            </button>
          </div>
          <Install lang={lang} />
        </article>
        <figure>
          <Orbit lang={lang} />
          <figcaption lang="en">One Apple. Infinite Discoveries.</figcaption>
        </figure>
      </section>
      <section id="experiments">
        <div className="title">
          <h2>{t[1]}</h2>
          <button aria-expanded={all} onClick={() => expand(!all)}>
            {t[all ? 10 : 9]} <ArrowUpRight />
          </button>
        </div>
        <div className="cards">
          {[0, 1, 4, 2, 3, 5, 6, 7, 8].slice(0, all ? 9 : 3).map((id) => (
            <a key={id} href={urlFor(lang, id)} onClick={() => remember(lang)}>
              <Scene id={id} />
              <strong>
                {names[lang][id]} <ArrowUpRight />
              </strong>
            </a>
          ))}
        </div>
      </section>
      <section id="contact">
        <img className="avatar" src="/mahammad.jpg" alt="Mahammad Kocharli" />
        <div>
          <small>{t[11]}</small>
          <h3>Mahammad Kocharli</h3>
        </div>
        <div className="profiles">
          <a
            href="https://github.com/Alfredohersac"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub <ArrowUpRight size={17} />
          </a>
          <a
            href="https://www.linkedin.com/in/mahammad-kocharli-3b48572a1"
            target="_blank"
            rel="noopener noreferrer"
          >
            LinkedIn <ArrowUpRight size={17} />
          </a>
          <a href="mailto:malusbyalfredo@gmail.com">
            <Mail size={17} /> {t[3]}
          </a>
        </div>
      </section>
      <footer>
        © {new Date().getFullYear()} MALUS. {t[12]}
      </footer>
      <dialog
        ref={dialog}
        aria-label={t[2]}
        onClose={() => video.current?.pause()}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        <div>
          <button aria-label={t[14]} onClick={() => dialog.current?.close()}>
            <X />
          </button>
          <h2>MALUS</h2>
          <p>{t[13]}</p>
          <video
            controls
            playsInline
            preload="none"
            ref={video}
            src="/malus-demo.mp4"
          />
        </div>
      </dialog>
    </main>
  );
}
if (new URLSearchParams(location.search).has("experiment")) {
  location.replace("/lab.html" + location.search);
} else {
  createRoot(document.getElementById("root")!).render(<Home />);
  if (import.meta.env.PROD && "serviceWorker" in navigator)
    navigator.serviceWorker.register("/sw.js").catch(console.warn);
}
