import { randomUUID } from "node:crypto";
import {
  link,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rename,
  rm,
  unlink,
  writeFile,
} from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { initial, type Production, production } from "./production";
import { type Resource, resource } from "./resources";

const order = z.object({
  id: z.uuidv4(),
  created: z.iso.datetime(),
  name: z.string(),
  contact: z.string(),
  note: z.string(),
  delivery: z.string().optional(),
  pickupPoint: z.string().optional(),
  business: z
    .object({
      company: z.string(),
      quantity: z.number().int().positive(),
      requestedDate: z.iso.date().optional(),
    })
    .optional(),
  attachment: z.string().optional(),
  total: z.number().nonnegative().optional(),
  items: z
    .array(
      z.object({
        title: z.string(),
        details: z.string(),
        qty: z.number().int().positive(),
        subtotal: z.number().nonnegative(),
      }),
    )
    .optional(),
});

export async function readOrder(root: string, id: string) {
  const dir = path.join(root, z.uuidv4().parse(id));
  const data = order.parse(
    JSON.parse(await readFile(path.join(dir, "order.json"), "utf8")),
  );
  if (data.id !== id) throw new Error("Order ID mismatch");
  const version = (await readdir(dir)).reduce((max, name) => {
    const match = /^production-(\d+)\.json$/.exec(name);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  const record = version
    ? production.parse(
        JSON.parse(
          await readFile(path.join(dir, `production-${version}.json`), "utf8"),
        ),
      )
    : initial;
  return { ...data, version, record };
}

export async function loadOrders(root: string, allowMissing: boolean) {
  const dirs = await readdir(root, { withFileTypes: true }).catch((error) => {
    if (allowMissing && error.code === "ENOENT") return [];
    throw error;
  });
  const orders: Awaited<ReturnType<typeof readOrder>>[] = [];
  let skipped = 0;
  // Read one at a time: raw order files can contain large base64 previews.
  for (const dir of dirs) {
    if (!dir.isDirectory() || !z.uuidv4().safeParse(dir.name).success) continue;
    try {
      orders.push(await readOrder(root, dir.name));
    } catch {
      skipped++;
    }
  }
  orders.sort((a, b) => b.created.localeCompare(a.created));
  return { orders, skipped };
}

export type NewOrder = Omit<z.infer<typeof order>, "id" | "created">;

export async function createOrder(
  root: string,
  id: string,
  data: NewOrder,
  record: Production,
) {
  const orderId = z.uuidv4().parse(id);
  const dir = path.join(root, orderId);
  await mkdir(root, { recursive: true });
  const staging = await mkdtemp(path.join(root, ".incoming-"));
  try {
    const created = new Date().toISOString();
    const storedOrder = order.parse({ ...data, id: orderId, created });
    const productionRecord = production.parse(record);
    await writeFile(
      path.join(staging, "order.json"),
      JSON.stringify(storedOrder, null, 2),
    );
    await writeFile(
      path.join(staging, "production-1.json"),
      JSON.stringify(productionRecord, null, 2),
    );
    try {
      await rename(staging, dir);
      return true;
    } catch (error) {
      try {
        await readFile(path.join(dir, "order.json"), "utf8");
        return false;
      } catch {
        throw error;
      }
    }
  } finally {
    await rm(staging, { recursive: true, force: true });
  }
}

export async function saveProduction(
  root: string,
  id: string,
  version: number,
  record: Production,
) {
  const current = await readOrder(root, id);
  if (current.version !== version) return false;
  const bill = current.record.invoice;
  if (
    bill &&
    bill.status !== "canceled" &&
    (record.received !== current.record.received ||
      (record.stage === "Отменена" && bill.status !== "succeeded"))
  )
    return false;
  if (record.materialId || record.printerId) {
    const { resources } = await loadResources(root);
    if (
      record.materialId &&
      !resources.some(
        (r) => r.kind === "material" && r.id === record.materialId,
      )
    )
      return false;
    if (
      record.printerId &&
      !resources.some((r) => r.kind === "printer" && r.id === record.printerId)
    )
      return false;
  }
  return publish(
    path.join(root, id),
    `production-${version + 1}.json`,
    production.parse({ ...record, invoice: bill }),
  );
}

// A payment update and an order edit must compete for the same revision.
export function savePayment(
  root: string,
  order: Awaited<ReturnType<typeof readOrder>>,
  record: Production,
) {
  return publish(
    path.join(root, order.id),
    `production-${order.version + 1}.json`,
    production.parse(record),
  );
}

export async function loadResources(root: string) {
  const files = await readdir(root).catch((error) => {
    if (error.code === "ENOENT") return [];
    throw error;
  });
  const version = files.reduce((max, file) => {
    const match = /^resources-(\d+)\.json$/.exec(file);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  const resources = version
    ? resource
        .array()
        .parse(
          JSON.parse(
            await readFile(
              path.join(root, `resources-${version}.json`),
              "utf8",
            ),
          ),
        )
    : [];
  return { resources, version };
}

export async function saveResource(
  root: string,
  version: number,
  value: Resource,
) {
  const current = await loadResources(root);
  if (current.version !== version) return false;
  const entry = resource.parse(value);
  const index = current.resources.findIndex((r) => r.id === entry.id);
  if (index === -1) current.resources.push(entry);
  else {
    if (current.resources[index]?.kind !== entry.kind) return false;
    current.resources[index] = entry;
  }
  await mkdir(root, { recursive: true });
  return publish(root, `resources-${version + 1}.json`, current.resources);
}

async function publish(dir: string, name: string, value: unknown) {
  const temp = path.join(dir, `.draft-${randomUUID()}`);
  await writeFile(temp, JSON.stringify(value), {
    flag: "wx",
    mode: 0o600,
  });
  try {
    // Publish an immutable revision only if another editor hasn't saved it first.
    await link(temp, path.join(dir, name));
    return true;
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "EEXIST")
      return false;
    throw error;
  } finally {
    await unlink(temp);
  }
}
