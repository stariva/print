import { logger } from "@acme/config";
import { SiteHeader } from "~/components/layout";
import { OrderEditor } from "./order-editor";
import { finances, rubles } from "./production";
import { readWorkshop } from "./workshop-store";

export async function Workshop() {
  const data = await readWorkshop().catch(() => {
    logger.error("workshop.read_failed");
    return null;
  });
  if (!data)
    return (
      <p className="p-6" role="alert">
        Не удалось открыть папку заказов. Проверьте настройку ORDERS_DIR и права
        доступа.
      </p>
    );
  const { orders, skipped } = data;
  const totals = orders.reduce(
    (sum, { record }) => {
      const { paid, costs } = finances(record);
      sum.paid += paid;
      sum.costs += costs;
      sum.grams += record.grams;
      sum.minutes += record.minutes;
      if (record.stage !== "Отменена" && record.stage !== "Выдана")
        sum.active++;
      return sum;
    },
    { paid: 0, costs: 0, grams: 0, minutes: 0, active: 0 },
  );
  return (
    <>
      <SiteHeader title="Мастерская" />
      <main className="mx-auto w-full max-w-6xl space-y-6 px-4 pb-16 md:px-8">
        <div className="rounded-3xl bg-[#294738] p-6 text-[#fcfbf7] md:p-9">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="font-serif text-4xl">Мастерская</h1>
            <span className="text-sm">
              За всё время · {orders.length} заявок
            </span>
          </div>
          <dl className="mt-8 grid gap-5 sm:grid-cols-3">
            {[
              ["Получено", rubles(totals.paid)],
              ["Затраты", rubles(totals.costs)],
              ["Остаток", rubles(totals.paid - totals.costs)],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-sm text-[#dde6db]">{label}</dt>
                <dd className="text-2xl font-semibold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-6 border-t border-white/20 pt-4 text-sm">
            Пластик: {totals.grams} г · Печать:{" "}
            {Math.floor(totals.minutes / 60)} ч {totals.minutes % 60} мин ·
            Открыто: {totals.active}
          </p>
        </div>
        <p className="text-sm text-muted-foreground">
          Остаток — полученные оплаты за вычетом внесённых затрат, включая
          отменённые заказы. Укажите расходы на упаковку, доставку и налоги в
          прочих затратах. Суммы вводятся за весь заказ.
        </p>
        {skipped > 0 && (
          <p role="alert">
            Не удалось прочитать заявок: {skipped}. Итоги неполные.
          </p>
        )}
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold">Заявки</h2>
          <a href="/" className="text-sm underline underline-offset-4">
            Обновить
          </a>
        </div>
        {!orders.length && !skipped && (
          <p className="rounded-2xl border border-dashed p-8 text-center">
            Здесь появятся заказы с витрины и индивидуальные заявки.
          </p>
        )}
        <div className="space-y-3">
          {orders.map((order) => (
            <details key={order.id} className="rounded-2xl border bg-card">
              <summary className="cursor-pointer p-4">
                <span className="break-words font-semibold">{order.name}</span>{" "}
                · {order.record.stage}
                <span className="float-right ml-2 font-medium">
                  {order.total === undefined
                    ? "По запросу"
                    : rubles(Math.round(order.total * 100))}
                </span>
                <span className="mt-1 block text-sm text-muted-foreground">
                  № {order.id.slice(0, 8)} ·{" "}
                  {new Date(order.created).toLocaleString("ru-RU", {
                    timeZone: "Europe/Moscow",
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}{" "}
                  МСК
                </span>
              </summary>
              <div className="grid gap-6 border-t p-4 lg:grid-cols-2">
                <div className="min-w-0 space-y-3 text-sm [overflow-wrap:anywhere]">
                  <p className="font-medium">{order.contact}</p>
                  {order.delivery && <p>Доставка: {order.delivery}</p>}
                  {order.items?.map((item, index) => (
                    <div
                      key={`${index}-${item.title}`}
                      className="rounded-xl bg-muted p-3"
                    >
                      <strong>
                        {item.title} · {item.qty} шт. ·{" "}
                        {rubles(Math.round(item.subtotal * 100))}
                      </strong>
                      <p className="mt-1 text-muted-foreground">
                        {item.details}
                      </p>
                    </div>
                  ))}
                  <p className="whitespace-pre-wrap">{order.note}</p>
                  {order.attachment && <p>Вложение: {order.attachment}</p>}
                </div>
                <OrderEditor
                  id={order.id}
                  version={order.version}
                  record={order.record}
                />
              </div>
            </details>
          ))}
        </div>
      </main>
    </>
  );
}
