import "server-only";
import path from "node:path";
import { env } from "~/env";
import {
  loadOrders,
  loadResources,
  saveProduction,
  saveResource,
} from "./order-store";
import type { Production } from "./production";
import type { Resource } from "./resources";

export function directory() {
  const root = env.ORDERS_DIR ?? path.resolve(process.cwd(), "../web/.orders");
  if (!path.isAbsolute(root)) throw new Error("Expected absolute ORDERS_DIR");
  return root;
}

export async function readWorkshop() {
  const root = directory();
  const [orders, inventory] = await Promise.all([
    loadOrders(root, !env.ORDERS_DIR),
    loadResources(root),
  ]);
  return { ...orders, inventory };
}

export function updateResource(version: number, entry: Resource) {
  return saveResource(directory(), version, entry);
}

export function updateWorkshop(
  id: string,
  version: number,
  record: Production,
) {
  return saveProduction(directory(), id, version, record);
}
