import { z } from "zod";

export const stages = [
  "Новая",
  "В работе",
  "Готова",
  "Выдана",
  "Отменена",
] as const;
const amount = z.number().nonnegative().max(10_000_000).multipleOf(0.01);

export const invoice = z.object({
  key: z.uuidv4(),
  created: z.iso.datetime(),
  shop: z.string(),
  returnUrl: z.url({ protocol: /^https$/ }),
  goods: amount.positive(),
  shipping: amount,
  status: z.enum(["creating", "pending", "succeeded", "canceled"]),
  paymentId: z.string().optional(),
  url: z.url({ protocol: /^https$/ }).optional(),
  test: z.boolean().optional(),
});
export type Invoice = z.infer<typeof invoice>;

export const production = z.object({
  invoice: invoice.optional(),
  due: z.iso.date().optional(),
  plannedMinutes: z.number().int().min(0).max(1_000_000).default(0),
  materialId: z.uuidv4().optional(),
  printerId: z.uuidv4().optional(),
  stage: z.enum(stages),
  received: amount,
  grams: z.number().int().min(0).max(1_000_000),
  perKg: amount.max(100_000),
  minutes: z.number().int().min(0).max(1_000_000),
  perHour: amount.max(100_000),
  other: amount,
});

export type Production = z.infer<typeof production>;

export const initial: Production = {
  plannedMinutes: 0,
  stage: "Новая",
  received: 0,
  grams: 0,
  perKg: 0,
  minutes: 0,
  perHour: 0,
  other: 0,
};

export function costParts(
  record: Pick<Production, "grams" | "perKg" | "minutes" | "perHour" | "other">,
) {
  const material = Math.round(
    (record.grams * Math.round(record.perKg * 100)) / 1000,
  );
  const printing = Math.round(
    (record.minutes * Math.round(record.perHour * 100)) / 60,
  );
  return { material, printing, other: Math.round(record.other * 100) };
}

export function finances(record: Production) {
  const { material, printing, other } = costParts(record);
  const costs = material + printing + other;
  const paid = Math.round(record.received * 100);
  return { paid, costs, balance: paid - costs };
}

export const rubles = (cents: number) =>
  `${(cents / 100).toLocaleString("ru-RU", { maximumFractionDigits: 2 })} ₽`;
