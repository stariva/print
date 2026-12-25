import "server-only";
import path from "node:path";
import { env } from "~/env";

export function orders() {
  if (!env.ORDERS_DIR) return path.join(process.cwd(), ".orders");
  if (!path.isAbsolute(env.ORDERS_DIR))
    throw new Error("Expected absolute ORDERS_DIR");
  return env.ORDERS_DIR;
}
