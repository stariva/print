"use client";

import { useState } from "react";
import { formatDay, type Job } from "./planning";
import type { Resource } from "./resources";

function duration(minutes: number) {
  return `${Math.floor(minutes / 60)} ч ${minutes % 60} мин`;
}

export function Queue({
  jobs,
  printers,
  today,
}: {
  jobs: Job[];
  printers: Extract<Resource, { kind: "printer" }>[];
  today: string;
}) {
  const [machine, setMachine] = useState("all");
  const [period, setPeriod] = useState("all");
  const assigned = jobs.filter(
    (job) => machine === "all" || (job.printerId ?? "none") === machine,
  );
  const groups = [
    { id: "all", name: "Все", rows: assigned },
    {
      id: "late",
      name: "Просрочены",
      rows: assigned.filter((job) => job.due && job.due < today),
    },
    {
      id: "today",
      name: "На сегодня",
      rows: assigned.filter((job) => job.due === today),
    },
    {
      id: "later",
      name: "Позже",
      rows: assigned.filter((job) => job.due && job.due > today),
    },
    {
      id: "missing",
      name: "Без срока",
      rows: assigned.filter((job) => !job.due),
    },
  ];
  const visible = groups.find((group) => group.id === period)?.rows ?? [];
  const minutes = visible.reduce((sum, job) => sum + job.plannedMinutes, 0);
  const unplanned = visible.filter((job) => !job.plannedMinutes).length;
  const byId = new Map(printers.map((printer) => [printer.id, printer]));
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-serif text-4xl">Производство</h1>
        <select
          className="max-w-full rounded-xl border bg-card px-4 py-3"
          value={machine}
          aria-label="Принтер"
          onChange={(event) => setMachine(event.target.value)}
        >
          <option value="all">Все принтеры</option>
          <option value="none">Не назначен</option>
          {printers.map((printer) => (
            <option key={printer.id} value={printer.id}>
              {printer.name} · {printer.state}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-wrap gap-2">
        {groups.map((group) => (
          <button
            type="button"
            key={group.id}
            aria-pressed={group.id === period}
            onClick={() => setPeriod(group.id)}
            className="rounded-lg border px-3 py-2 text-sm hover:border-primary aria-pressed:bg-primary aria-pressed:text-white"
          >
            {group.name} · {group.rows.length}
          </button>
        ))}
      </div>
      <div role="status" className="rounded-2xl bg-muted p-5">
        <strong>План печати: {duration(minutes)}</strong>
        {unplanned > 0 && <span> · Без оценки: {unplanned}</span>}
        <p className="mt-1 text-sm text-muted-foreground">
          Новые заявки и заказы в работе. Сначала ближайшие сроки. Сегодня{" "}
          {formatDay(today)}, МСК.
        </p>
      </div>
      {!visible.length && (
        <p className="rounded-xl border border-dashed p-6">
          В этой очереди нет заказов.
        </p>
      )}
      <div className="divide-y rounded-2xl border bg-card">
        {visible.map((job) => {
          const printer = job.printerId ? byId.get(job.printerId) : undefined;
          return (
            <a
              key={job.key}
              href={`/?section=orders&order=${job.key}`}
              className="grid items-center gap-3 p-5 hover:bg-muted sm:grid-cols-[9rem_1fr_11rem]"
            >
              <div className="text-sm">
                <strong
                  className={
                    job.due && job.due < today ? "text-red-800" : "text-primary"
                  }
                >
                  {job.due ? formatDay(job.due) : "Без срока"}
                </strong>
                <p>{job.due && job.due < today ? "Просрочен" : job.stage}</p>
              </div>
              <div className="min-w-0 wrap-anywhere">
                <strong>{job.title}</strong>
                <p className="mt-1 text-sm text-muted-foreground">
                  № {job.key.slice(0, 8)} · {job.name}
                </p>
              </div>
              <div className="min-w-0 text-sm wrap-anywhere">
                <p>{printer?.name ?? "Принтер не назначен"}</p>
                {printer?.state === "Обслуживание" && (
                  <strong className="text-amber-900">На обслуживании</strong>
                )}
                <p className="text-muted-foreground">
                  {job.plannedMinutes
                    ? duration(job.plannedMinutes)
                    : "Без оценки"}{" "}
                  →
                </p>
              </div>
            </a>
          );
        })}
      </div>
    </>
  );
}
