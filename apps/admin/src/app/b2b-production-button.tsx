"use client";

import { useActionState } from "react";
import { moveB2BToProduction } from "./workshop-actions";

export function B2BProductionButton({ id }: { id: string }) {
  const [message, action, pending] = useActionState(moveB2BToProduction, "");
  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50"
      >
        {pending ? "Передача…" : "Передать в производство"}
      </button>
      {message && (
        <span className="text-sm text-destructive" role="alert">
          {message}
        </span>
      )}
    </form>
  );
}
