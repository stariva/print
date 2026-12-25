"use client";

import { useActionState, useState } from "react";
import { paymentAction } from "./payment-action";
import { type Invoice, rubles } from "./production";

const statuses = {
  creating: "Запрос отправлен · требуется проверка",
  pending: "Ожидает оплаты",
  succeeded: "Оплата подтверждена",
  canceled: "Платёж отменён",
};

export function PaymentPanel({
  id,
  version,
  bill,
  total,
  quantity,
  company,
  due,
  enabled,
  blocked,
}: {
  id: string;
  version: number;
  bill?: Invoice;
  total?: number;
  quantity?: number;
  company?: string;
  due?: string;
  enabled: boolean;
  blocked: boolean;
}) {
  const [error, action, pending] = useActionState(paymentAction, "");
  const [goods, setGoods] = useState(total?.toFixed(2) ?? "");
  const [shipping, setShipping] = useState("0");
  const [copied, setCopied] = useState("");
  const create =
    !bill ||
    bill.status === "canceled" ||
    (bill.status === "succeeded" && bill.test);
  const cents = Math.round(Number(goods) * 100);
  const sum = cents + Math.round(Number(shipping) * 100);
  return (
    <section className="space-y-3 rounded-xl border p-4">
      <strong>Оплата · ЮKassa</strong>
      {bill && (
        <div className="space-y-2">
          <p>
            {bill.test ? "Тест · " : ""}
            {statuses[bill.status]} ·{" "}
            {rubles(Math.round((bill.goods + bill.shipping) * 100))}
          </p>
          <p>
            Товары: {rubles(Math.round(bill.goods * 100))} · Ozon:{" "}
            {rubles(Math.round(bill.shipping * 100))}
          </p>
          {bill.test && <p>Тестовый платёж не учитывается в финансах.</p>}
          {bill.url && bill.status === "pending" && (
            <>
              <a
                className="block underline"
                href={bill.url}
                target="_blank"
                rel="noreferrer"
              >
                Открыть ссылку ЮKassa
              </a>
              <button
                type="button"
                className="font-semibold text-primary underline"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(bill.url!);
                    setCopied("Ссылка скопирована");
                  } catch {
                    setCopied("Скопируйте адрес ссылки вручную.");
                  }
                }}
              >
                Скопировать ссылку для клиента
              </button>
              <p role="status">{copied}</p>
            </>
          )}
        </div>
      )}
      {!enabled && (
        <p>Создание ссылок отключено. Настройте магазин ЮKassa на сервере.</p>
      )}
      {(enabled || quantity) &&
        (create ? !blocked : bill?.status !== "succeeded") && (
          <form action={action} className="space-y-3">
            <input name="id" type="hidden" value={id} />
            <input name="version" type="hidden" value={version} />
            <input
              name="action"
              type="hidden"
              value={create ? "create" : "check"}
            />
            {create && (
              <>
                <label className="block">
                  Согласованная сумма за изделия, ₽
                  <input
                    type="number"
                    required
                    step="0.01"
                    min="0.01"
                    max="10000000"
                    name="goods"
                    value={goods}
                    onChange={(event) => setGoods(event.target.value)}
                    className="mt-1 w-full rounded-lg border bg-background p-2"
                  />
                </label>
                {quantity && cents > 0 && (
                  <p>
                    За штуку в среднем: {rubles(Math.round(cents / quantity))}
                  </p>
                )}
                <label className="block">
                  Доставка Ozon, ₽
                  <input
                    type="number"
                    required
                    step="0.01"
                    min="0"
                    max="10000000"
                    name="shipping"
                    value={shipping}
                    onChange={(event) => setShipping(event.target.value)}
                    className="mt-1 w-full rounded-lg border bg-background p-2"
                  />
                </label>
                <p>
                  Итого: <strong>{rubles(sum)}</strong>
                </p>
                {company &&
                  quantity &&
                  cents > 0 &&
                  Number(shipping) >= 0 &&
                  shipping !== "" && (
                    <label className="block">
                      Предложение для клиента
                      <textarea
                        readOnly
                        rows={7}
                        onFocus={(event) => event.target.select()}
                        className="mt-1 w-full rounded-lg border bg-background p-3"
                        value={[
                          `StarivaPrint · предложение для ${company}`,
                          `Тираж: ${quantity} шт. · в среднем ${rubles(Math.round(cents / quantity))} за штуку`,
                          `Изделия: ${rubles(cents)}`,
                          `Доставка в ПВЗ Ozon: ${rubles(sum - cents)}`,
                          `Стоимость с доставкой: ${rubles(sum)}`,
                          `Срок готовности: ${due ?? "по согласованию"}`,
                          "Оплата по ссылке ЮKassa после согласования макета.",
                        ].join("\n")}
                      />
                    </label>
                  )}
                {enabled && (
                  <p>
                    Сохраните изменения заказа перед созданием ссылки. Отправьте
                    ссылку клиенту самостоятельно.
                  </p>
                )}
              </>
            )}
            {enabled && (
              <button
                type="submit"
                disabled={pending}
                className="rounded-full bg-primary px-4 py-2 text-white"
              >
                {pending
                  ? "Запрос в ЮKassa…"
                  : create
                    ? "Создать ссылку на оплату"
                    : bill?.status === "creating"
                      ? "Повторить запрос"
                      : "Проверить оплату"}
              </button>
            )}
          </form>
        )}
      {error && (
        <p role="alert" className="text-red-800">
          {error}
        </p>
      )}
    </section>
  );
}
