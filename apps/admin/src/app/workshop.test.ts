import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import {
  mkdir,
  mkdtemp,
  readFile,
  rm,
  rmdir,
  unlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import {
  createOrder,
  loadOrders,
  loadResources,
  saveProduction,
  saveResource,
} from "./order-store";
import { finances, initial, production } from "./production";
import { type Resource, resourceUsage } from "./resources";

test("Исправление расхода заменяет прежний расход, не меняя тариф заказа", async () => {
  const root = await mkdtemp(path.join(tmpdir(), "stariva-stock-"));
  const id = randomUUID();
  const dir = path.join(root, id);
  const material: Resource = {
    id: randomUUID(),
    kind: "material",
    name: "PLA",
    color: "#abcdef",
    rate: 1200,
    received: 1000,
    threshold: 100,
  };
  const printer: Resource = {
    id: randomUUID(),
    kind: "printer",
    name: "№1",
    state: "Свободен",
    rate: 60,
  };
  await mkdir(dir);
  await writeFile(
    path.join(dir, "order.json"),
    JSON.stringify({
      id,
      created: new Date().toISOString(),
      name: "Тест",
      contact: "test",
      note: "",
    }),
  );
  try {
    assert.equal(await saveResource(root, 0, material), true);
    assert.equal(await saveResource(root, 0, printer), false);
    assert.equal(await saveResource(root, 1, printer), true);
    const record = {
      ...initial,
      materialId: material.id,
      printerId: printer.id,
      perKg: material.rate,
      perHour: printer.rate,
      grams: 100,
      minutes: 60,
    };
    assert.equal(
      await saveProduction(root, id, 0, { ...record, printerId: material.id }),
      false,
    );
    assert.equal(await saveProduction(root, id, 0, record), true);
    assert.equal(
      await saveProduction(root, id, 1, { ...record, grams: 200, minutes: 90 }),
      true,
    );
    assert.equal(
      await saveResource(root, 2, { ...material, rate: 1500 }),
      true,
    );
    const { orders } = await loadOrders(root, false);
    const usage = resourceUsage(orders);
    assert.equal(usage.get(material.id), 200);
    assert.equal(usage.get(printer.id), 90);
    assert.equal(finances(orders[0]?.record ?? initial).costs, 33000);
    assert.equal((await loadResources(root)).resources[0]?.rate, 1500);
  } finally {
    for (const file of [
      "order.json",
      "production-1.json",
      "production-2.json",
    ]) {
      await unlink(path.join(dir, file)).catch(() => {});
    }
    for (const version of [1, 2, 3]) {
      await unlink(path.join(root, `resources-${version}.json`)).catch(
        () => {},
      );
    }
    await rmdir(dir);
    await rmdir(root);
  }
});

test("Расходы округляются до копеек, оплата учитывается отдельно", () => {
  const record = production.parse({
    ...initial,
    grams: 125,
    perKg: 999.99,
    minutes: 20,
    perHour: 100,
    other: 10.5,
  });
  assert.deepEqual(finances(record), {
    paid: 0,
    costs: 16883,
    balance: -16883,
  });
  assert.equal(finances({ ...record, received: 200 }).balance, 3117);
  assert.equal(
    production.safeParse({ ...record, received: -1 }).success,
    false,
  );
});

test("Параллельные правки не перезаписывают заказ или сохранённую версию", async () => {
  const root = await mkdtemp(path.join(tmpdir(), "stariva-test-"));
  const id = randomUUID();
  const dir = path.join(root, id);
  const file = path.join(dir, "order.json");
  const original = JSON.stringify({
    id,
    created: new Date().toISOString(),
    name: "Тест",
    contact: "test",
    note: "Макет",
  });
  await mkdir(dir);
  await writeFile(file, original);
  try {
    const results = await Promise.all(
      [100, 200].map((received) =>
        saveProduction(root, id, 0, { ...initial, received }),
      ),
    );
    assert.equal(results.filter(Boolean).length, 1);
    const { orders } = await loadOrders(root, false);
    assert.equal(orders[0]?.version, 1);
    assert.equal(orders[0]?.record.received, results[0] ? 100 : 200);
    assert.equal(await readFile(file, "utf8"), original);
  } finally {
    await unlink(path.join(dir, "production-1.json")).catch(() => {});
    await unlink(file);
    await rmdir(dir);
    await rmdir(root);
  }
});

test("Перенос B2B создаёт производственный заказ без дубликата", async () => {
  const root = await mkdtemp(path.join(tmpdir(), "stariva-b2b-order-"));
  const id = randomUUID();
  try {
    const data = {
      name: "Studio",
      contact: "owner@example.com",
      note: "Бирки с логотипом",
      delivery: "Ozon",
      pickupPoint: "Москва, ПВЗ Ozon",
      business: {
        company: "Studio",
        quantity: 50,
        requestedDate: "2027-01-20",
      },
      total: 5000,
    };
    const record = {
      ...initial,
      stage: "В работе" as const,
      due: "2027-01-20",
    };
    assert.equal(await createOrder(root, id, data, record), true);
    assert.equal(await createOrder(root, id, data, record), false);
    const { orders, skipped } = await loadOrders(root, false);
    assert.equal(skipped, 0);
    assert.equal(orders.length, 1);
    assert.equal(orders[0]?.id, id);
    assert.equal(orders[0]?.version, 1);
    assert.equal(orders[0]?.record.stage, "В работе");
    assert.equal(orders[0]?.business?.quantity, 50);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
