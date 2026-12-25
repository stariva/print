"use client";

import { categories, colors, type Listing, unitPrice } from "@acme/catalog";
import { startTransition, useActionState, useState } from "react";
import { saveProduct } from "./catalog-actions";
import { rubles } from "./production";

type Props = {
  catalog: { entries: Listing[]; version: number };
  suggestion?: number;
};

export function CatalogEditor({ catalog, suggestion }: Props) {
  const [selected, setSelected] = useState<number | null>(null);
  const [saved, setSaved] = useState(false);
  const [search, setSearch] = useState("");
  const { entries, version } = catalog;
  const published = entries.filter((entry) => entry.published).length;
  const entry = selected === null ? undefined : entries[selected];
  const visible = entries
    .map((product, id) => ({ product, id }))
    .filter(({ product }) =>
      `${product.name} ${product.category}`
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
    );
  const [error, action, pending] = useActionState(
    async (previous: string, form: FormData) => {
      const result = await saveProduct(previous, form);
      if (!result) {
        setSelected(null);
        setSaved(true);
      }
      return result;
    },
    "",
  );
  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 pb-16 md:px-8">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h1 className="font-serif text-4xl">Каталог</h1>
        <p className="text-sm text-muted-foreground">
          На витрине: {published} · Черновики: {entries.length - published}
        </p>
      </div>
      {suggestion && (
        <p className="rounded-xl bg-muted p-4">
          Цена из калькулятора: <strong>{rubles(suggestion)}</strong>. Выберите
          товар или создайте новый.
        </p>
      )}
      {saved && (
        <p role="status" className="rounded-xl bg-muted p-4">
          Товар сохранён. Изменения видны после обновления витрины.
        </p>
      )}
      <div className="grid items-start gap-6 lg:grid-cols-[2fr_3fr]">
        <div className="min-w-0 space-y-3">
          <button
            type="button"
            disabled={pending}
            className="w-full rounded-full bg-primary px-5 py-3 font-semibold text-white"
            onClick={() => {
              setSelected(null);
              setSaved(false);
            }}
          >
            + Новый товар
          </button>
          <input
            type="search"
            aria-label="Найти товар"
            placeholder="Название или категория"
            className="w-full rounded-xl border bg-white p-3"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <div className="max-h-96 space-y-2 overflow-auto lg:max-h-[65vh]">
            {visible.map(({ product, id }) => (
              <button
                type="button"
                key={id}
                disabled={pending}
                aria-pressed={selected === id}
                className="flex w-full items-center justify-between gap-3 rounded-xl border bg-card p-4 text-left aria-pressed:border-primary aria-pressed:bg-muted"
                onClick={() => {
                  setSelected(id);
                  setSaved(false);
                }}
              >
                <span className="min-w-0 wrap-anywhere">
                  <strong>{product.name}</strong>
                  <span className="mt-1 block text-sm text-muted-foreground">
                    {product.category} ·{" "}
                    {product.published ? "На витрине" : "Черновик"}
                  </span>
                </span>
                <span className="shrink-0 tabular-nums">
                  {rubles(unitPrice(product))}
                </span>
              </button>
            ))}
            {!visible.length && <p>Товары не найдены.</p>}
          </div>
        </div>
        <form
          key={`${selected}-${version}`}
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            startTransition(() => action(form));
          }}
          className="min-w-0 space-y-5 rounded-2xl border bg-card p-5"
        >
          <h2 className="font-serif text-2xl">
            {entry ? "Карточка товара" : "Новый товар"}
          </h2>
          <input type="hidden" name="version" value={version} />
          <input type="hidden" name="id" value={selected ?? "new"} />
          <ProductFields
            entry={entry}
            suggestion={suggestion}
            pending={pending}
          />
          <datalist id="categories">
            {[
              ...new Set([...categories, ...entries.map((e) => e.category)]),
            ].map((category) => (
              <option key={category} value={category} />
            ))}
          </datalist>
          {error && (
            <p role="alert" className="text-sm text-red-800">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={pending}
            className="rounded-full bg-primary px-5 py-3 text-white"
          >
            {pending ? "Сохраняем…" : "Сохранить товар"}
          </button>
        </form>
      </div>
    </main>
  );
}

function ProductFields({
  entry,
  suggestion,
  pending,
}: {
  entry?: Listing;
  suggestion?: number;
  pending: boolean;
}) {
  const [values, set] = useState({
    name: entry?.name ?? "",
    category: entry?.category ?? "",
    description: entry?.description ?? "",
    price: entry
      ? String(entry.price / 100)
      : suggestion
        ? String(suggestion / 100)
        : "",
    discount: String(entry?.discount ?? 0),
    sizes: entry?.sizes.join(", ") ?? "",
    colors: entry?.colors ?? [1],
    published: entry?.published ?? false,
  });
  const [photo, setPhoto] = useState<File | null>(null);
  const [problem, setProblem] = useState("");
  const input = "mt-1 block w-full rounded-lg border bg-background p-2.5";
  const current = Math.round(Number(values.price) * 100);
  const promotion = Number(values.discount);
  return (
    <fieldset
      disabled={pending}
      className="grid min-w-0 gap-4 text-sm sm:grid-cols-2"
    >
      <label className="min-w-0">
        Название
        <input
          required
          maxLength={100}
          className={input}
          name="name"
          value={values.name}
          onChange={(e) => set({ ...values, name: e.target.value })}
        />
      </label>
      <label className="min-w-0">
        Категория
        <input
          required
          maxLength={40}
          className={input}
          name="category"
          list="categories"
          placeholder="Выберите или введите новую"
          value={values.category}
          onChange={(e) => set({ ...values, category: e.target.value })}
        />
      </label>
      <label className="sm:col-span-2">
        Описание
        <textarea
          rows={3}
          name="description"
          maxLength={1200}
          className={input}
          value={values.description}
          onChange={(e) => set({ ...values, description: e.target.value })}
        />
      </label>
      <label>
        Цена за штуку, ₽
        <input
          type="number"
          name="price"
          min={0.01}
          max={1000000}
          step={0.01}
          required
          className={input}
          value={values.price}
          onChange={(e) => set({ ...values, price: e.target.value })}
        />
      </label>
      <label>
        Скидка, %
        <input
          type="number"
          name="discount"
          min={0}
          max={99}
          required
          className={input}
          value={values.discount}
          onChange={(e) => set({ ...values, discount: e.target.value })}
        />
      </label>
      <div className="flex flex-wrap justify-between gap-2 sm:col-span-2">
        {current > 0 && promotion >= 0 && promotion < 100 && (
          <strong>
            На витрине:{" "}
            {rubles(unitPrice({ price: current, discount: promotion }))}
          </strong>
        )}
        {suggestion && (
          <button
            type="button"
            className="underline"
            onClick={() =>
              set({ ...values, price: String(suggestion / 100), discount: "0" })
            }
          >
            Применить {rubles(suggestion)} без скидки
          </button>
        )}
      </div>
      <label className="sm:col-span-2">
        Размеры через запятую (до 12 вариантов)
        <input
          name="sizes"
          className={input}
          placeholder="Например: 40 мм, 60 мм"
          value={values.sizes}
          onChange={(e) => set({ ...values, sizes: e.target.value })}
        />
      </label>
      <fieldset className="grid grid-cols-2 gap-2 sm:col-span-2">
        <legend className="mb-2">Доступные цвета</legend>
        {values.colors.map((index) => (
          <input key={index} type="hidden" name="colors" value={index} />
        ))}
        {colors.map((color, index) => (
          <label key={color} className="flex items-center gap-2">
            <input
              type="checkbox"
              className="size-4 accent-primary"
              value={index}
              checked={values.colors.includes(index)}
              onChange={(e) =>
                set({
                  ...values,
                  colors: e.target.checked
                    ? [...values.colors, index]
                    : values.colors.filter((i) => i !== index),
                })
              }
            />
            {color}
          </label>
        ))}
      </fieldset>
      <div className="min-w-0 sm:col-span-2">
        {entry?.photo && (
          <img
            className="mb-2 size-24 rounded-xl object-cover"
            alt="Текущее фото"
            src={`/api/catalog/${entry.photo}`}
          />
        )}
        <label>
          Фотография · JPEG, PNG, WebP до 5 МБ
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className={input}
            name="photo"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file && file.size > 5 * 1024 * 1024) {
                event.target.value = "";
                setProblem("Выберите файл до 5 МБ.");
                setPhoto(null);
              } else {
                setProblem("");
                setPhoto(file ?? null);
              }
            }}
          />
        </label>
        {photo && <p className="wrap-anywhere">Выбрано: {photo.name}</p>}
        {problem && <p role="alert">{problem}</p>}
      </div>
      <label className="flex items-center gap-2 font-semibold sm:col-span-2">
        <input
          className="size-4 accent-primary"
          type="checkbox"
          name="published"
          checked={values.published}
          onChange={(e) => set({ ...values, published: e.target.checked })}
        />
        Показывать на витрине
      </label>
    </fieldset>
  );
}
