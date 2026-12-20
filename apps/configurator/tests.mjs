import assert from "node:assert/strict";
import test from "node:test";
import { PNG } from "pngjs";
import { initial, lineTotal, price } from "./src/config/pricingConfig.ts";
import { submit } from "./src/services/telegram.ts";

test("Скидки и разовые опции", () => {
  const bag = { ...initial(0), gift: true };
  assert.equal(lineTotal([bag, bag], 1), price(bag).total - 60);
  for (const [q, discount] of [
    [5, 0],
    [9, 0],
    [10, 10],
    [29, 10],
    [30, 15],
    [49, 15],
    [50, 25],
  ]) {
    const value = price({
      ...initial(0),
      size: 0,
      q,
      gift: true,
      material: 1,
      extra: 1,
    });
    assert.equal(value.discount, discount);
    assert.equal(value.total, (85 * q * (100 - discount)) / 100 + 60);
  }
  assert.equal(
    price({ ...initial(2), gift: true, extra: 1, q: 10 }).total,
    3150,
  );
});
test("Telegram HTML и фото без обращения к сети", async (t) => {
  process.env.VITE_TELEGRAM_BOT_TOKEN = "test";
  process.env.VITE_TELEGRAM_CHAT_ID = "example";
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, { body }) => {
    calls.push([url.split("/").pop(), body]);
    return Response.json({ ok: true });
  });
  const bytes = PNG.sync.write({
    width: 1,
    height: 1,
    data: Buffer.from([0, 0, 0, 255]),
  });
  const png = `data:image/png;base64,${bytes.toString("base64")}`;
  const order = {
    items: [0, 1, 2].map((cat) => ({
      ...initial(cat),
      png,
    })),
    contact: "@test",
    name: "<Тест>",
    delivery: "СДЭК",
    comment: "123",
  };
  await submit(order);
  assert.deepEqual(
    calls.map((c) => c[0]),
    ["sendMessage", "sendPhoto", "sendPhoto", "sendPhoto"],
  );
  assert.match(calls[0][1].get("text"), /&lt;Тест&gt;/);
  assert.equal(calls[1][1].get("photo").type, "image/png");
  calls.length = 0;
  const changed = (patch) => ({
    ...order,
    items: [order.items[0], { ...order.items[1], ...patch }],
  });
  await assert.rejects(submit(changed({ material: "0" })));
  await assert.rejects(submit(changed({ material: 1 })));
  await assert.rejects(submit(changed({ font: -1 })));
  await assert.rejects(submit(changed({ q: 0 })));
  await assert.rejects(submit(changed({ png: "data:image/png;base64," })));
  await assert.rejects(
    submit(
      changed({
        png: `data:image/png;base64,${bytes.subarray(0, -12).toString("base64")}`,
      }),
    ),
  );
  await assert.rejects(
    submit({ ...order, items: Array(201).fill(order.items[0]) }),
  );
  assert.deepEqual(calls, []);
});
