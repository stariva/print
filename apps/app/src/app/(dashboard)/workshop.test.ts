import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import {
  mkdir,
  mkdtemp,
  readFile,
  rmdir,
  unlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { loadOrders, saveProduction } from "./order-store";
import { finances, initial, production } from "./production";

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
