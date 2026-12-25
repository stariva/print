import { randomUUID } from "node:crypto";
import {
  mkdir,
  mkdtemp,
  readFile,
  rename,
  rm,
  writeFile,
} from "node:fs/promises";
import path from "node:path";
import type { Catalog } from "@acme/catalog";
import { publishedCatalog } from "@acme/catalog/store";
import { z } from "zod";
import { orders } from "~/orders-directory";
import {
  canOrder,
  details,
  item,
  money,
  subtotal,
  title,
  total,
} from "../../products";
import { notifyOrder } from "./notify";

const contact = z.object({
  name: z.string().trim().min(1).max(100),
  contact: z.string().trim().min(4).max(120),
  pickupPoint: z.string().trim().min(2).max(240).optional(),
  note: z.string().trim().max(2000),
});
const business = z.object({
  company: z.string().trim().min(1).max(120),
  quantity: z.coerce.number().int().min(1).max(100000),
  requestedDate: z.preprocess(
    (value) => (value === "" ? undefined : value),
    z.iso.date().optional(),
  ),
});
const schema = contact
  .extend({
    delivery: z.literal("Ozon").default("Ozon"),
    kind: z.literal("b2b").optional(),
    ...business.partial().shape,
    items: z
      .string()
      .transform((s) => JSON.parse(s))
      .pipe(z.array(item).max(200))
      .optional(),
  })
  .transform(({ kind, company, quantity, requestedDate, ...data }, ctx) => {
    if (kind === "b2b") {
      const result = business.safeParse({ company, quantity, requestedDate });
      if (!result.success || !data.pickupPoint || data.items) {
        ctx.addIssue({ code: "custom", message: "Invalid business request" });
        return z.NEVER;
      }
      return { ...data, business: result.data };
    }
    if (data.items && (data.pickupPoint?.length ?? 0) < 4) {
      ctx.addIssue({ code: "custom", message: "Missing Ozon pickup point" });
      return z.NEVER;
    }
    return { ...data, business: undefined };
  });

const storedSchema = contact.extend({
  delivery: z.string().optional(),
  business: business.optional(),
  items: z
    .array(
      z.object({
        title: z.string(),
        details: z.string(),
        subtotal: z.number(),
        qty: z.number(),
        custom: z.object({ png: z.string() }).optional(),
      }),
    )
    .optional(),
  total: z.number().optional(),
});
const orderId = z.uuidv4();
const invalid = () => new Response(null, { status: 400 });
const hasCode = (error: unknown, code: string) =>
  error instanceof Error && "code" in error && error.code === code;

async function readOrder(dir: string) {
  try {
    return storedSchema.parse(
      JSON.parse(await readFile(path.join(dir, "order.json"), "utf8")),
    );
  } catch (error) {
    if (!hasCode(error, "ENOENT")) throw error;
  }
}

async function saveOrder(
  dir: string,
  id: string,
  data: z.output<typeof schema>,
  file: FormDataEntryValue | null,
  catalog: Catalog,
) {
  await mkdir(orders(), { recursive: true });
  const staging = await mkdtemp(path.join(orders(), ".pending-"));
  try {
    const attachment =
      file instanceof File && file.size ? file.name : undefined;
    if (file instanceof File && attachment) {
      await writeFile(
        path.join(staging, "attachment.bin"),
        Buffer.from(await file.arrayBuffer()),
      );
    }
    await writeFile(
      path.join(staging, "order.json"),
      JSON.stringify(
        {
          ...data,
          id,
          created: new Date(),
          attachment,
          items: data.items?.map((i, n, items) => ({
            ...i,
            title: title(i, catalog),
            details: details(i),
            subtotal: subtotal(items, n, catalog),
          })),
          total: data.items ? total(data.items, catalog) : undefined,
        },
        null,
        2,
      ),
    );
    await rename(staging, dir);
  } catch (error) {
    if (!(hasCode(error, "EEXIST") || hasCode(error, "ENOTEMPTY"))) throw error;
  } finally {
    await rm(staging, { recursive: true, force: true });
  }
}

async function notifySavedOrder(
  dir: string,
  id: string,
  data: z.output<typeof storedSchema>,
) {
  if (!data.items && !data.business) return Response.json({ id });
  const lock = path.join(dir, ".notifying");
  const statusFile = path.join(dir, "notification.json");
  const pending = () =>
    Response.json({ id, notification: "pending" }, { status: 202 });
  try {
    await mkdir(lock);
  } catch {
    return pending();
  }
  try {
    const previous = await readFile(statusFile, "utf8").catch((error) => {
      if (!hasCode(error, "ENOENT")) throw error;
    });
    if (previous) {
      const status = JSON.parse(previous);
      if (status.notification === "sent" || status.notification === "demo") {
        return Response.json({ ...status, id });
      }
    }

    const items = data.items ?? [];
    const business = data.business;
    const shortId = id.slice(0, 8);
    const header = [
      (business ? "B2B · Запрос расчёта №" : "Заказ №") + shortId,
      ...(business
        ? [
            `${business.company} · ${business.quantity} шт.`,
            `Желаемая дата: ${business.requestedDate ?? "обсудить"}`,
          ]
        : []),
      data.name + " · " + data.contact,
      "Доставка — " + (data.delivery || "по согласованию"),
      ...(data.pickupPoint ? [data.pickupPoint] : []),
      data.note,
    ].join("\n");
    const cards = items.map(
      (i, n) =>
        n +
        1 +
        ". " +
        i.title +
        " · " +
        i.details +
        "\n" +
        i.qty +
        " шт. · " +
        money(i.subtotal),
    );
    let outcome: { notification: "sent" | "demo" | "failed"; demo?: string };
    try {
      const result = await notifyOrder(
        shortId,
        header,
        cards,
        business ? "Требуется расчёт" : "Товары " + money(data.total!),
        items.map((i) => ({ png: i.custom?.png })),
      );
      outcome = {
        notification: result.demo ? "demo" : "sent",
        demo: result.demo,
      };
    } catch {
      outcome = { notification: "failed" };
    }
    const temporary = path.join(lock, "notification.json");
    await writeFile(temporary, JSON.stringify(outcome));
    await rename(temporary, statusFile);
    return Response.json(
      { ...outcome, id },
      { status: outcome.notification === "failed" ? 202 : 200 },
    );
  } catch {
    return pending();
  } finally {
    await rm(lock, { recursive: true, force: true }).catch(() => {});
  }
}

export async function POST(req: Request) {
  const key = orderId.safeParse(
    req.headers.get("Idempotency-Key") ?? randomUUID(),
  );
  if (!key.success || Number(req.headers.get("content-length")) > 11000000)
    return invalid();
  const id = key.data;
  const dir = path.join(orders(), id);
  let existing: Awaited<ReturnType<typeof readOrder>>;
  const saveFailed = () =>
    Response.json({ error: "save_failed" }, { status: 500 });
  try {
    existing = await readOrder(dir);
  } catch {
    return saveFailed();
  }
  if (existing) return notifySavedOrder(dir, id, existing);

  let data: z.output<typeof schema>;
  let file: FormDataEntryValue | null;
  let revision: FormDataEntryValue | null;
  try {
    const form = await req.formData();
    revision = form.get("catalogVersion");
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
  try {
    const catalog = await publishedCatalog(orders());
    if (
      data.items?.some(
        (line) =>
          !line.custom &&
          !line.design &&
          (String(catalog.version) !== (revision ?? "0") ||
            !canOrder(catalog, line)),
      )
    ) {
      return Response.json({ error: "catalog_changed" }, { status: 409 });
    }
    await saveOrder(dir, id, data, file, catalog);
    existing = await readOrder(dir);
  } catch {
    return saveFailed();
  }
  return existing ? notifySavedOrder(dir, id, existing) : saveFailed();
}

export async function PATCH(req: Request) {
  const key = orderId.safeParse(req.headers.get("Idempotency-Key"));
  if (!key.success) return invalid();
  const dir = path.join(orders(), key.data);
  try {
    const existing = await readOrder(dir);
    if (!existing?.items && !existing?.business)
      return new Response(null, { status: 404 });
    return notifySavedOrder(dir, key.data, existing);
  } catch {
    return new Response(null, { status: 500 });
  }
}
