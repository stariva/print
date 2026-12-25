import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import {
  mkdir,
  mkdtemp,
  readdir,
  rmdir,
  unlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { readOrder, saveProduction } from "./order-store";
import { processPayment } from "./yookassa";

const config = {
  shop: "100",
  secret: "fixture",
  returnUrl: "https://example.com/",
};

for (const sandbox of [true, false]) {
  test(`ЮKassa: повтор после таймаута и сверка оплаты, test=${sandbox}`, async () => {
    const root = await mkdtemp(path.join(tmpdir(), "sp-payment-"));
    const id = randomUUID();
    const dir = path.join(root, id);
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
      let key = "";
      let wrong = true;
      const send = async (url: RequestInfo | URL, init?: RequestInit) => {
        const posting = init?.method === "POST";
        if (posting) {
          const header = new Headers(init.headers).get("Idempotence-Key");
          assert.ok(header);
          if (!key) {
            key = header;
            throw new Error("timeout");
          }
          assert.equal(header, key);
          assert.equal(JSON.parse(String(init.body)).amount.value, "110.05");
        } else assert.ok(String(url).endsWith("/payment-1"));
        return Response.json({
          id: "payment-1",
          status: posting ? "pending" : "succeeded",
          paid: !posting,
          amount: {
            value: !posting && wrong ? "0.01" : "110.05",
            currency: "RUB",
          },
          recipient: { account_id: config.shop },
          test: sandbox,
          metadata: { order_id: id, invoice_id: key },
          confirmation: { confirmation_url: "https://example.com/pay" },
        });
      };
      const quote = { goods: 100.05, shipping: 10 };
      await assert.rejects(
        processPayment(root, id, 0, config, quote, send),
        /timeout/,
      );
      assert.equal(await processPayment(root, id, 1, config, null, send), "");
      const pending = await readOrder(root, id);
      assert.equal(pending.record.invoice?.status, "pending");
      assert.ok(await processPayment(root, id, 2, config, quote, send));
      assert.equal(
        await saveProduction(root, id, 2, { ...pending.record, received: 100 }),
        false,
      );
      await assert.rejects(
        processPayment(root, id, 2, config, null, send),
        /verification/,
      );
      assert.equal((await readOrder(root, id)).record.received, 0);
      wrong = false;
      assert.equal(await processPayment(root, id, 2, config, null, send), "");
      const paid = await readOrder(root, id);
      assert.equal(paid.record.received, sandbox ? 0 : 110.05);
      assert.equal(paid.record.invoice?.status, "succeeded");
      assert.ok(await processPayment(root, id, 3, config, null, send));
    } finally {
      for (const name of await readdir(dir)) await unlink(path.join(dir, name));
      await rmdir(dir);
      await rmdir(root);
    }
  });
}
