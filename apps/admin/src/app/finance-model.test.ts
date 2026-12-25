import assert from "node:assert/strict";
import { test } from "node:test";
import { financialRow, recommend, report } from "./finance-model";
import { initial } from "./production";

const sale = financialRow({
  created: "2026-12-31T21:05:00Z",
  record: {
    ...initial,
    stage: "Выдана",
    received: 1000,
    grams: 125,
    perKg: 1200,
    minutes: 90,
    perHour: 60,
    other: 10,
  },
  items: [{ title: "Бирка", qty: 10 }],
});

test("Период по Москве включает обе границы и расход на отменённый заказ", () => {
  const summary = report(
    [
      sale,
      { ...sale, day: "2026-12-31" },
      { ...sale, day: "2027-01-31", stage: "Отменена", paid: 0 },
      { ...sale, day: "2027-02-01" },
    ],
    "2027-01-01",
    "2027-01-31",
  );
  assert.equal(summary.count, 2);
  assert.equal(summary.paid, 100000);
  assert.equal(summary.average, 100000);
  assert.equal(summary.costs, 50000);
  assert.equal(summary.margin, 50);
  assert.deepEqual(
    summary.periods.map((p) => p.date),
    ["2027-01-31", "2027-01-01"],
  );
  assert.equal(summary.products[0]?.balance, 75000);
});

test("Рейтинг не приписывает одному изделию оплату за разные товары", () => {
  const mixed = financialRow({
    created: "2027-01-01T12:00:00Z",
    record: { ...initial, stage: "Выдана", received: 2000, other: 100 },
    items: [
      { title: "Бирка", qty: 1 },
      { title: "Брелок", qty: 2 },
    ],
  });
  const summary = report(
    [sale, mixed, { ...sale, material: 0, printing: 0, other: 0 }],
    "",
    "",
  );
  assert.equal(summary.paid, 400000);
  assert.equal(summary.missingCosts, 1);
  assert.equal(summary.ranked, 1);
  assert.equal(summary.products[0]?.quantity, 10);
  assert.equal(report([{ ...sale, paid: 0 }], "", "").margin, null);
});

test("Маржа и удержания берутся от цены продажи, не от себестоимости", () => {
  const input = {
    ...initial,
    grams: 200,
    perKg: 1200,
    minutes: 90,
    perHour: 60,
    other: 310,
    quantity: 10,
    margin: 30,
    fee: 6,
  };
  assert.deepEqual(recommend(input), {
    unit: 10000,
    total: 100000,
    costs: 64000,
    deductions: 6000,
    balance: 30000,
  });
  assert.ok("error" in recommend({ ...input, margin: 94 }));
  assert.ok("error" in recommend({ ...input, quantity: 0 }));
  const rounded = recommend({ ...input, quantity: 3, other: 310.01 });
  assert.ok(!("error" in rounded));
  assert.equal(rounded.unit, 33334);
  assert.ok(rounded.balance * 100 >= rounded.total * 30);
  const fractionalFee = recommend({ ...input, quantity: 1, other: 310.07 });
  assert.ok(!("error" in fractionalFee));
  assert.equal(fractionalFee.total, 100012);
});
