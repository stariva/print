"use client";

import { useActionState, useState } from "react";
import { printerStates, type Resource } from "./resources";
import { saveInventory } from "./workshop-actions";

export function ResourceForm({
  kind,
  entry,
  version,
}: {
  kind: Resource["kind"];
  entry?: Resource;
  version: number;
}) {
  const [error, action, pending] = useActionState(saveInventory, "");
  const material = kind === "material";
  const [values, setValues] = useState({
    name: entry?.name ?? "",
    rate: entry ? String(entry.rate) : "",
    color: entry?.kind === "material" ? entry.color : "#738d75",
    received: entry?.kind === "material" ? String(entry.received) : "",
    threshold: entry?.kind === "material" ? String(entry.threshold) : "100",
    state: entry?.kind === "printer" ? String(entry.state) : printerStates[0],
  });
  function field(key: keyof typeof values) {
    return {
      name: key,
      value: values[key],
      onChange: (
        event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
      ) => {
        setValues({ ...values, [key]: event.target.value });
      },
    };
  }
  return (
    <form action={action} className="px-5 pb-5 pt-2">
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="id" value={entry?.id ?? ""} />
      <input type="hidden" name="version" value={version} />
      <fieldset
        disabled={pending}
        className="grid gap-4 text-sm sm:grid-cols-2 [&_input]:mt-1 [&_input]:h-11 [&_input]:w-full [&_input]:rounded-lg [&_input]:border [&_input]:bg-white [&_input]:p-2"
      >
        <label className="min-w-0 sm:col-span-2">
          {material ? "Материал и цвет" : "Название принтера"}
          <input
            required
            maxLength={80}
            placeholder={material ? "PLA · Шалфей" : "Принтер №1"}
            {...field("name")}
          />
        </label>
        <label className="min-w-0">
          {material ? "Цена за кг, ₽" : "Затраты за час, ₽"}
          <input
            required
            type="number"
            min={0}
            max={100000}
            step="0.01"
            {...field("rate")}
          />
        </label>
        {material ? (
          <>
            <label>
              Оттенок
              <input type="color" {...field("color")} />
            </label>
            <label className="min-w-0">
              Всего поступило, г
              <input
                required
                type="number"
                min={0}
                max={100000000}
                {...field("received")}
              />
            </label>
            <label className="min-w-0">
              Предупредить при остатке, г
              <input
                required
                type="number"
                min={0}
                max={1000000}
                {...field("threshold")}
              />
            </label>
            {entry && (
              <button
                type="button"
                className="text-left font-semibold text-primary underline underline-offset-4"
                onClick={() =>
                  setValues({
                    ...values,
                    received: String(Number(values.received) + 1000),
                  })
                }
              >
                + 1 кг к поступлениям
              </button>
            )}
          </>
        ) : (
          <label>
            Статус
            <select
              className="mt-1 h-11 w-full rounded-lg border bg-white px-2"
              {...field("state")}
            >
              {printerStates.map((state) => (
                <option key={state}>{state}</option>
              ))}
            </select>
          </label>
        )}
      </fieldset>
      {error && (
        <p role="alert" className="mt-3 text-sm text-red-800">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="mt-5 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground"
      >
        {pending ? "Сохранение…" : entry ? "Сохранить изменения" : "Добавить"}
      </button>
    </form>
  );
}
