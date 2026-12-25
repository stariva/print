import { z } from "zod";
import { moscowDay } from "./planning";
import { costParts, type Production, production } from "./production";

export function financialRow(order: {
  created: string;
  record: Production;
  items?: { title: string; qty: number }[];
}) {
  const titles = new Set(order.items?.map((item) => item.title.trim()));
  return {
    day: moscowDay(new Date(order.created)),
    stage: order.record.stage,
    paid: Math.round(order.record.received * 100),
    ...costParts(order.record),
    title: titles.size === 1 ? order.items?.[0]?.title.trim() : undefined,
    quantity: order.items?.reduce((sum, item) => sum + item.qty, 0) ?? 0,
  };
}

export type FinancialRow = ReturnType<typeof financialRow>;

export function report(rows: FinancialRow[], from: string, to: string) {
  const totals = {
    paid: 0,
    material: 0,
    printing: 0,
    other: 0,
    count: 0,
    paidOrders: 0,
    missingCosts: 0,
    ranked: 0,
  };
  const products = new Map<
    string,
    { title: string; quantity: number; balance: number; paid: number }
  >();
  const periods = new Map<
    string,
    { date: string; paid: number; costs: number }
  >();
  const daily =
    from && to && Date.parse(to) - Date.parse(from) <= 31 * 86400000;
  for (const row of rows) {
    if ((from && row.day < from) || (to && row.day > to)) continue;
    const costs = row.material + row.printing + row.other;
    totals.count++;
    totals.paid += row.paid;
    totals.material += row.material;
    totals.printing += row.printing;
    totals.other += row.other;
    if (row.paid > 0) {
      totals.paidOrders++;
      if (!costs) totals.missingCosts++;
    }
    const date = daily ? row.day : row.day.slice(0, 7);
    const bucket = periods.get(date) ?? { date, paid: 0, costs: 0 };
    bucket.paid += row.paid;
    bucket.costs += costs;
    periods.set(date, bucket);
    // Order-wide costs cannot be attributed reliably to different products.
    if (row.stage !== "Выдана" || !row.title || !row.paid || !costs) continue;
    totals.ranked++;
    const product = products.get(row.title) ?? {
      title: row.title,
      quantity: 0,
      balance: 0,
      paid: 0,
    };
    product.quantity += row.quantity;
    product.paid += row.paid;
    product.balance += row.paid - costs;
    products.set(row.title, product);
  }
  const costs = totals.material + totals.printing + totals.other;
  const balance = totals.paid - costs;
  return {
    ...totals,
    costs,
    balance,
    average: totals.paidOrders
      ? Math.round(totals.paid / totals.paidOrders)
      : null,
    margin: totals.paid ? (100 * balance) / totals.paid : null,
    periods: [...periods.values()].sort((a, b) => b.date.localeCompare(a.date)),
    products: [...products.values()].sort((a, b) => b.balance - a.balance),
  };
}

const percentage = z.number().min(0).max(100).multipleOf(0.01);
const estimate = production
  .pick({ grams: true, perKg: true, minutes: true, perHour: true, other: true })
  .extend({
    quantity: z.number().int().min(1).max(100000),
    margin: percentage,
    fee: percentage,
  });

export function recommend(input: z.input<typeof estimate>) {
  const parsed = estimate.safeParse(input);
  if (!parsed.success)
    return {
      error:
        "Заполните поля неотрицательными числами. Тираж — от 1 до 100 000 шт.",
    } as const;
  const { quantity, margin, fee } = parsed.data;
  const feePoints = Math.round(fee * 100);
  const marginPoints = Math.round(margin * 100);
  const available = 10000 - feePoints - marginPoints;
  if (available <= 0)
    return {
      error: "Маржа и удержания вместе должны быть меньше 100%.",
    } as const;
  const { material, printing, other } = costParts(parsed.data);
  const costs = material + printing + other;
  if (!costs) return { error: "Укажите затраты на тираж." } as const;
  // Costs are in kopecks and rates in basis points. Round up per unit.
  function quote(buffer: number) {
    const unit = Math.ceil((costs * 10000 + buffer) / (quantity * available));
    const total = unit * quantity;
    const deductions = Math.round((total * feePoints) / 10000);
    return {
      costs,
      unit,
      total,
      deductions,
      balance: total - costs - deductions,
    };
  }
  const result = quote(0);
  // A fee rounded up to the next kopeck can consume up to half a kopeck of margin.
  return result.balance * 10000 < result.total * marginPoints
    ? quote(5000)
    : result;
}
