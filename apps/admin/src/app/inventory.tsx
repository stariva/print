import { rubles } from "./production";
import { ResourceForm } from "./resource-form";
import type { Resource } from "./resources";

export function Inventory({
  kind,
  inventory,
  usage,
}: {
  kind: Resource["kind"];
  inventory: { version: number; resources: Resource[] };
  usage: Map<string, number>;
}) {
  const material = kind === "material";
  const entries = inventory.resources.filter((entry) => entry.kind === kind);
  const title = material ? "Склад пластика" : "Принтеры";
  const add = material ? "Добавить материал" : "Добавить принтер";
  return (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="font-serif text-4xl">{title}</h1>
        <span className="text-sm text-muted-foreground">
          Позиций: {entries.length}
        </span>
      </div>
      <p className="max-w-3xl text-sm text-muted-foreground">
        {material
          ? "Остаток — все поступления минус фактический расход в связанных заказах. Для каждого цвета заведите отдельную позицию."
          : "Наработка складывается из времени печати в связанных заказах. Статус оборудования меняется вручную."}{" "}
        Новые тарифы не меняют стоимость уже сохранённых заказов.
      </p>
      <details
        key={`new-${inventory.version}`}
        open={!entries.length}
        className="rounded-2xl border bg-muted"
      >
        <summary className="p-5 font-semibold text-primary">{add}</summary>
        <ResourceForm kind={kind} version={inventory.version} />
      </details>
      <div className="grid items-start gap-4 md:grid-cols-2">
        {entries.map((entry) => {
          const used = usage.get(entry.id) ?? 0;
          const remaining =
            entry.kind === "material" ? entry.received - used : 0;
          return (
            <article
              key={entry.id}
              className="min-w-0 rounded-2xl border bg-card"
            >
              <div className="space-y-4 p-5">
                <div className="flex items-center gap-3">
                  {entry.kind === "material" && (
                    <span
                      aria-hidden="true"
                      className="size-9 shrink-0 rounded-full border-8 shadow-inner"
                      style={{
                        borderColor: entry.color,
                        outline: "1px solid #d2dacf",
                      }}
                    />
                  )}
                  <h2 className="min-w-0 wrap-break-word text-lg font-semibold">
                    {entry.name}
                  </h2>
                </div>
                {entry.kind === "material" ? (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <strong className="text-2xl tabular-nums">
                        {remaining} г
                      </strong>
                      {remaining <= entry.threshold && (
                        <span className="rounded-full bg-amber-100 px-3 py-1 text-sm text-amber-950">
                          {remaining < 0
                            ? "Расход больше поступлений"
                            : "Пора пополнить"}
                        </span>
                      )}
                    </div>
                    <meter
                      className="block w-full"
                      aria-label="Остаток материала"
                      min={0}
                      max={entry.received || 1}
                      value={Math.max(0, remaining)}
                    />
                    <p className="text-sm text-muted-foreground">
                      Расход: {used} г из {entry.received} г ·{" "}
                      {rubles(Math.round(entry.rate * 100))}/кг
                    </p>
                  </>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <strong className="text-2xl tabular-nums">
                        {Math.floor(used / 60)} ч {used % 60} мин
                      </strong>
                      <span className="rounded-full bg-muted px-3 py-1 text-sm">
                        {entry.state}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Затраты за час: {rubles(Math.round(entry.rate * 100))}
                    </p>
                  </>
                )}
              </div>
              <details className="border-t">
                <summary className="px-5 py-3 text-sm font-semibold text-primary">
                  {material
                    ? "Пополнить или изменить"
                    : "Изменить статус или тариф"}
                </summary>
                <ResourceForm
                  key={inventory.version}
                  kind={kind}
                  entry={entry}
                  version={inventory.version}
                />
              </details>
            </article>
          );
        })}
      </div>
    </>
  );
}
