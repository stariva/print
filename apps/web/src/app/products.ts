import {
  available,
  type Catalog,
  colors,
  type Listing,
  unitPrice,
} from "@acme/catalog";
import { z } from "zod";
import {
  catalogDesign,
  catalogPresets,
  catalogShades,
  products as custom,
  details as describe,
  fonts as faces,
  icons,
  money,
  price,
  palette as shades,
} from "~/features/configurator/pricing";
export const types = [
  "3D-бирка для рукоделия",
  "Табличка для растений",
  "Именное новогоднее украшение",
  "Брелок",
];
export const shapes = [
  "Прямоугольник",
  "Круг",
  "Овал",
  "Облачко",
  "Флажок",
  "Звёздочка",
];
export const fonts = ["Классический", "Современный", "Курсив"];
export { colors };
export const palette = [
  "#829479",
  "#fff9ec",
  "#cf8968",
  "#ae6841",
  "#e6b6af",
  "#beb2d3",
  "#a3c5d2",
  "#373c40",
  "#c89b56",
  "#a3a9ae",
].map((hex, index) => {
  const shade = catalogShades[index];
  return shade === undefined ? hex : (shades[shade]?.[1] ?? hex);
});
export const sizes = [40, 60, 80];
const index = (n: number) => z.number().int().min(0).lt(n);

export { catalogDesign, catalogPresets, money };

const configured = z.object({
  cat: index(custom.length),
  shape: index(6),
  size: index(3),
  mount: index(4),
  material: index(3),
  text: z.string().trim().min(1),
  note: z.string(),
  year: z.boolean(),
  icon: index(icons.length),
  font: index(faces.length),
  bg: index(shades.length),
  fg: index(shades.length),
  frame: z.boolean(),
  extra: index(4),
  gift: z.boolean(),
  png: z.string().regex(/^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/=]+$/),
});
export const item = z
  .object({
    id: z.number().int().nonnegative(),
    size: z.string().min(1).max(30).optional(),
    color: index(colors.length),
    qty: z.number().int().min(1).max(999),
    custom: configured.optional(),
    design: z
      .object({
        shape: index(shapes.length),
        font: index(fonts.length),
        label: z.string().trim().min(1).max(22),
        ink: index(colors.length),
        size: index(sizes.length),
      })
      .optional(),
  })
  .refine((i) => {
    const d = i.custom;
    if (!d) return !i.design || (i.id < types.length && !i.size);
    const p = custom[d.cat]!,
      limit = p.limits[d.size]!;
    return (
      !i.design &&
      !i.size &&
      i.id === d.cat &&
      i.qty >= p.min &&
      d.text.length <= limit &&
      d.note.length <= limit &&
      d.bg !== d.fg &&
      !!p.shapes[d.shape] &&
      !!p.mount[d.mount] &&
      !!p.materials[d.material] &&
      (!d.extra || !!p.extras[d.extra]) &&
      (!d.gift || !!p.option) &&
      (d.cat === 1
        ? (d.shape === 4) === (d.mount === 2)
        : !d.icon && !d.note) &&
      (!d.year || d.cat === 2)
    );
  });
export type Item = z.infer<typeof item>;
export function canOrder(catalog: Catalog, i: Item) {
  return Boolean(i.custom || i.design || available(catalog, i));
}
export function minimum(i: Item) {
  return i.custom ? custom[i.custom.cat]!.min : 1;
}
export function title(i: Item, catalog: Catalog) {
  if (i.custom) return custom[i.custom.cat]!.name + " «" + i.custom.text + "»";
  const d = i.design;
  return d ? types[i.id] + " «" + d.label + "»" : catalog.entries[i.id]?.name;
}
export function details(i: Item) {
  if (i.custom) return describe({ ...i.custom, q: i.qty });
  const d = i.design;
  return [
    colors[i.color],
    ...(i.size ? [i.size] : []),
    ...(d
      ? [shapes[d.shape], fonts[d.font], colors[d.ink], sizes[d.size] + " мм"]
      : []),
  ].join(" · ");
}
export function discount(i: Item) {
  return !i.design ? 0 : i.qty >= 50 ? 20 : i.qty >= 10 ? 10 : 0;
}
function quote(i: Item, previous: Item[], entry?: Listing | null) {
  if (i.custom) {
    const d = i.custom;
    const duplicate =
      custom[d.cat]!.once &&
      previous.some((x) => x.custom?.cat === d.cat && x.custom.gift);
    return price({ ...d, q: i.qty, gift: d.gift && !duplicate });
  }
  if (!i.design) {
    if (!entry?.published) throw new Error("Unavailable product");
    const unit = unitPrice(entry);
    return {
      total: (unit * i.qty) / 100,
      savings: ((entry.price - unit) * i.qty) / 100,
    };
  }
  const base = [90, 150, 240, 180][i.id]! + i.design.size * 40;
  const total = Math.round((base * i.qty * (100 - discount(i))) / 100);
  return { total, savings: base * i.qty - total };
}

export function cost(i: Item, entry?: Listing) {
  return quote(i, [], entry).total;
}

export function subtotal(items: Item[], n: number, catalog: Catalog) {
  const line = items[n]!;
  return quote(line, items.slice(0, n), catalog.entries[line.id]).total;
}
export function cartSummary(items: Item[], catalog: Catalog) {
  let totalCents = 0;
  let savedCents = 0;
  for (const [index, item] of items.entries()) {
    const line = quote(item, items.slice(0, index), catalog.entries[item.id]);
    totalCents += Math.round(line.total * 100);
    savedCents += Math.round(line.savings * 100);
  }
  return { total: totalCents / 100, savings: savedCents / 100 };
}

export function total(items: Item[], catalog: Catalog) {
  return cartSummary(items, catalog).total;
}
