import { reference } from "./reference";
import { useLocale, type Locale, translate } from "./i18n";

export type Turn = {
  question: string;
  answer: string;
  lang: Locale;
  exercise?: number;
};
// Small sets for checking enumeration requests that have verifiable members.
const vocabulary: [RegExp, Record<Locale, string[]>][] = [
  [
    /rəng|renk|color|colour|цвет/u,
    {
      az: [
        "qırmızı",
        "mavi",
        "sarı",
        "yaşıl",
        "ağ",
        "qara",
        "bənövşəyi",
        "narıncı",
      ],
      tr: [
        "kırmızı",
        "mavi",
        "sarı",
        "yeşil",
        "beyaz",
        "siyah",
        "mor",
        "turuncu",
      ],
      en: [
        "red",
        "blue",
        "yellow",
        "green",
        "white",
        "black",
        "purple",
        "orange",
      ],
      ru: [
        "красный",
        "синий",
        "жёлтый",
        "зелёный",
        "белый",
        "чёрный",
        "фиолетовый",
        "оранжевый",
      ],
    },
  ],
  [
    /planet|планет|gezegen/u,
    {
      az: [
        "Merkuri",
        "Venera",
        "Yer",
        "Mars",
        "Yupiter",
        "Saturn",
        "Uran",
        "Neptun",
      ],
      tr: [
        "Merkür",
        "Venüs",
        "Dünya",
        "Mars",
        "Jüpiter",
        "Satürn",
        "Uranüs",
        "Neptün",
      ],
      en: [
        "Mercury",
        "Venus",
        "Earth",
        "Mars",
        "Jupiter",
        "Saturn",
        "Uranus",
        "Neptune",
      ],
      ru: [
        "Меркурий",
        "Венера",
        "Земля",
        "Марс",
        "Юпитер",
        "Сатурн",
        "Уран",
        "Нептун",
      ],
    },
  ],
  [
    /metal|металл/u,
    {
      az: [
        "dəmir",
        "mis",
        "alüminium",
        "qızıl",
        "gümüş",
        "sink",
        "nikel",
        "titan",
      ],
      tr: [
        "demir",
        "bakır",
        "alüminyum",
        "altın",
        "gümüş",
        "çinko",
        "nikel",
        "titanyum",
      ],
      en: [
        "iron",
        "copper",
        "aluminium",
        "gold",
        "silver",
        "zinc",
        "nickel",
        "titanium",
      ],
      ru: [
        "железо",
        "медь",
        "алюминий",
        "золото",
        "серебро",
        "цинк",
        "никель",
        "титан",
      ],
    },
  ],
];
export function checkList(question: string, lang: Locale, answer: string) {
  const q = question.toLowerCase().replaceAll("i̇", "i");
  if (
    !/adını|sadala|say\b|adı|söyle|назови|перечисли|name |list |give me/.test(
      q,
    ) ||
    /niyə|why |why\?|почему|neden|explain|izah|açıkla|объясн/.test(q)
  )
    return answer;
  const set = vocabulary.find(([pattern]) => pattern.test(q))?.[1][lang];
  const number =
    q
      .split(/[^\p{L}\d]+/u)
      .map(
        (w) =>
          [
            "iki iki two два две",
            "üç üç three три",
            "dörd dört four четыре",
            "beş beş five пять",
          ].findIndex((row) => row.split(" ").includes(w)) + 2,
      )
      .find((n) => n > 1) ?? Number(q.match(/\b[2-8]\b/)?.[0]);
  if (!set || !number) return answer;
  const norm = (s: string) => s.toLowerCase().replaceAll("ё", "е");
  const words = norm(answer).split(/[^\p{L}]+/u);
  const valid = set.filter((name) => words.includes(norm(name)));
  const names = [...new Set([...valid, ...set])].slice(0, number);
  return (
    { az: "Məsələn, ", tr: "Örneğin, ", ru: "Например, ", en: "For example, " }[
      lang
    ] +
    names.slice(0, -1).join(", ") +
    { az: " və ", tr: " ve ", ru: " и ", en: " and " }[lang] +
    names.at(-1) +
    "."
  );
}
export function practice(question: string, history: Turn[], lang: Locale) {
  const s = question.trim().toLowerCase();
  const last = history.at(-1);
  const request =
    /sual ver|sual soruş|soru sor|задай.{0,30}вопрос|ask.{0,30}question|quiz me|məni yoxla|beni sına/.test(
      s,
    );
  const again =
    last?.exercise !== undefined &&
    /^(yenə|bir də|başqa|ещё|еще|again|another|bir daha|başka)/.test(s);
  if (!request && !again && last?.exercise === undefined) return;
  const num =
    request || again
      ? history.filter((t) => t.exercise !== undefined).length
      : last!.exercise!;
  const speed = 3 + (num % 5),
    mass = 2 + 2 * (num % 3),
    energy = (mass * speed ** 2) / 2;
  if (request || again)
    return {
      exercise: num,
      answer: {
        az: `Kütləsi ${mass} kq olan top ${speed} m/s sürətlə hərəkət edir. Topun kinetik enerjisi nə qədərdir?`,
        tr: `Kütlesi ${mass} kg olan bir top ${speed} m/s hızla hareket ediyor. Kinetik enerjisi kaç joule?`,
        ru: `Мяч массой ${mass} кг движется со скоростью ${speed} м/с. Чему равна его кинетическая энергия в джоулях?`,
        en: `A ${mass} kg ball moves at ${speed} m/s. What is its kinetic energy in joules?`,
      }[lang],
    };
  const guess = s.match(/^(\d+(?:[.,]\d+)?)\s*(?:j|дж|coul|joules?)?[.!]?$/);
  if (
    !guess &&
    !/cavab|həll|answer|solution|ответ|решение|yanıt|cevap|çözüm/.test(s)
  )
    return;
  const feedback = !guess
    ? ""
    : Number(guess[1].replace(",", ".")) === energy
      ? { az: "Düzdür!", tr: "Doğru!", ru: "Верно!", en: "Correct!" }[lang]
      : {
          az: "Sürətin kvadratına diqqət et.",
          tr: "Hızın karesine dikkat et.",
          ru: "Обрати внимание на квадрат скорости.",
          en: "Remember to square the speed.",
        }[lang];
  return {
    answer:
      feedback +
      " Eₖ = mv²/2 = " +
      mass +
      " × " +
      speed +
      "² / 2 = " +
      energy +
      " J",
    exercise: undefined,
  };
}
const instructions = {
  az: "You are Newton, a friendly physics tutor. Give one short answer in Azerbaijani (Azərbaycan dili).",
  tr: "Sen fizik öğretmeni Newton'sun. Sorunun dili ne olursa olsun yalnızca Türkçe yanıt ver. İki kısa cümle kullan.",
  ru: "Ты Ньютон, преподаватель физики. Отвечай только на русском языке независимо от языка вопроса. Используй два коротких предложения.",
  en: "You are Newton, a physics teacher. Reply only in English, regardless of the question's language. Use two short sentences.",
};
export function languagePrompt(lang: Locale = useLocale.getState()) {
  return instructions[lang];
}
export function matchesLanguage(text: string, lang: Locale) {
  const s = text.toLowerCase().replaceAll("i̇", "i");
  const letters = s.match(/\p{L}/gu)?.length ?? 0;
  if (!letters) return false;
  const cyr = s.match(/\p{Script=Cyrillic}/gu)?.length ?? 0;
  if (lang === "ru") return cyr > letters * 0.65;
  if ((s.match(/\p{Script=Latin}/gu)?.length ?? 0) < letters * 0.85)
    return false;
  const words = s.split(/[^\p{L}]+/u);
  const has = (p: string) =>
    p.split(" ").filter((w) => words.includes(w)).length;
  const english = has(
    "the is are it a an of in for that and to as because this when can you on from by with will not which how what your",
  );
  const az =
    has(
      "və ilə üçün ki daha bu deyil çox nə kimi olur edir olan zaman bir görə necə salam sual",
    ) + (s.includes("ə") ? 3 : 0);
  const tr =
    has(
      "kırmızı mavi yeşil sarı renk ve için bu bir daha gibi çok nasıl ile olan zaman göre merhaba olarak eder değil olur çünkü veya da ne neden hareket",
    ) +
    (/lar[ı]?dır|dir\b|yor\b|mek\b|mak\b|ınız|siniz|sınız|dır\b|dur\b|tür\b|tir\b/.test(
      s,
    )
      ? 1
      : 0);
  if (lang === "en") return !/[əşığçöü]/.test(s) && english >= Math.max(az, tr);
  if (english > Math.max(az, tr)) return false;
  if (lang === "az")
    return s.includes("ə") || az > tr || (!tr && /[şığçöü]/.test(s));
  return !s.includes("ə") && (tr > 0 || /[şığçöü]/.test(s));
}
export const example: Record<Locale, string> = {
  az: "Marsda 2 kq polad topu 50 m hündürlükdən burax",
  tr: "Mars'ta 2 kg çelik topu 50 m yükseklikten bırak",
  ru: "Сбрось стальной шар массой 2 кг с высоты 50 м на Марсе",
  en: "Drop a 2 kg steel ball from 50 m on Mars",
};

export function cleanReply(text: string, lang: Locale) {
  const s = text
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .split(/<\||<think>|<\/think>/)[0]
    .trim();
  if (
    /respond briefly|cavabı azərbaycan dilində yaz|sual hansı dildə|türkçe yanıtla|ответь по-русски|answer in english|reply only in/i.test(
      s,
    )
  )
    return "";
  if (!s || !matchesLanguage(s, lang) || /(.{8,}?)(?:[, ]+\1){2}/iu.test(s))
    return "";
  const complete = s.match(/^.*[!?。.]($|\s)/su)?.[0].trim();
  return complete || s;
}
export function quickReply(q: string, history: Turn[], lang: Locale) {
  const s = q
    .trim()
    .toLowerCase()
    .replace(/[?!.,]+$/g, "")
    .trim();
  const last = history.at(-1);
  const ref = reference(q, history, lang);
  if (ref) return ref;
  if (
    /^(özünü( bir cümlə ilə)? təqdim et|sən kimsən|who are you|introduce yourself|кто ты|представься|sen kimsin|(kısaca )?kendini tanıt(ır mısın)?)$/.test(
      s,
    )
  )
    return {
      az: "Mən Nyutonam, MALUS laboratoriyasında təcrübələr qurmağa və nəticələri anlamağa kömək edirəm.",
      tr: "Ben Newton. MALUS laboratuvarında deney kurmana ve sonuçları yorumlamana yardımcı olurum.",
      ru: "Я Ньютон. Помогаю ставить опыты в лаборатории MALUS и разбираться в результатах.",
      en: "I’m Newton. I help you set up experiments in MALUS and understand the results.",
    }[lang];
  if (/^(salam[, ]+)?necəsən$|^how are you$|^nasılsın$|^как дела$/.test(s))
    return {
      az: "Sağ ol, söhbətə hazıram! Sən necəsən?",
      tr: "Teşekkürler, konuşmaya hazırım! Sen nasılsın?",
      ru: "Спасибо, я готов к разговору! Как у тебя дела?",
      en: "Thanks for asking! I’m ready to chat. How are you?",
    }[lang];
  if (
    /^(hi|hello|hey|salam|merhaba|selam|привет|здравствуйте|salam newton|hello newton|привет ньютон|merhaba newton)$/.test(
      s,
    )
  )
    return {
      az: "Salam! Mən Nyutonam. Bu gün hansı hadisəni araşdıraq?",
      tr: "Merhaba! Ben Newton. Bugün hangi olayı inceleyelim?",
      ru: "Привет! Я Ньютон. Какое явление изучим сегодня?",
      en: "Hello! I’m Newton. What would you like to explore today?",
    }[lang];
  if (/^(thanks|thank you|sağ ol|təşəkkürlər|teşekkürler|спасибо)$/.test(s))
    return {
      az: "Buyur! Başqa sualın varsa, dinləyirəm.",
      tr: "Rica ederim! Başka neyi merak ediyorsun?",
      ru: "Пожалуйста! Что ещё тебя интересует?",
      en: "You’re welcome! What else would you like to know?",
    }[lang];
  if (
    /^(what was my (last |previous )?question|əvvəl nə soruşdum|son sualım nə idi|az önce ne sordum|что я спросил|какой был мой вопрос)$/.test(
      s,
    ) &&
    last
  )
    return (
      {
        az: "Son sualın belə idi",
        tr: "Son sorun şuydu",
        ru: "Твой последний вопрос",
        en: "Your last question was",
      }[lang] +
      " — «" +
      last.question +
      "»"
    );
  return "";
}
