import test from "node:test";
import assert from "node:assert/strict";
import { price, lineTotal, initial } from "./src/config/pricingConfig.ts";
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
  const order = {
    items: [0, 1, 2].map((cat) => ({
      ...initial(cat),
      png: "data:image/png;base64,iVBORw0KGgo=",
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
  order.items[0].q = 4;
  await assert.rejects(submit(order));
});
