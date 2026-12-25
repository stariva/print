import assert from "node:assert/strict";
import { test } from "node:test";
import { clientHistory, type Job, moscowDay, printQueue } from "./planning";
import { finances, initial, production } from "./production";

const job: Job = {
  key: "one",
  name: "Анна",
  created: "2026-12-01T10:00:00.000Z",
  title: "Бирки",
  stage: "Новая",
  plannedMinutes: 60,
};

test("Повторные заказы объединяются по контакту, но не по имени или заглушке", () => {
  const buyer = { ...job, paid: 10050, contact: "+7 (900) 000-00-01" };
  const clients = clientHistory([
    buyer,
    {
      ...buyer,
      key: "two",
      paid: 20000,
      contact: "8 900 000 00 01",
      created: "2026-12-02T10:00:00.000Z",
    },
    { ...buyer, key: "three", contact: "нет данных" },
    { ...buyer, key: "four", contact: "нет данных" },
    { ...buyer, key: "five", contact: "@AnnaPrint" },
    { ...buyer, key: "six", contact: "@annaprint" },
  ]);
  assert.equal(clients.length, 4);
  assert.equal(clients[0]?.paid, 30050);
  assert.deepEqual(
    clients[0]?.orders.map((order) => order.key),
    ["two", "one"],
  );
  assert.equal(
    clients.filter((client) => client.orders.length === 2).length,
    2,
  );
});

test("Сначала ближайший срок, без срока в конце, готовые и закрытые вне очереди", () => {
  const queue = printQueue([
    job,
    { ...job, key: "later", due: "2027-01-01" },
    { ...job, key: "urgent", stage: "В работе", due: "2026-12-31" },
    { ...job, key: "done", stage: "Готова" },
    { ...job, key: "delivered", stage: "Выдана" },
    { ...job, key: "cancelled", stage: "Отменена" },
  ]);
  assert.deepEqual(
    queue.map((row) => row.key),
    ["urgent", "later", "one"],
  );
  assert.equal(moscowDay(new Date("2026-12-31T21:00:00Z")), "2027-01-01");
});

test("Старые записи читаются без плана, а план не включается в расходы", () => {
  const { plannedMinutes, ...legacy } = initial;
  assert.equal(production.parse(legacy).plannedMinutes, plannedMinutes);
  assert.equal(
    finances({ ...initial, plannedMinutes: 90, perHour: 500 }).costs,
    0,
  );
  assert.equal(
    production.safeParse({ ...initial, due: "2026-02-29" }).success,
    false,
  );
});
