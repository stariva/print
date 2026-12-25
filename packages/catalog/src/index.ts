import { z } from "zod";

export const colors = [
  "Шалфей",
  "Молочный",
  "Терракота",
  "Карамель",
  "Пудра",
  "Лаванда",
  "Небо",
  "Графит",
  "Золотой блеск",
  "Серебряный блеск",
];
export const categories = ["3D-бирки", "Новый год", "Сад", "Дом"];

export const listing = z.object({
  name: z.string().trim().min(1).max(100),
  description: z.string().trim().max(1200),
  category: z
    .string()
    .trim()
    .min(1)
    .max(40)
    .refine((value) => value !== "Все"),
  price: z.number().int().min(1).max(100_000_000),
  discount: z.number().int().min(0).max(99),
  colors: z
    .array(z.number().int().min(0).lt(colors.length))
    .min(1)
    .max(colors.length),
  sizes: z.array(z.string().trim().min(1).max(30)).max(12),
  photo: z.uuidv4().optional(),
  published: z.boolean(),
});
export type Listing = z.infer<typeof listing>;
export type Catalog = { version: number; entries: (Listing | null)[] };

// Prices are integer kopecks, with identical per-piece rounding on both sides.
export function unitPrice(entry: Pick<Listing, "price" | "discount">) {
  return Math.max(1, Math.round((entry.price * (100 - entry.discount)) / 100));
}

export function available(
  catalog: Catalog,
  line: { id: number; color: number; size?: string },
) {
  const entry = catalog.entries[line.id];
  return (
    !!entry?.published &&
    entry.colors.includes(line.color) &&
    (entry.sizes.length ? entry.sizes.includes(line.size ?? "") : !line.size)
  );
}
