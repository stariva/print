"use client";

import { useActionState } from "react";
import { b2bStatuses } from "./b2b-statuses";
import { saveB2BStatus } from "./workshop-actions";

export function B2BStatusForm({
  id,
  status,
  quotedTotalCents,
}: {
  id: string;
  status: string;
  quotedTotalCents: number | null;
}) {
  const [message, action, pending] = useActionState(saveB2BStatus, "");
  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="id" value={id} />
      <label className="sr-only" htmlFor={`status-${id}`}>
        Статус заявки
      </label>
      <select
        id={`status-${id}`}
        name="status"
        defaultValue={status}
        disabled={pending}
        className="rounded-lg border bg-background p-2 text-sm"
      >
        {b2bStatuses.map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
      <label className="text-sm">
        <span className="sr-only">Сумма предложения, ₽</span>
        <input
          name="quotedTotal"
          type="number"
          min={0}
          max={10000000}
          step="0.01"
          defaultValue={quotedTotalCents === null ? "" : quotedTotalCents / 100}
          placeholder="Сумма, ₽"
          disabled={pending}
          className="w-32 rounded-lg border bg-background p-2"
        />
      </label>
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50"
      >
        {pending ? "Сохранение…" : "Сохранить"}
      </button>
      {message && (
        <span className="text-sm text-destructive" role="alert">
          {message}
        </span>
      )}
    </form>
  );
}
