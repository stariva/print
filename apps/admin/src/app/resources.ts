import { z } from "zod";
import type { Production } from "./production";

export const printerStates = ["Свободен", "Печатает", "Обслуживание"] as const;

const base = z.object({
  id: z.uuidv4(),
  name: z.string().trim().min(1).max(80),
  rate: z.number().nonnegative().max(100_000).multipleOf(0.01),
});

export const resource = z.discriminatedUnion("kind", [
  base.extend({
    kind: z.literal("material"),
    color: z.string().regex(/^#[0-9a-f]{6}$/i),
    received: z.number().int().min(0).max(100_000_000),
    threshold: z.number().int().min(0).max(1_000_000),
  }),
  base.extend({
    kind: z.literal("printer"),
    state: z.enum(printerStates),
  }),
]);

export type Resource = z.infer<typeof resource>;

// Only the latest revision of each order contributes to actual consumption.
export function resourceUsage(orders: { record: Production }[]) {
  const usage = new Map<string, number>();
  for (const { record } of orders) {
    const { materialId, printerId, grams, minutes } = record;
    if (materialId) usage.set(materialId, (usage.get(materialId) ?? 0) + grams);
    if (printerId) usage.set(printerId, (usage.get(printerId) ?? 0) + minutes);
  }
  return usage;
}
