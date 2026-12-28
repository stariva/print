import { logger } from "@acme/config";
import { env } from "~/env";
import { CabinetB2B } from "./cabinet-b2b";
import { readCabinetB2B } from "./cabinet-b2b-store";
import { Clients } from "./clients";
import { Finance } from "./finance";
import { financialRow } from "./finance-model";
import { Inventory } from "./inventory";
import { OrderEditor } from "./order-editor";
import { PaymentPanel } from "./payment-panel";
import { clientHistory, formatDay, moscowDay, printQueue } from "./planning";
import { finances, rubles } from "./production";
import { Queue } from "./queue";
import { resourceUsage } from "./resources";
import { readWorkshop } from "./workshop-store";

export async function Workshop({
  section,
  orderKey,
}: {
  section:
    | "overview"
    | "orders"
    | "business"
    | "material"
    | "printer"
    | "clients"
    | "queue"
    | "finance";
  orderKey?: string;
}) {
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
  const { orders, skipped, inventory } = data;
  const cabinet =
    section === "business"
      ? await readCabinetB2B()
      : { rows: [], failed: false };
  const usage = resourceUsage(orders);
  const warning = skipped > 0 && (
    <p role="alert">
      Не удалось прочитать заявок: {skipped}. Итоги и остатки неполные.
    </p>
  );
  if (section === "finance") {
    return (
      <main className="mx-auto max-w-6xl space-y-6 px-4 pb-16 md:px-8">
        {warning}
        <Finance
          rows={orders.map(financialRow)}
          today={moscowDay(new Date())}
          resources={inventory.resources}
        />
      </main>
    );
  }
  if (section === "clients" || section === "queue") {
    const summary = (order: (typeof orders)[number]) => ({
      key: order.id.slice(0, 18),
      created: order.created,
      name: order.name,
      stage: order.record.stage,
      title: order.business
        ? `${order.business.company} · ${order.business.quantity} шт.`
        : order.items
            ?.map((item) => `${item.title} × ${item.qty}`)
            .join(", ") || "Индивидуальный заказ",
    });
    return (
      <main className="mx-auto max-w-6xl space-y-6 px-4 pb-16 md:px-8">
        {warning}
        {section === "clients" ? (
          <Clients
            clients={clientHistory(
              orders.map((order) => ({
                ...summary(order),
                contact: order.contact,
                paid: finances(order.record).paid,
              })),
            )}
          />
        ) : (
          <Queue
            today={moscowDay(new Date())}
            printers={inventory.resources.filter((r) => r.kind === "printer")}
            jobs={printQueue(
              orders
                .filter(
                  (order) => !order.business || order.record.stage !== "Новая",
                )
                .map((order) => ({
                  ...summary(order),
                  printerId: order.record.printerId,
                  plannedMinutes: order.record.plannedMinutes,
                  due: order.record.due,
                })),
            )}
          />
        )}
      </main>
    );
  }
  if (section === "material" || section === "printer") {
    return (
      <main className="mx-auto max-w-6xl space-y-6 px-4 pb-16 md:px-8">
        {warning}
        <Inventory kind={section} inventory={inventory} usage={usage} />
      </main>
    );
  }
  const low = inventory.resources.filter(
    (r) =>
      r.kind === "material" &&
      r.received - (usage.get(r.id) ?? 0) <= r.threshold,
  );
  const available = inventory.resources.filter(
    (r) => r.kind === "printer" && r.state === "Свободен",
  );
  const focused = section === "orders" && Boolean(orderKey);
  const visible =
    section === "business"
      ? orders.filter((order) => order.business)
      : focused
        ? orders.filter((order) => order.id.slice(0, 18) === orderKey)
        : section === "orders"
          ? orders
          : orders
              .filter(
                ({ record }) =>
                  record.stage !== "Выдана" && record.stage !== "Отменена",
              )
              .slice(0, 5);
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
      <main className="mx-auto w-full max-w-6xl space-y-6 px-4 pb-16 md:px-8">
        {section === "overview" && (
          <>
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
                    <dd className="text-2xl font-semibold tabular-nums">
                      {value}
                    </dd>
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
              отменённые заказы. Укажите расходы на упаковку, доставку и налоги
              в прочих затратах. Суммы вводятся за весь заказ.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <a
                href="/?section=material"
                className="rounded-2xl border bg-card p-5 hover:border-primary"
              >
                <strong>Пополнить запас · {low.length}</strong>
                <p className="mt-1 truncate text-sm text-muted-foreground">
                  {low.map((r) => r.name).join(", ") ||
                    "Открыть склад пластика"}
                </p>
              </a>
              <a
                href="/?section=printer"
                className="rounded-2xl border bg-card p-5 hover:border-primary"
              >
                <strong>Свободно принтеров · {available.length}</strong>
                <p className="mt-1 truncate text-sm text-muted-foreground">
                  {available.map((r) => r.name).join(", ") ||
                    "Открыть список оборудования"}
                </p>
              </a>
            </div>
          </>
        )}
        {warning}
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold">
            {section === "business"
              ? "Заявки компаний"
              : focused
                ? "Карточка заказа"
                : section === "orders"
                  ? "Все заказы"
                  : "Последние открытые"}
          </h2>
          <a
            href="/?section=orders"
            className="text-sm underline underline-offset-4"
          >
            {section === "orders" && !focused
              ? "Обновить"
              : `Все заказы (${orders.length})`}
          </a>
        </div>
        {section === "business" && (
          <p className="text-sm text-muted-foreground">
            Согласуйте макет, тираж, цену и доставку. После подтверждения цены
            заказчиком заявка из кабинета передаётся в производство отдельной
            кнопкой; заявки с сайта переводите через статус «В работе».
          </p>
        )}
        {section === "business" && cabinet.failed && (
          <p role="alert" className="rounded-2xl border border-destructive p-4">
            Не удалось прочитать заявки B2B-кабинета из Postgres. Проверьте базу
            и применённые миграции; заявки с публичного сайта показаны ниже.
          </p>
        )}
        {section === "business" && !cabinet.failed && (
          <CabinetB2B rows={cabinet.rows} />
        )}
        {section === "business" && visible.length > 0 && (
          <h3 className="pt-3 text-lg font-semibold">
            Заявки с публичного сайта
          </h3>
        )}
        {!visible.length && !skipped && (
          <p className="rounded-2xl border border-dashed p-8 text-center">
            {section === "business"
              ? "Здесь появятся запросы из раздела «Для бизнеса»."
              : focused
                ? "Заказ не найден."
                : orders.length
                  ? "Нет открытых заявок."
                  : "Здесь появятся заказы с витрины и индивидуальные заявки."}
          </p>
        )}
        <div className="space-y-3">
          {visible.map((order) => (
            <details
              key={order.id}
              open={focused || undefined}
              className="rounded-2xl border bg-card"
            >
              <summary className="cursor-pointer p-4">
                <span className="wrap-break-word font-semibold">
                  {order.business
                    ? `B2B · ${order.business.company} · ${order.business.quantity} шт.`
                    : order.name}
                </span>{" "}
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
                  {order.record.due &&
                    ` · Срок: ${formatDay(order.record.due)}`}
                </span>
              </summary>
              <div className="grid gap-6 border-t p-4 lg:grid-cols-2">
                <div className="min-w-0 space-y-3 text-sm wrap-anywhere">
                  <p className="font-medium">
                    {order.name} · {order.contact}
                  </p>
                  {order.business?.requestedDate && (
                    <p>
                      Желаемая дата: {formatDay(order.business.requestedDate)}
                    </p>
                  )}
                  {order.delivery && (
                    <p>
                      Доставка: {order.delivery} {order.pickupPoint}
                    </p>
                  )}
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
                  {order.attachment && (
                    <a
                      className="block underline"
                      download
                      href={`/api/attachments/${order.id}`}
                    >
                      Скачать вложение: {order.attachment}
                    </a>
                  )}
                  <PaymentPanel
                    company={order.business?.company}
                    due={
                      order.record.due ? formatDay(order.record.due) : undefined
                    }
                    id={order.id}
                    version={order.version}
                    bill={order.record.invoice}
                    total={order.total}
                    quantity={order.business?.quantity}
                    enabled={Boolean(
                      env.YOOKASSA_SHOP_ID &&
                        env.YOOKASSA_SECRET_KEY &&
                        env.YOOKASSA_RETURN_URL,
                    )}
                    blocked={
                      order.record.stage === "Отменена" ||
                      order.record.received > 0
                    }
                  />
                </div>
                <OrderEditor
                  key={order.version}
                  id={order.id}
                  version={order.version}
                  record={order.record}
                  resources={inventory.resources}
                />
              </div>
            </details>
          ))}
        </div>
      </main>
    </>
  );
}
