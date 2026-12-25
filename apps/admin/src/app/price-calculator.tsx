import { useState } from "react";
import { recommend } from "./finance-model";
import { rubles } from "./production";
import type { Resource } from "./resources";

const defaults = {
  quantity: "1",
  grams: "0",
  perKg: "0",
  minutes: "0",
  perHour: "0",
  other: "0",
  margin: "30",
  fee: "0",
};

const fields = [
  ["quantity", "Тираж, шт.", 100000],
  ["other", "Прочие расходы, ₽", 10000000],
  ["grams", "Пластик, г", 1000000],
  ["perKg", "Цена за кг, ₽", 100000],
  ["minutes", "Печать, мин", 1000000],
  ["perHour", "Затраты за час, ₽", 100000],
  ["margin", "Целевая маржа, %", 100],
  ["fee", "Налоги и комиссии, %", 100],
] as const;

export function PriceCalculator({ resources }: { resources: Resource[] }) {
  const [values, setValues] = useState(defaults);
  const [selected, setSelected] = useState({ material: "", printer: "" });
  const result = recommend({
    quantity: Number(values.quantity),
    grams: Number(values.grams),
    perKg: Number(values.perKg),
    minutes: Number(values.minutes),
    perHour: Number(values.perHour),
    other: Number(values.other),
    margin: Number(values.margin),
    fee: Number(values.fee),
  });
  const empty = Object.values(values).some((value) => value === "");
  return (
    <section className="grid items-start gap-6 lg:grid-cols-[3fr_2fr]">
      <div className="space-y-5 rounded-2xl border bg-card p-5">
        <h2 className="font-serif text-3xl">Цена тиража</h2>
        <p className="text-sm text-muted-foreground">
          Введите расход, время и прочие затраты на весь тираж. Включите работу
          и упаковку. Маржа и процентные удержания считаются от цены продажи.
        </p>
        <div className="grid gap-4 text-sm sm:grid-cols-2 [&_input]:mt-1 [&_input]:w-full [&_input]:rounded-lg [&_input]:border [&_input]:bg-background [&_input]:p-2">
          {(["material", "printer"] as const).map((kind) => {
            const key = kind === "material" ? "perKg" : "perHour";
            const options = resources.filter((r) => r.kind === kind);
            if (!options.length) return null;
            return (
              <label key={kind} className="min-w-0">
                {kind === "material" ? "Материал со склада" : "Принтер"}
                <select
                  className="mt-1 block w-full rounded-lg border bg-background p-2"
                  value={selected[kind]}
                  onChange={(event) => {
                    const entry = options.find(
                      (option) => option.id === event.target.value,
                    );
                    setSelected({ ...selected, [kind]: entry?.id ?? "" });
                    if (entry)
                      setValues({ ...values, [key]: String(entry.rate) });
                  }}
                >
                  <option value="">Свой тариф</option>
                  {options.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.name}
                    </option>
                  ))}
                </select>
              </label>
            );
          })}
          {fields.map(([name, label, max]) => (
            <label key={name} className="min-w-0">
              {label}
              <input
                type="number"
                min={name === "quantity" ? 1 : 0}
                max={max}
                step={
                  name === "quantity" || name === "grams" || name === "minutes"
                    ? 1
                    : 0.01
                }
                value={values[name]}
                required
                onFocus={(event) => event.target.select()}
                onChange={(event) => {
                  setValues({ ...values, [name]: event.target.value });
                  if (name === "perKg" || name === "perHour")
                    setSelected({
                      ...selected,
                      [name === "perKg" ? "material" : "printer"]: "",
                    });
                }}
              />
            </label>
          ))}
        </div>
        <button
          type="button"
          className="text-sm underline underline-offset-4"
          onClick={() => {
            setValues(defaults);
            setSelected({ material: "", printer: "" });
          }}
        >
          Сбросить расчёт
        </button>
      </div>
      <div
        className="space-y-5 rounded-3xl bg-primary p-6 text-primary-foreground"
        aria-live="polite"
      >
        <h2 className="text-sm">Рекомендуемая цена за штуку</h2>
        {empty ? (
          <p>Заполните все поля.</p>
        ) : "error" in result ? (
          <p>{result.error}</p>
        ) : (
          <>
            <strong className="block wrap-anywhere font-serif text-4xl">
              {rubles(result.unit)}
            </strong>
            <dl className="space-y-3 border-t border-white/30 pt-5">
              {(
                [
                  ["Стоимость тиража", result.total],
                  ["Себестоимость", result.costs],
                  ["Налоги и комиссии", result.deductions],
                  ["Расчётный остаток", result.balance],
                ] as const
              ).map(([title, cents]) => (
                <div
                  key={title}
                  className="flex flex-wrap justify-between gap-2"
                >
                  <dt>{title}</dt>
                  <dd className="font-semibold tabular-nums">
                    {rubles(cents)}
                  </dd>
                </div>
              ))}
            </dl>
            {result.unit <= 100000000 && (
              <a
                className="inline-block rounded-full bg-white px-5 py-3 text-sm font-semibold text-primary"
                href={`/?section=catalog&price=${result.unit}`}
              >
                Перенести цену в каталог →
              </a>
            )}
          </>
        )}
        <p className="text-sm text-[#dde6db]">
          Цена округляется вверх до копейки. Расчёт не изменяет цены витрины,
          заказы и остатки на складе.
        </p>
      </div>
    </section>
  );
}
