export const palette = [
  ["Молочный", "#F7F4EB"],
  ["Бежевый", "#DCCBB5"],
  ["Шалфейный", "#6B846D"],
  ["Графит", "#2A2D34"],
  ["Шоколадный", "#4E3829"],
  ["Терракота", "#C97A5B"],
  ["Пыльная роза", "#D4A5A5"],
  ["Ночной синий", "#1F304D"],
  ["Золотой шёлк", "#D4AF37"],
  ["Серебро", "#C0C5CE"],
  ["Карамель", "#AE6841"],
];
export const fonts = [
  "Montserrat",
  "Rubik",
  "Playfair Display",
  "Caveat",
  "Pacifico",
];
export const weights = [700, 500, 700, 700, 400];
export const tiers: [number, number][] = [
  [1, 1],
  [10, 0.9],
  [30, 0.85],
  [50, 0.75],
];
export const sizes = ["S", "M", "L"],
  factors = [1, 1.3, 1.6];
export const icons = [
  "Без иконки",
  "Томат",
  "Ягода",
  "Цветок",
  "Росток",
  "Перчик",
];
export const year = "2027";
const matte = "PLA Матовый",
  silk = "PLA Шёлк";
type Product = {
  name: string;
  sample: string;
  field: string;
  base: number;
  min: number;
  quick: number[];
  shapes: string[];
  mm: number[][];
  limits: number[];
  labels?: string[];
  mount: string[];
  materials: [string, number][];
  extras: string[];
  extra: number;
  option: string;
  fee: number;
  once: boolean;
};
export const products: Product[] = [
  {
    name: "3D-бирки",
    sample: "Handmade",
    field: "Текст на бирке",
    base: 45,
    min: 5,
    quick: [5, 10, 20, 30, 50],
    shapes: [
      "Прямоугольник",
      "Скруглённый прямоугольник",
      "Овал",
      "Круг",
      "Флажок",
      "Сердечко",
    ],
    mm: [
      [30, 12, 25],
      [45, 15, 35],
      [55, 20, 45],
    ],
    limits: [10, 15, 18],
    mount: [
      "2 отверстия по бокам",
      "4 отверстия по углам",
      "1 отверстие слева",
      "Без отверстий",
    ],
    materials: [
      [matte, 0],
      [silk, 15],
      ["PLA Под дерево", 20],
    ],
    extras: [
      "Без винтов",
      "Кобурные винты · золото",
      "Кобурные винты · серебро",
      "Кобурные винты · бронза",
    ],
    extra: 25,
    option: "Подарочный мешочек",
    fee: 60,
    once: true,
  },
  {
    name: "Таблички для сада",
    sample: "Базилик",
    field: "Название сорта",
    base: 90,
    min: 1,
    quick: [1, 5, 10, 30, 50],
    shapes: [
      "Прямоугольник на ножке",
      "Облачко на ножке",
      "Листик на ножке",
      "Стрелка",
      "Подвесная на ветку",
    ],
    mm: [[100], [160], [240]],
    limits: [14, 20, 25],
    labels: ["Мини для горшков", "Стандарт для грядок", "Макси для кустов"],
    mount: [
      "Одинарная ножка",
      "Двойная ножка (усиленная)",
      "Отверстие под бечёвку",
    ],
    materials: [["PETG · устойчивый к УФ и дождю", 0]],
    extras: [],
    extra: 0,
    option: "",
    fee: 0,
    once: false,
  },
  {
    name: "Новогодние игрушки",
    sample: "Алиса",
    field: "Имя или слово",
    base: 250,
    min: 1,
    quick: [1, 5, 10, 30, 50],
    shapes: ["Шар", "Звезда", "Ёлочка", "Снежинка", "Рукавичка", "Домик"],
    mm: [[70], [90], [110]],
    limits: [10, 14, 18],
    mount: ["Петелька сверху"],
    materials: [
      [matte, 0],
      [silk, 40],
      ["PLA Глиттер с блёстками", 50],
    ],
    extras: ["Без ленты и шнура", "Атласная лента", "Джутовый шнур"],
    extra: 20,
    option: "Подарочная коробочка",
    fee: 80,
    once: false,
  },
];
export function initial(cat: number) {
  const p = products[cat]!;
  return {
    cat,
    shape: cat ? 0 : 1,
    size: cat ? 0 : 1,
    mount: 0,
    material: 0,
    text: p.sample,
    note: "",
    year: false,
    icon: 0,
    font: 4,
    bg: cat === 1 ? 2 : cat === 2 ? 5 : 0,
    fg: cat ? 0 : 2,
    frame: true,
    extra: 0,
    gift: false,
    q: p.min,
  };
}
export type Design = ReturnType<typeof initial>;
// Catalog and designer use separate, persisted color indices.
export const catalogShades: Partial<Record<number, number>> = {
  0: 2, // Шалфей
  1: 0, // Молочный
  2: 5, // Терракота
  3: 10, // Карамель
  7: 3, // Графит
};

export const catalogPresets = {
  0: {
    cat: 0,
    shape: 1,
    text: "Handmade",
    icon: 0,
    font: 4,
    colors: [3, 0, 1],
  },
  2: { cat: 1, shape: 0, text: "Мята", icon: 4, font: 2, colors: [0, 2, 7] },
};

export function catalogDesign(id: number, color: number): Design | undefined {
  if (id !== 0 && id !== 2) return;
  const { cat, shape, text, icon, font, colors } = catalogPresets[id];
  const bg = catalogShades[color];
  if (bg === undefined || !colors.includes(color)) return;
  return {
    ...initial(cat),
    shape,
    text,
    icon,
    font,
    bg,
    fg: bg === 0 ? 3 : 0,
    frame: false,
  };
}

export type Item = Design & { png: string };
export function dimension(d: Design, i = d.size) {
  const [w, h, r] = products[d.cat]!.mm[i]!;
  return d.cat
    ? w! / 10 + " см"
    : d.shape === 5
      ? r + " × " + r + " мм"
      : d.shape === 3
        ? "Ø " + r + " мм"
        : w + " × " + h + " мм";
}
export function price(d: Design) {
  const p = products[d.cat]!,
    k = tiers.filter(([n]) => n <= d.q).at(-1)![1];
  const unit =
    p.base * factors[d.size]! +
    p.materials[d.material]![1] +
    (d.extra ? p.extra : 0) +
    (d.gift && !p.once ? p.fee : 0);
  const orderFee = d.gift && p.once ? p.fee : 0;
  const totalCents = Math.round((unit * d.q * k + orderFee) * 100);
  return {
    unit,
    discountedUnit: unit * k,
    orderFee,
    savings: (Math.round((unit * d.q + orderFee) * 100) - totalCents) / 100,
    discount: Math.round((1 - k) * 100),
    next: tiers.find(([n]) => n > d.q),
    total: totalCents / 100,
  };
}
export function details(d: Design) {
  const p = products[d.cat]!;
  return [
    p.shapes[d.shape],
    sizes[d.size] + " (" + dimension(d) + ")",
    p.mount[d.mount],
    p.materials[d.material]![0],
    "«" + d.text + "»",
    d.note,
    d.year && year,
    d.cat === 1 && icons[d.icon],
    fonts[d.font],
    "Основа — " + palette[d.bg]![0],
    "Текст — " + palette[d.fg]![0],
    d.frame ? "С рамкой" : "Без рамки",
    p.extras[d.extra],
    d.gift && p.option,
  ]
    .filter(Boolean)
    .join(" · ");
}
export const money = (n: number) =>
  n.toLocaleString("ru-RU", { maximumFractionDigits: 2 }) + " ₽";

export function lineTotal(items: Item[], i: number) {
  const item = items[i]!,
    p = products[item.cat]!;
  const duplicate =
    p.once &&
    item.gift &&
    items.slice(0, i).some((other) => other.cat === item.cat && other.gift);
  return price(duplicate ? { ...item, gift: false } : item).total;
}
