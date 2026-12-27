export const locales = ["en", "az", "ru"] as const;
export type Language = (typeof locales)[number];
export const slugs = [
  "free-fall",
  "projectile-motion",
  "collision",
  "incline",
  "pendulum",
  "spring",
  "thermal",
  "buoyancy",
  "fracture",
];
export const names = {
  en: [
    "Free fall",
    "Projectile motion",
    "Collision",
    "Incline",
    "Pendulum",
    "Spring",
    "Thermal",
    "Buoyancy",
    "Fracture",
  ],
  az: [
    "Sərbəst düşmə",
    "Atış hərəkəti",
    "Toqquşma",
    "Maili səth",
    "Rəqqas",
    "Yay",
    "İstilik",
    "Üzmə",
    "Sınma",
  ],
  ru: [
    "Падение",
    "Полёт тела",
    "Столкновение",
    "Наклон",
    "Маятник",
    "Пружина",
    "Тепло",
    "Плавучесть",
    "Разрушение",
  ],
};
export function urlFor(lang: Language, id = -1) {
  const base = lang === "en" ? "/" : "/" + lang + "/";
  return id < 0 ? base : base + slugs[id] + "/";
}
export function route(path: string) {
  const parts = path.split("/").filter(Boolean);
  const lang = locales.find((l) => l === parts[0]) ?? "en";
  const id = slugs.indexOf(parts.at(-1) ?? "");
  return { lang, id };
}
export const pageTitles = {
  en: "Interactive 3D Physics Laboratory",
  az: "İnteraktiv 3D fizika laboratoriyası",
  ru: "Виртуальная лаборатория физики в 3D",
};
export function pageTitle(lang: Language, id = -1) {
  return id < 0
    ? "MALUS Lab — " + pageTitles[lang]
    : names[lang][id] + " — " + pageTitles[lang] + " | MALUS Lab";
}

export const labSummary = {
  en: "MALUS Lab is a 3D physics lab in your browser. Run nine experiments and compare live graphs.",
  az: "MALUS Lab brauzerdə işləyən 3D fizika laboratoriyasıdır. Doqquz təcrübəni sına və canlı qrafikləri müqayisə et.",
  ru: "MALUS Lab — виртуальная 3D-лаборатория физики. Проведи девять опытов в браузере и сравни графики.",
};
