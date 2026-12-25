import { PNG } from "pngjs";
import { z } from "zod";
import {
  details,
  fonts,
  icons,
  lineTotal,
  money,
  palette,
  price,
  products,
} from "../config/pricingConfig.ts";
import { notifyOrder } from "./notify.ts";

const index = (length: number) => z.number().int().min(0).lt(length);
const item = z
  .object({
    cat: index(products.length),
    shape: z.number().int().nonnegative(),
    size: z.number().int().nonnegative(),
    mount: z.number().int().nonnegative(),
    material: z.number().int().nonnegative(),
    text: z.string().refine((text) => !!text.trim()),
    note: z.string(),
    year: z.boolean(),
    icon: index(icons.length),
    font: index(fonts.length),
    bg: index(palette.length),
    fg: index(palette.length),
    frame: z.boolean(),
    extra: z.number().int().nonnegative(),
    gift: z.boolean(),
    q: z.number().int().min(1).max(999),
    png: z.string(),
  })
  .refine((d) => {
    const p = products[d.cat];
    if (!p) return false;
    const limit = p.limits[d.size];
    return (
      limit !== undefined &&
      d.shape < p.shapes.length &&
      d.mount < p.mount.length &&
      d.material < p.materials.length &&
      d.q >= p.min &&
      d.text.length <= limit &&
      d.note.length <= limit &&
      d.bg !== d.fg &&
      d.extra < Math.max(1, p.extras.length) &&
      (!d.gift || !!p.option) &&
      (d.cat === 1
        ? (d.shape === 4) === (d.mount === 2)
        : !d.icon && !d.note) &&
      (!d.year || d.cat === 2)
    );
  });
const schema = z
  .object({
    items: z.array(item).min(1).max(200),
    name: z.string().refine((text) => !!text.trim()),
    contact: z.string().refine((text) => !!text.trim()),
    delivery: z.string(),
    comment: z.string(),
  })
  .refine(
    ({ name, contact, delivery, comment }) =>
      name.length + contact.length + delivery.length + comment.length <= 1000,
  );
const PNG_PREFIX = "data:image/png;base64,";

function validatePng(image: string) {
  if (!image.startsWith(PNG_PREFIX)) throw new Error("Invalid PNG");
  const encoded = image.slice(PNG_PREFIX.length);
  const bytes = Buffer.from(encoded, "base64");
  if (
    bytes.length < 33 ||
    bytes.toString("base64") !== encoded ||
    bytes.readUInt32BE(8) !== 13 ||
    bytes.toString("ascii", 12, 16) !== "IHDR" ||
    !bytes.readUInt32BE(16) ||
    !bytes.readUInt32BE(20) ||
    bytes.readUInt32BE(16) * bytes.readUInt32BE(20) > 4_000_000
  ) {
    throw new Error("Invalid PNG");
  }
  const { data } = PNG.sync.read(bytes, { checkCRC: true });
  if (!data.length) throw new Error("Empty PNG");
}

export async function submit(input: unknown) {
  // Bound the array before Zod visits individual entries.
  if (
    input &&
    typeof input === "object" &&
    "items" in input &&
    Array.isArray(input.items) &&
    input.items.length > 200
  )
    throw new Error("Too many order items");
  const { items, name, contact, delivery, comment } = schema.parse(input);
  for (const d of items) validatePng(d.png);
  const id = Date.now().toString(36).toUpperCase();
  let total = 0;
  const cards = items.map((d, i) => {
    const p = products[d.cat];
    const sum = lineTotal(items, i);
    const { discount } = price(d);
    total += sum;
    return `${i + 1}. ${p.name} · ${details(d)}\n${d.q} шт. · скидка ${discount}% · ${money(sum)}`;
  });
  const header = `Заказ №${id}\n${name} · ${contact}\nДоставка — ${delivery}\nКомментарий — ${comment || "—"}`;
  return notifyOrder(id, header, cards, "Итого " + money(total), items);
}
