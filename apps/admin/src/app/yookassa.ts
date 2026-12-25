import { randomUUID } from "node:crypto";
import { z } from "zod";
import { readOrder, savePayment } from "./order-store";
import { type Invoice, invoice } from "./production";

type Config = { shop: string; secret: string; returnUrl: string };
const responseSchema = z.object({
  id: z.string().regex(/^[a-zA-Z0-9-]{1,64}$/),
  status: z.enum(["pending", "succeeded", "canceled"]),
  amount: z.object({ value: z.string(), currency: z.literal("RUB") }),
  recipient: z.object({ account_id: z.string() }),
  metadata: z.object({ order_id: z.string(), invoice_id: z.string() }),
  confirmation: z
    .object({ confirmation_url: z.url({ protocol: /^https$/ }).optional() })
    .nullish(),
  paid: z.boolean(),
  test: z.boolean(),
  refunded_amount: z.object({ value: z.string() }).optional(),
});

async function requestPayment(
  config: Config,
  id: string,
  bill: Invoice,
  send: typeof fetch,
) {
  const value = (bill.goods + bill.shipping).toFixed(2);
  const url = "https://api.yookassa.ru/v3/payments";
  const headers = new Headers({
    Authorization: `Basic ${Buffer.from(`${config.shop}:${config.secret}`).toString("base64")}`,
  });
  const init: RequestInit = {
    headers,
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(15000),
  };
  if (!bill.paymentId) {
    headers.set("Content-Type", "application/json");
    headers.set("Idempotence-Key", bill.key);
    init.method = "POST";
    init.body = JSON.stringify({
      amount: { value, currency: "RUB" },
      capture: true,
      confirmation: { type: "redirect", return_url: bill.returnUrl },
      metadata: { order_id: id, invoice_id: bill.key },
      description: `StarivaPrint · заказ №${id.slice(0, 8)} · доставка Ozon`,
    });
  }
  const response = await send(
    bill.paymentId ? `${url}/${encodeURIComponent(bill.paymentId)}` : url,
    init,
  );
  if (!response.ok) throw new Error("YooKassa request failed");
  const data = responseSchema.parse(await response.json());
  if (
    data.metadata.order_id !== id ||
    data.metadata.invoice_id !== bill.key ||
    data.amount.value !== value ||
    data.recipient.account_id !== bill.shop ||
    (bill.paymentId && bill.paymentId !== data.id) ||
    (bill.test !== undefined && bill.test !== data.test) ||
    (data.status === "succeeded" && !data.paid) ||
    (data.refunded_amount && Number(data.refunded_amount.value) !== 0)
  )
    throw new Error("Payment verification failed");
  return {
    ...bill,
    status: data.status,
    test: data.test,
    paymentId: data.id,
    url:
      data.status === "pending"
        ? (data.confirmation?.confirmation_url ?? bill.url)
        : undefined,
  };
}

export async function processPayment(
  root: string,
  id: string,
  version: number,
  config: Config,
  quote: { goods: number; shipping: number } | null,
  send: typeof fetch = fetch,
) {
  const conflict = "Заказ изменился. Обновите страницу.";
  let order = await readOrder(root, id);
  if (order.version !== version) return conflict;
  let bill = order.record.invoice;
  if (quote) {
    if (
      order.record.stage === "Отменена" ||
      order.record.received ||
      (bill &&
        bill.status !== "canceled" &&
        !(bill.test && bill.status === "succeeded"))
    )
      return "У заказа уже есть платёж или он отменён.";
    const result = invoice.safeParse({
      ...quote,
      key: randomUUID(),
      created: new Date().toISOString(),
      shop: config.shop,
      returnUrl: config.returnUrl,
      status: "creating",
    });
    if (!result.success || quote.goods + quote.shipping > 10000000)
      return "Проверьте сумму товаров и доставки.";
    bill = result.data;
    // Persist the idempotence key before making a potentially ambiguous network call.
    if (!(await savePayment(root, order, { ...order.record, invoice: bill })))
      return conflict;
    order = await readOrder(root, id);
    if (order.version !== version + 1 || order.record.invoice?.key !== bill.key)
      return conflict;
  }
  if (
    !bill ||
    bill.shop !== config.shop ||
    bill.status === "canceled" ||
    bill.status === "succeeded"
  )
    return "Проверьте платёж и настройки магазина.";
  if (!bill.paymentId && Date.now() - Date.parse(bill.created) >= 23 * 3600000)
    return "Истёк срок безопасного повтора. Сверьте операцию в кабинете ЮKassa.";
  const updated = await requestPayment(config, id, bill, send);
  const received =
    updated.status === "succeeded" && !updated.test
      ? Number((bill.goods + bill.shipping).toFixed(2))
      : order.record.received;
  if (
    !(await savePayment(root, order, {
      ...order.record,
      invoice: updated,
      received,
    }))
  )
    return conflict;
  return "";
}
