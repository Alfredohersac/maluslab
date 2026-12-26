import type { Locale } from "./i18n";
import type { Turn } from "./dialogue";
// A compact reference for common definitions and follow-up examples.
// Match short, standalone questions only. Keep compound questions with the model.
type Entry = [RegExp, Record<Locale, [string, string]>];
const topics: Entry[] = [
  [
    /^(what (is physics|does physics study)|fizika (nədir|nəyi öyrənir)|fizik (nedir|neyi inceler)|что (такое физика|изучает физика))[?.!]*$/u,
    {
      az: [
        "Fizika maddəni, enerjini və onların qarşılıqlı təsirini öyrənir. Cismin necə hərəkət etdiyini, işığın necə yayıldığını və istiliyin necə ötürüldüyünü araşdırır.",
        "Topu yuxarı atanda sürəti azalır, sonra top aşağı düşür. Fizika bu hərəkəti cazibə qüvvəsi ilə izah edir.",
      ],
      tr: [
        "Fizik maddeyi, enerjiyi ve bunların etkileşimlerini inceler. Hareket, ışık ve ısı bu alanın konuları arasındadır.",
        "Yukarı attığın top önce yavaşlar, sonra yere düşer. Fizik bu hareketi yerçekimiyle açıklar.",
      ],
      ru: [
        "Физика изучает материю, энергию и их взаимодействия. Она объясняет движение тел, распространение света и передачу тепла.",
        "Подброшенный мяч замедляется, а затем падает. Физика объясняет это движение действием силы тяжести.",
      ],
      en: [
        "Physics studies matter, energy and their interactions. It explains motion, the propagation of light and heat transfer.",
        "A ball thrown upward slows down and falls back. Physics explains this motion through gravity.",
      ],
    },
  ],
  [
    /günəş|güneş|\bsun\b|солнц/u,
    {
      az: [
        "Günəş bizə ən yaxın ulduzdur. Onun nüvəsində hidrogen nüvələri birləşib helium əmələ gətirir və enerji ayrılır.",
        "Günəşdən gələn işıq təxminən səkkiz dəqiqəyə Yerə çatır. Üzündə hiss etdiyin istilik həmin enerjinin bir hissəsidir.",
      ],
      tr: [
        "Güneş bize en yakın yıldızdır. Merkezinde hidrojen çekirdekleri birleşerek helyum oluşturur ve enerji açığa çıkar.",
        "Güneş ışığı Dünya’ya yaklaşık sekiz dakikada ulaşır. Yüzünde hissettiğin sıcaklık bu enerjiden gelir.",
      ],
      ru: [
        "Солнце — ближайшая к нам звезда. В его ядре водород превращается в гелий в ходе термоядерных реакций, при этом выделяется энергия.",
        "Солнечный свет доходит до Земли примерно за восемь минут. Часть его энергии мы ощущаем как тепло.",
      ],
      en: [
        "The Sun is our nearest star. In its core, hydrogen nuclei fuse to form helium and release energy.",
        "Sunlight reaches Earth in about eight minutes. The warmth you feel on your face comes from that energy.",
      ],
    },
  ],
  [
    /maqnit|mıknatıs|\bmagnet\b|магнит/u,
    {
      az: [
        "Maqnit ətrafında maqnit sahəsi yaradan cisimdir. İki maqnitin eyni qütbləri bir-birini itələyir, əks qütbləri isə cəzb edir.",
        "Kompasın əqrəbi kiçik maqnitdir. O, Yerin maqnit sahəsinin istiqaməti boyunca yönəlir.",
      ],
      tr: [
        "Mıknatıs, çevresinde manyetik alan oluşturan bir cisimdir. İki mıknatısın aynı kutupları birbirini iter, zıt kutupları çeker.",
        "Pusula iğnesi küçük bir mıknatıstır. Dünya’nın manyetik alanına göre yönelir.",
      ],
      ru: [
        "Магнит — тело, создающее магнитное поле. Одноимённые полюса двух магнитов отталкиваются, а разноимённые притягиваются.",
        "Стрелка компаса — маленький магнит. Она ориентируется вдоль магнитного поля Земли.",
      ],
      en: [
        "A magnet produces a magnetic field. Like poles of two magnets repel each other, while opposite poles attract.",
        "A compass needle is a small magnet. It turns to align with Earth’s magnetic field.",
      ],
    },
  ],
  [
    /sürtünmə|sürtünme|friction|трени/u,
    {
      az: [
        "Sürtünmə təmasda olan səthlərin bir-birinə nəzərən sürüşməsinə və ya sürüşmə meylinə qarşı yönələn qüvvədir.",
        "Kitabı masada itələyib buraxanda sürtünmə onu yavaşıdır. Hamar buzda eyni kitab daha uzağa gedər.",
      ],
      tr: [
        "Sürtünme, temas eden yüzeylerin birbirine göre kaymasına veya kayma eğilimine karşı koyan kuvvettir.",
        "Masada ittiğin kitap sürtünme yüzünden yavaşlar. Buz üzerinde daha uzağa kayar.",
      ],
      ru: [
        "Сила трения препятствует скольжению соприкасающихся поверхностей или попытке их сдвинуть.",
        "Толкни книгу по столу. Трение замедлит её, а на гладком льду она проедет дальше.",
      ],
      en: [
        "Friction opposes sliding or the tendency to slide between surfaces in contact.",
        "Push a book across a table and friction slows it down. On smooth ice it would slide farther.",
      ],
    },
  ],
  [
    /gravity|cazibə|yerçekimi|yer çekimi|kütleçekim|гравитац|тяготен/u,
    {
      az: [
        "Cazibə kütləsi olan cisimlərin bir-birini cəzb etməsidir. Yer səthinin yaxınlığında sərbəst düşmə təcili təxminən 9,81 m/s²-dir.",
        "Yer almanı özünə çəkir, alma da Yeri eyni böyüklükdə qüvvə ilə çəkir. Yerin kütləsi çox böyük olduğuna görə onun təcili hiss olunmur.",
      ],
      tr: [
        "Kütleçekim, kütlesi olan cisimlerin birbirini çekmesidir. Dünya yüzeyine yakın serbest düşme ivmesi yaklaşık 9,81 m/s² olur.",
        "Dünya elmayı çekerken elma da Dünya’yı aynı büyüklükte bir kuvvetle çeker. Dünya çok büyük olduğu için ivmesi fark edilmez.",
      ],
      ru: [
        "Гравитация — взаимное притяжение тел с массой. У поверхности Земли ускорение свободного падения составляет около 9,81 м/с².",
        "Земля притягивает яблоко, а яблоко с такой же силой притягивает Землю. Из-за огромной массы Земли её ускорение незаметно.",
      ],
      en: [
        "Gravity is the mutual attraction of masses. Near Earth’s surface free-fall acceleration is about 9.81 m/s².",
        "Earth pulls on an apple and the apple pulls back with equal force. Earth’s enormous mass makes its acceleration tiny.",
      ],
    },
  ],
  [
    /enerji|energy|энерги/u,
    {
      az: [
        "Hərəkət edən cismin kinetik enerjisi Eₖ = mv²/2 düsturu ilə hesablanır. Yer səthinin yaxınlığında hündürlükdən asılı potensial enerji Eₚ = mgh olur.",
        "Kütləsi 2 kq olan top 3 m/s sürətlə gedirsə, kinetik enerjisi 9 J olur. Sürət iki dəfə artanda enerji 36 J olur.",
      ],
      tr: [
        "Hareket eden cismin kinetik enerjisi Eₖ = mv²/2 ile hesaplanır. Dünya yüzeyine yakın yerçekimi potansiyel enerjisi Eₚ = mgh olur.",
        "2 kg kütleli bir top 3 m/s hızla giderken kinetik enerjisi 9 J olur. Hızı iki katına çıkınca enerji 36 J olur.",
      ],
      ru: [
        "Кинетическая энергия движения равна Eₖ = mv²/2. Потенциальная энергия вблизи поверхности Земли равна Eₚ = mgh.",
        "Мяч массой 2 кг при скорости 3 м/с имеет кинетическую энергию 9 Дж. При удвоении скорости она вырастает до 36 Дж.",
      ],
      en: [
        "A moving body has kinetic energy Eₖ = mv²/2. Its gravitational potential energy near Earth’s surface is Eₚ = mgh relative to a chosen level.",
        "A 2 kg ball moving at 3 m/s has 9 J of kinetic energy. Doubling its speed raises that to 36 J.",
      ],
    },
  ],
  [
    /inertia|ətalət|eylemsizlik|инерци/u,
    {
      az: [
        "Ətalət cismin sükunətini və ya düzxətli bərabərsürətli hərəkətini saxlamaq xüsusiyyətidir. Sürəti dəyişmək üçün nəticə qüvvəsi lazımdır.",
        "Avtobus qəfil dayananda bədənin əvvəlki sürətlə irəli hərəkət etməyə davam edir. Təhlükəsizlik kəməri səni yavaşıdır.",
      ],
      tr: [
        "Eylemsizlik, bir cismin durgunluğunu veya sabit hızla doğrusal hareketini koruma eğilimidir. Hızını değiştirmek için net kuvvet gerekir.",
        "Otobüs aniden durduğunda vücudun ileri doğru hareketini sürdürür. Emniyet kemeri seni yavaşlatır.",
      ],
      ru: [
        "Инерция — свойство тела сохранять покой или равномерное прямолинейное движение при нулевой сумме сил.",
        "Когда автобус резко тормозит, тело продолжает двигаться вперёд. Ремень безопасности замедляет его.",
      ],
      en: [
        "Inertia is the tendency of a body to remain at rest or keep moving at constant velocity unless a net force acts on it.",
        "When a bus brakes suddenly, your body keeps moving forward until a force such as the seat belt slows it down.",
      ],
    },
  ],
  [
    /buz.*üz|buz.*yüz|ice.*float|л[её]д.*(плава|тонет)/u,
    {
      az: [
        "Buzun sıxlığı maye suyun sıxlığından azdır. Buz tam batmamış suyun qaldırıcı qüvvəsi onun ağırlığını tarazlayır.",
        "Bir stəkan suda buz parçasının təxminən onda doqquzu suyun altında qalır.",
      ],
      tr: [
        "Buzun yoğunluğu sıvı suyunkinden azdır. Buz tamamen batmadan suyun kaldırma kuvveti ağırlığını dengeler.",
        "Bir bardak suda buz parçasının yaklaşık onda dokuzu suyun altında kalır.",
      ],
      ru: [
        "Плотность льда меньше плотности жидкой воды. Выталкивающая сила уравновешивает вес льда до полного погружения.",
        "В стакане воды около девяти десятых объёма кубика льда окажется под водой.",
      ],
      en: [
        "Ice is less dense than liquid water. Buoyancy balances its weight before it is fully submerged.",
        "About nine tenths of a floating ice cube’s volume sits below the surface of fresh water.",
      ],
    },
  ],
  [
    /göy.*mavi|səma.*mavi|gök.*mavi|sky.*blue|небо.*(син|голуб)/u,
    {
      az: [
        "Günəş işığı atmosferdən keçəndə hava molekulları qısa dalğalı mavi işığı qırmızı işıqdan daha güclü səpir. Buna görə göy bizə mavi görünür.",
        "Gün batanda işıq atmosferdə daha uzun yol keçir. Mavi işığın çoxu səpildiyindən Günəş qırmızımtıl görünür.",
      ],
      tr: [
        "Havadaki moleküller kısa dalga boylu mavi ışığı kırmızı ışıktan daha fazla saçar. Bu yüzden gökyüzü mavi görünür.",
        "Gün batımında ışık atmosferde daha uzun yol alır. Mavi ışığın çoğu saçıldığı için Güneş kızıl görünür.",
      ],
      ru: [
        "Молекулы воздуха сильнее рассеивают коротковолновый синий свет, чем красный. Поэтому небо кажется голубым.",
        "На закате свет проходит больший путь в атмосфере. Синий свет рассеивается, и Солнце выглядит красноватым.",
      ],
      en: [
        "Air molecules scatter short wavelengths of sunlight more strongly than long wavelengths. That scattered blue light reaches us from across the sky.",
        "At sunset, sunlight travels farther through air. Much of the blue light scatters away, leaving a reddish sun.",
      ],
    },
  ],
];
function topic(q: string) {
  const s = q.toLowerCase();
  return topics.find(([pattern]) => pattern.test(s));
}
export function reference(q: string, history: Turn[], lang: Locale) {
  const s = q.toLowerCase().trim();
  if (topics[0][0].test(s)) return topics[0][1][lang][0];
  const follow =
    /^(məsələn|misal|nümunə|bir misal|bir nümunə|örnek|bir örnek|mesela|приведи пример|пример|например|give (me )?an example|example|for example|can you give (me )?an example)/u.test(
      s,
    );
  if (follow && !topic(q)) {
    const previous = history
      .slice()
      .reverse()
      .find((t) => topic(t.question));
    if (previous) return topic(previous.question)?.[1][lang][1] ?? "";
  }
  if (
    s.length > 65 ||
    /\d|\b(my|this|here|when|calculate|compare)\b|bizim|təcrübə|burada|deney|этот|опыт|hesabla/.test(
      s,
    )
  )
    return "";
  if (
    !follow &&
    !/what (is|are)|define |nədir|nedir|что такое|что значит|sky.*blue|gö[y k].*mavi|səma.*mavi|небо.*(син|голуб)|ice.*float|buz.*[üy]z|buz.*yüz|л[её]д.*(плава|тонет)/.test(
      s,
    )
  )
    return "";
  return topic(q)?.[1][lang][follow ? 1 : 0] ?? "";
}
