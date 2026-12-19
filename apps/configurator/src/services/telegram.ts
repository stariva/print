import { notifyOrder } from "./notify.ts";
import {
  type Item,
  products,
  lineTotal,
  price,
  details,
  money,
} from "../config/pricingConfig.ts";
export async function submit({
  items,
  name,
  contact,
  delivery,
  comment,
}: {
  items: Item[];
  name: string;
  contact: string;
  delivery: string;
  comment: string;
}) {
  if (
    !name.trim() ||
    !contact.trim() ||
    !items.length ||
    name.length + contact.length + comment.length + delivery.length > 1000
  )
    throw Error();
  const id = Date.now().toString(36).toUpperCase();
  let total = 0;
  const cards = items.map((d, i) => {
    const p = products[d.cat],
      limit = p.limits[d.size];
    if (
      !p.shapes[d.shape] ||
      !p.mount[d.mount] ||
      !p.materials[d.material] ||
      !Number.isSafeInteger(d.q) ||
      d.q < p.min ||
      !limit ||
      !d.text.trim() ||
      d.text.length > limit ||
      d.note.length > limit ||
      d.bg === d.fg ||
      !d.png.startsWith("data:image/png;base64,")
    )
      throw Error();
    const sum = lineTotal(items, i),
      { discount } = price(d);
    total += sum;
    return `${i + 1}. ${p.name} · ${details(d)}\n${d.q} шт. · скидка ${discount}% · ${money(sum)}`;
  });
  const header = `Заказ №${id}\n${name} · ${contact}\nДоставка — ${delivery}\nКомментарий — ${comment || "—"}`;
  const footer = "Итого " + money(total);
  return notifyOrder(id, header, cards, footer, items);
}
