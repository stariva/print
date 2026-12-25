"use client";

import { useActionState, useState } from "react";
import { finances, type Production, rubles, stages } from "./production";
import type { Resource } from "./resources";
import { saveRecord } from "./workshop-actions";

const fields = [
  ["received", "Получено, ₽", 10_000_000],
  ["other", "Прочие затраты, ₽", 10_000_000],
  ["grams", "Пластик, г", 1_000_000],
  ["perKg", "Цена за кг, ₽", 100_000],
  ["minutes", "Факт печати, мин", 1_000_000],
  ["perHour", "Затраты за час, ₽", 100_000],
] as const;

export function OrderEditor({
  id,
  version,
  record,
  resources,
}: {
  id: string;
  version: number;
  record: Production;
  resources: Resource[];
}) {
  const [message, action, pending] = useActionState(saveRecord, "");
  const [draft, setDraft] = useState(record);
  const { costs, balance } = finances(draft);
  const dirty =
    fields.some(([key]) => draft[key] !== record[key]) ||
    draft.stage !== record.stage ||
    draft.due !== record.due ||
    draft.plannedMinutes !== record.plannedMinutes ||
    draft.materialId !== record.materialId ||
    draft.printerId !== record.printerId;
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="version" value={version} />
      <fieldset
        disabled={pending}
        className="grid grid-cols-2 gap-3 text-sm [&_input]:mt-1 [&_input]:w-full [&_input]:rounded-lg [&_input]:border [&_input]:bg-background [&_input]:p-2"
      >
        <label className="col-span-2">
          Статус
          <select
            className="mt-1 block w-full rounded-lg border bg-background p-2"
            name="stage"
            value={draft.stage}
            onChange={(e) =>
              setDraft({
                ...draft,
                stage: e.target.value as Production["stage"],
              })
            }
          >
            {stages.map((stage) => (
              <option
                key={stage}
                disabled={
                  stage === "Отменена" &&
                  (record.invoice?.status === "pending" ||
                    record.invoice?.status === "creating")
                }
              >
                {stage}
              </option>
            ))}
          </select>
        </label>
        <label className="min-w-0">
          Срок готовности
          <input
            type="date"
            name="due"
            value={draft.due ?? ""}
            onChange={(event) =>
              setDraft({ ...draft, due: event.target.value || undefined })
            }
          />
        </label>
        <label className="min-w-0">
          План печати, мин
          <input
            type="number"
            name="plannedMinutes"
            min={0}
            max={1000000}
            required
            value={
              Number.isNaN(draft.plannedMinutes) ? "" : draft.plannedMinutes
            }
            onFocus={(event) => event.target.select()}
            onChange={(event) =>
              setDraft({ ...draft, plannedMinutes: event.target.valueAsNumber })
            }
          />
        </label>
        {(["material", "printer"] as const).map((kind) => {
          const key = kind === "material" ? "materialId" : "printerId";
          const rate = kind === "material" ? "perKg" : "perHour";
          const options = resources.filter((entry) => entry.kind === kind);
          return (
            <label key={kind} className="min-w-0">
              {kind === "material" ? "Материал" : "Принтер"}
              <select
                name={key}
                className="mt-1 block w-full rounded-lg border bg-background p-2"
                value={draft[key] ?? ""}
                onChange={(event) => {
                  const entry = options.find(
                    (option) => option.id === event.target.value,
                  );
                  setDraft({
                    ...draft,
                    [key]: entry?.id,
                    [rate]: entry?.rate ?? draft[rate],
                  });
                }}
              >
                <option value="">Без привязки</option>
                {options.map((entry) => (
                  <option key={entry.id} value={entry.id}>
                    {entry.name}
                    {entry.kind === "printer" ? ` · ${entry.state}` : ""}
                  </option>
                ))}
              </select>
            </label>
          );
        })}
        <p className="col-span-2 text-xs text-muted-foreground">
          Выбор подставляет текущий тариф. Введите фактический расход и время, в
          том числе для отменённых заказов.
        </p>
        {fields.map(([key, label, max]) => (
          <label key={key} className="min-w-0">
            {label}
            <input
              name={key}
              type="number"
              readOnly={
                key === "received" &&
                !!record.invoice &&
                record.invoice.status !== "canceled"
              }
              required
              min={0}
              max={max}
              step={key === "grams" || key === "minutes" ? 1 : 0.01}
              value={Number.isNaN(draft[key]) ? "" : draft[key]}
              onFocus={(e) => e.target.select()}
              onChange={(e) =>
                setDraft({ ...draft, [key]: e.target.valueAsNumber })
              }
            />
          </label>
        ))}
      </fieldset>
      <div className="flex flex-wrap justify-between gap-2 text-sm tabular-nums">
        {Number.isFinite(balance) ? (
          <>
            <span>Себестоимость: {rubles(costs)}</span>
            <strong>Остаток: {rubles(balance)}</strong>
          </>
        ) : (
          "Заполните все поля"
        )}
      </div>
      <button
        className="rounded-full bg-primary px-5 py-2 text-primary-foreground disabled:opacity-50"
        disabled={pending || !dirty}
        type="submit"
      >
        {pending ? "Сохранение…" : "Сохранить изменения"}
      </button>
      <p role="status" className="text-sm">
        {message || (!dirty && version > 0 ? "Изменения сохранены" : "")}
      </p>
    </form>
  );
}
