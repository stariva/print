"use client";

import { useState } from "react";
import { type FinancialRow, report } from "./finance-model";
import { formatDay } from "./planning";
import { PriceCalculator } from "./price-calculator";
import { rubles } from "./production";
import type { Resource } from "./resources";

function percent(value: number | null) {
  return value === null
    ? "—"
    : `${value.toLocaleString("ru-RU", { maximumFractionDigits: 1 })}%`;
}

export function Finance({
  rows,
  today,
  resources,
}: {
  rows: FinancialRow[];
  today: string;
  resources: Resource[];
}) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [calculator, showCalculator] = useState(false);
  const start = `${today.slice(0, 7)}-01`;
  const previousEnd = new Date(Date.parse(start) - 86400000)
    .toISOString()
    .slice(0, 10);
  const presets = [
    ["Этот месяц", start, today],
    ["Прошлый месяц", `${previousEnd.slice(0, 7)}-01`, previousEnd],
    ["Всё время", "", ""],
  ] as const;
  const invalid = Boolean(from && to && from > to);
  const summary = report(rows, from, to);
  const peak = summary.periods.reduce(
    (max, row) => Math.max(max, row.paid, row.costs),
    1,
  );
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-serif text-4xl">Финансы</h1>
        <button
          type="button"
          className="rounded-full bg-primary px-5 py-3 text-sm font-semibold text-white"
          onClick={() => showCalculator(!calculator)}
        >
          {calculator ? "Вернуться к отчёту" : "Рассчитать цену"}
        </button>
      </div>
      <div hidden={!calculator}>
        <PriceCalculator resources={resources} />
      </div>
      {!calculator && (
        <>
          <div className="flex flex-wrap items-center gap-2">
            {presets.map(([name, a, b]) => (
              <button
                key={name}
                type="button"
                aria-pressed={from === a && to === b}
                onClick={() => {
                  setFrom(a);
                  setTo(b);
                }}
                className="rounded-lg border px-3 py-2 text-sm aria-pressed:border-primary aria-pressed:bg-muted"
              >
                {name}
              </button>
            ))}
            <div className="flex flex-wrap gap-2 text-sm lg:ml-auto">
              <label>
                С{" "}
                <input
                  type="date"
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                  className="rounded-lg border bg-card p-2"
                />
              </label>
              <label>
                По{" "}
                <input
                  type="date"
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                  className="rounded-lg border bg-card p-2"
                />
              </label>
            </div>
          </div>
          <p className="text-sm text-muted-foreground">
            Период определяется датой создания заказа (МСК), а не датой платежа.
            Показаны текущие оплаты и затраты, включая отменённые заказы.
          </p>
          {invalid ? (
            <p role="alert">Дата начала должна быть не позже даты окончания.</p>
          ) : !summary.count ? (
            <p className="rounded-2xl border border-dashed p-8 text-center">
              Нет заявок за выбранный период.
            </p>
          ) : (
            <>
              <section
                className="rounded-3xl bg-primary p-6 text-primary-foreground md:p-8"
                aria-label="Итоги"
              >
                <dl className="grid gap-5 sm:grid-cols-3">
                  {[
                    ["Получено", rubles(summary.paid)],
                    ["Затраты", rubles(summary.costs)],
                    ["Остаток", rubles(summary.balance)],
                  ].map(([name, value]) => (
                    <div key={name} className="min-w-0 wrap-anywhere">
                      <dt className="text-sm text-[#dde6db]">{name}</dt>
                      <dd className="mt-1 text-2xl font-semibold tabular-nums">
                        {value}
                      </dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 border-t border-white/25 pt-4 text-sm">
                  <span>Заявок: {summary.count}</span>
                  <span>С оплатой: {summary.paidOrders}</span>
                  <span>
                    Средняя оплата на заказ:{" "}
                    {summary.average === null ? "—" : rubles(summary.average)}
                  </span>
                  <span>
                    Маржа по внесённым затратам: {percent(summary.margin)}
                  </span>
                </div>
              </section>
              {summary.missingCosts > 0 && (
                <p
                  role="status"
                  className="rounded-xl bg-amber-50 p-4 text-sm text-amber-950"
                >
                  Заказов с оплатой, но без затрат: {summary.missingCosts}.
                  Маржа может быть завышена.
                </p>
              )}
              <div className="grid items-start gap-4 lg:grid-cols-[3fr_2fr]">
                <section className="min-w-0 rounded-2xl border bg-card p-5">
                  <h2 className="text-lg font-semibold">Оплаты и затраты</h2>
                  <p className="my-3 text-sm">
                    <span className="text-primary">● Оплаты</span> ·{" "}
                    <span className="text-[#98532c]">● Затраты</span>
                  </p>
                  <div className="max-h-80 space-y-4 overflow-y-auto pr-2">
                    {summary.periods.map((bucket) => (
                      <div key={bucket.date} className="space-y-1.5">
                        <p className="text-sm font-semibold">
                          {formatDay(bucket.date)}
                        </p>
                        {(
                          [
                            ["Оплаты", bucket.paid, "bg-primary"],
                            ["Затраты", bucket.costs, "bg-[#ba7248]"],
                          ] as const
                        ).map(([label, amount, color]) => (
                          <div
                            key={label}
                            className="flex items-center justify-between gap-2 text-xs tabular-nums"
                          >
                            <span className="sr-only">{label}</span>
                            <div className="h-2 flex-1 rounded-full bg-muted">
                              <div
                                className={`h-full rounded-full ${color}`}
                                style={{ width: `${(amount / peak) * 100}%` }}
                              />
                            </div>
                            <span className="min-w-20 text-right">
                              {rubles(amount)}
                            </span>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                </section>
                <section className="rounded-2xl border bg-card p-5">
                  <h2 className="text-lg font-semibold">Структура затрат</h2>
                  <dl className="mt-3 divide-y">
                    {(
                      [
                        ["Пластик", summary.material],
                        ["Печать", summary.printing],
                        ["Прочие", summary.other],
                      ] as const
                    ).map(([label, amount]) => (
                      <div
                        key={label}
                        className="flex flex-wrap justify-between gap-2 py-3 text-sm"
                      >
                        <dt>{label}</dt>
                        <dd>
                          {rubles(amount)} ·{" "}
                          {percent(
                            summary.costs
                              ? (100 * amount) / summary.costs
                              : null,
                          )}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </section>
              </div>
              <section className="rounded-2xl border bg-card p-5">
                <h2 className="text-lg font-semibold">
                  Изделия по остатку после затрат
                </h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  В рейтинге {summary.ranked} из {summary.count} заказов. Только
                  выданные заказы с одним наименованием, оплатой и внесёнными
                  затратами.
                </p>
                <ol className="mt-3 divide-y">
                  {summary.products.map((product) => (
                    <li
                      key={product.title}
                      className="flex flex-wrap justify-between gap-3 py-3"
                    >
                      <div className="min-w-0 wrap-anywhere">
                        {product.title} · {product.quantity} шт.
                      </div>
                      <strong
                        className={
                          product.balance < 0 ? "text-red-800" : "text-primary"
                        }
                      >
                        {rubles(product.balance)} ·{" "}
                        {percent((product.balance * 100) / product.paid)}
                      </strong>
                    </li>
                  ))}
                </ol>
              </section>
            </>
          )}
        </>
      )}
    </>
  );
}
