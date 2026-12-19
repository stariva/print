import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { notifyOrder } from "../../../../../configurator/src/services/notify";
import { item, subtotal, total, money, title, details } from "../../products";
const schema = z.object({
  name: z.string().trim().min(1).max(100),
  contact: z.string().trim().min(4).max(120),
  delivery: z.string().trim().max(80).optional(),
  note: z.string().trim().max(2000),
  items: z
    .string()
    .transform((s) => JSON.parse(s))
    .pipe(z.array(item).max(200))
    .optional(),
});
export async function POST(req: Request) {
  const invalid = () => new Response(null, { status: 400 });
  if (Number(req.headers.get("content-length")) > 11000000) return invalid();
  let data, file;
  try {
    const form = await req.formData();
    data = schema.parse(Object.fromEntries(form));
    file = form.get("file");
    if (!data.items && data.note.length < 2) return invalid();
    if (data.items && !data.items.length) return invalid();
    if (
      file &&
      (!(file instanceof File) ||
        file.size > 10000000 ||
        (file.size && !/\.(jpg|jpeg|png|webp|pdf|stl)$/i.test(file.name)))
    )
      return invalid();
  } catch {
    return invalid();
  }
  const id = crypto.randomUUID();
  const dir = path.join(process.cwd(), ".orders", id);
  await mkdir(dir, { recursive: true });
  const attachment = file instanceof File && file.size ? file.name : undefined;
  if (file instanceof File && attachment)
    await writeFile(
      path.join(dir, "attachment.bin"),
      Buffer.from(await file.arrayBuffer()),
    );
  await writeFile(
    path.join(dir, "order.json"),
    JSON.stringify(
      {
        ...data,
        id,
        created: new Date(),
        attachment,
        items: data.items?.map((i, n, items) => ({
          ...i,
          title: title(i),
          details: details(i),
          subtotal: subtotal(items, n),
        })),
        total: data.items ? total(data.items) : undefined,
      },
      null,
      2,
    ),
  );
  if (data.items) {
    const items = data.items;
    const header = [
      "Заказ №" + id.slice(0, 8),
      data.name + " · " + data.contact,
      "Доставка — " + (data.delivery || "по согласованию"),
      data.note,
    ].join("\n");
    const cards = items.map(
      (i, n) =>
        n +
        1 +
        ". " +
        title(i) +
        " · " +
        details(i) +
        "\n" +
        i.qty +
        " шт. · " +
        money(subtotal(items, n)),
    );
    const result = await notifyOrder(
      id.slice(0, 8),
      header,
      cards,
      "Итого " + money(total(items)),
      items.map((i) => ({ png: i.custom?.png })),
    );
    return Response.json({ ...result, id });
  }
  return Response.json({ id });
}
