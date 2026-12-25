"use client";

import { useState } from "react";
import {
  type clientHistory,
  formatDay,
  moscowDay,
  phoneDigits,
} from "./planning";
import { rubles } from "./production";

export function Clients({
  clients,
}: {
  clients: ReturnType<typeof clientHistory>;
}) {
  const [search, setSearch] = useState("");
  const [repeat, setRepeat] = useState(false);
  const query = search.trim().toLowerCase();
  const digits = phoneDigits(query);
  const visible = clients.filter(
    (client) =>
      (!repeat || client.orders.length > 1) &&
      client.orders.some(
        (order) =>
          [order.name, order.contact, order.key].some((value) =>
            value.toLowerCase().includes(query),
          ) ||
          (digits && phoneDigits(order.contact).includes(digits)),
      ),
  );
  return (
    <>
      <h1 className="font-serif text-4xl">Клиенты</h1>
      <div className="flex flex-wrap items-center gap-4">
        <input
          aria-label="Поиск клиентов"
          type="search"
          placeholder="Имя, контакт или номер заказа"
          className="min-w-0 flex-auto rounded-xl border bg-card px-4 py-3"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <label className="flex items-center gap-2 text-sm">
          <input
            className="size-4 accent-primary"
            type="checkbox"
            checked={repeat}
            onChange={(event) => setRepeat(event.target.checked)}
          />
          Две заявки и больше
        </label>
      </div>
      <p className="text-sm text-muted-foreground" role="status">
        Показано: {visible.length} из {clients.length}. История объединена по
        телефону, почте или @нику.
      </p>
      {!visible.length && (
        <p className="rounded-xl border border-dashed p-6">
          {clients.length
            ? "По заданным условиям клиентов нет."
            : "Клиенты появятся после первой заявки."}
        </p>
      )}
      <div className="space-y-3">
        {visible.map((client) => (
          <details
            key={client.orders[0]?.key}
            className="rounded-2xl border bg-card"
          >
            <summary className="p-5">
              <strong className="wrap-anywhere">{client.name}</strong>
              <span className="ml-2 break-all text-sm text-muted-foreground">
                {client.contact}
              </span>
              <span className="mt-2 block text-sm">
                Заявок: {client.orders.length} · Получено: {rubles(client.paid)}
              </span>
            </summary>
            <div className="divide-y border-t">
              {client.orders.map((order) => (
                <a
                  key={order.key}
                  href={`/?section=orders&order=${order.key}`}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 hover:bg-muted"
                >
                  <div className="min-w-0">
                    <p className="text-sm text-muted-foreground">
                      {formatDay(moscowDay(new Date(order.created)))} · №{" "}
                      {order.key.slice(0, 8)} · {order.stage}
                    </p>
                    <p className="wrap-break-word font-medium">{order.title}</p>
                  </div>
                  <span className="text-sm">
                    Получено {rubles(order.paid)} →
                  </span>
                </a>
              ))}
            </div>
          </details>
        ))}
      </div>
    </>
  );
}
