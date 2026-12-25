import { randomUUID } from "node:crypto";
import { link, readdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { initial, type Production, production } from "./production";

const order = z.object({
  id: z.uuidv4(),
  created: z.iso.datetime(),
  name: z.string(),
  contact: z.string(),
  note: z.string(),
  delivery: z.string().optional(),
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

async function readOrder(root: string, id: string) {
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

export async function saveProduction(
  root: string,
  id: string,
  version: number,
  record: Production,
) {
  const current = await readOrder(root, id);
  if (current.version !== version) return false;
  const dir = path.join(root, id);
  const temp = path.join(dir, `.draft-${randomUUID()}`);
  await writeFile(temp, JSON.stringify(production.parse(record)), {
    flag: "wx",
    mode: 0o600,
  });
  try {
    // Publish an immutable revision only if another editor hasn't saved it first.
    await link(temp, path.join(dir, `production-${version + 1}.json`));
    return true;
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "EEXIST")
      return false;
    throw error;
  } finally {
    await unlink(temp);
  }
}
