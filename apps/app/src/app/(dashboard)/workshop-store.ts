import "server-only";
import path from "node:path";
import { env } from "~/env";
import { loadOrders, saveProduction } from "./order-store";
import type { Production } from "./production";

function directory() {
  const root = env.ORDERS_DIR ?? path.resolve(process.cwd(), "../web/.orders");
  if (!path.isAbsolute(root)) throw new Error("Expected absolute ORDERS_DIR");
  return root;
}

export async function readWorkshop() {
  return loadOrders(directory(), !env.ORDERS_DIR);
}

export function updateWorkshop(
  id: string,
  version: number,
  record: Production,
) {
  return saveProduction(directory(), id, version, record);
}
