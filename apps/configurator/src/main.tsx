import {
  Check,
  ChevronDown,
  Download,
  Expand,
  Layers,
  Minus,
  MoveDiagonal,
  Palette,
  Plus,
  RotateCcw,
  Ruler,
  Shapes,
  ShoppingBag,
  ShoppingCart,
  SlidersHorizontal,
  Sprout,
  Tag,
  Trash2,
  TreePine,
  Type,
  X,
} from "lucide-react";
import {
  type FormEvent,
  type ReactNode,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import {
  type Design,
  details,
  dimension,
  fonts,
  type Item,
  icons,
  initial,
  lineTotal,
  money,
  palette,
  price,
  products,
  sizes,
  weights,
  year,
} from "./config/pricingConfig";
import { Preview, png, Shape } from "./Preview";
import "./style.css";

const panels = [
  ["Форма", "Форма изделия", Shapes],
  ["Размер", "Размер и крепление", MoveDiagonal],
  ["Надпись", "Надпись и шрифт", Type],
  ["Цвета", "Цвета и рамка", Palette],
  ["Опции", "Материал и дополнения", SlidersHorizontal],
] as const;
function Select({
  label,
  options,
  value,
  set,
}: {
  label: string;
  options: string[];
  value: number;
  set: (n: number) => void;
}) {
  return (
    <label>
      {label}
      <div className="relative">
        <select value={value} onChange={(e) => set(+e.target.value)}>
          {options.map((v, i) => (
            <option key={v} value={i}>
              {v}
            </option>
          ))}
        </select>
        <ChevronDown className="chev" size={17} />
      </div>
    </label>
  );
}
function Count({ d, set }: { d: Design; set: (v: number) => void }) {
  const min = products[d.cat].min;
  const [v, edit] = useState(String(d.q));
  useEffect(() => edit(String(d.q)), [d.q]);
  return (
    <div className="count">
      <button
        type="button"
        aria-label="Уменьшить"
        disabled={d.q <= min}
        onClick={() => set(d.q - 1)}
      >
        <Minus />
      </button>
      <input
        aria-label="Количество"
        inputMode="numeric"
        min={min}
        onFocus={(e) => e.target.select()}
        value={v}
        onBlur={() => {
          const n = Math.max(min, +v);
          edit(String(n));
          if (n !== d.q) set(n);
        }}
        onChange={(e) => {
          const s = e.target.value;
          if (/^\d*$/.test(s) && Number.isSafeInteger(+s) && +s <= 999) {
            edit(s);
            if (+s >= min) set(+s);
          }
        }}
      />
      <button
        type="button"
        disabled={d.q >= 999}
        aria-label="Увеличить"
        onClick={() => set(d.q + 1)}
      >
        <Plus />
      </button>
    </div>
  );
}
const key = "stariva-cart-v1";

function OrderDialog({
  children,
  label,
  close,
  opener,
  dismissOnBackdrop = false,
}: {
  children: ReactNode;
  label: string;
  close: () => void;
  opener: HTMLElement | null;
  dismissOnBackdrop?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => {
      dialog?.close();
      opener?.focus();
    };
  }, [opener]);

  return (
    <dialog
      ref={ref}
      className="overlay"
      aria-label={label}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onPointerUp={(event) => {
        if (dismissOnBackdrop && event.target === event.currentTarget) close();
      }}
    >
      {children}
    </dialog>
  );
}
export function App({
  onAdd,
  customization,
}: {
  customization?: Design;
  onAdd?: (item: Item) => void;
}) {
  const [d, change] = useState(initial(0)),
    [panel, selectPanel] = useState(0),
    [scale, toggle] = useState(false),
    [zoom, expand] = useState(false),
    [open, drawer] = useState(false),
    [busy, wait] = useState(false),
    [exportError, warnExport] = useState(""),
    [storageError, warnStorage] = useState(""),
    [checkoutError, warnCheckout] = useState(""),
    [result, done] = useState({ id: "", demo: "" });
  const [cart, update] = useState<Item[]>(() => {
    try {
      if (onAdd) return [];
      return JSON.parse(localStorage.getItem(key) || "[]");
    } catch {
      return [];
    }
  });
  const [, refresh] = useState(0);
  const opener = useRef<HTMLElement | null>(null);
  const drafts = useRef(new Map<number, Design>());
  function switchDesign(next: Design, tab = 0) {
    drafts.current.set(d.cat, d);
    change(next);
    selectPanel(tab);
    warnExport("");
    toggle(false);
  }
  const settings = useRef<HTMLElement>(null);
  function openPanel(index: number) {
    selectPanel(index);
    const editor = settings.current;
    const preview = editor?.previousElementSibling;
    if (!editor || !preview || !window.matchMedia("(max-width: 959px)").matches)
      return;
    const offset =
      editor.getBoundingClientRect().top -
      preview.getBoundingClientRect().height;
    if (offset < 0) window.scrollBy({ top: offset, behavior: "instant" });
  }
  const textField = useRef<HTMLInputElement>(null);
  const loadCustomization = useEffectEvent((next: Design) =>
    switchDesign(next, 2),
  );
  useLayoutEffect(() => {
    if (customization) loadCustomization(customization);
  }, [customization]);
  useLayoutEffect(() => {
    if (d !== customization) return;
    const frame = requestAnimationFrame(() => {
      textField.current?.focus({ preventScroll: true });
      textField.current?.select();
    });
    return () => cancelAnimationFrame(frame);
  }, [customization, d]);
  useEffect(() => {
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented) expand(false);
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, []);
  useEffect(() => {
    document.fonts
      .load(weights[d.font] + ' 100px "' + fonts[d.font] + '"', d.text + d.note)
      .then(() => refresh((v) => v + 1));
  }, [d.font, d.text, d.note]);
  useEffect(() => {
    document.body.style.overflow = open || zoom || result.id ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open, zoom, result]);
  const set = (v: Partial<Design>) => change({ ...d, ...v });
  const p = products[d.cat],
    limit = p.limits[d.size],
    long = d.text.length > limit || d.note.length > limit;
  const invalid = long
    ? "Сократите текст до " + limit + " символов"
    : d.bg === d.fg
      ? "Текст сольётся с основой — выберите контрастный цвет"
      : !d.text.trim()
        ? "Введите надпись"
        : "";
  const { discountedUnit, total, next, discount, savings, orderFee } = price(d);
  const offer = next ? { qty: next[0], ...price({ ...d, q: next[0] }) } : null;
  function save(items: Item[]) {
    update(items);
    try {
      localStorage.setItem(key, JSON.stringify(items));
      warnStorage("");
    } catch {
      warnStorage(
        "Не хватает места для сохранения корзины. Оформите заказ до перезагрузки.",
      );
    }
  }
  async function exportImage(add: boolean, trigger?: HTMLElement) {
    wait(true);
    try {
      const image = await png(d, scale);
      if (add) {
        warnExport("");
        if (onAdd) {
          onAdd({ ...d, png: image });
          return;
        }
        save([...cart, { ...d, png: image }]);
        opener.current = trigger ?? null;
        drawer(true);
      } else {
        const a = document.createElement("a");
        a.href = image;
        a.download = "StarivaPrint.png";
        a.click();
        warnExport("");
      }
    } catch {
      warnExport("Не удалось создать PNG. Обновите страницу.");
    } finally {
      wait(false);
    }
  }
  async function checkout(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    wait(true);
    warnCheckout("");
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...Object.fromEntries(new FormData(e.currentTarget)),
          items: cart,
        }),
      });
      if (!res.ok) throw Error();
      done(await res.json());
      save([]);
      drawer(false);
    } catch {
      warnCheckout("Не удалось подтвердить отправку. Корзина сохранена.");
    } finally {
      wait(false);
    }
  }
  function field(k: "text" | "note", name: string) {
    return (
      <label>
        {name}
        <span
          className={
            d[k].length > limit
              ? "bad float-right"
              : "float-right text-gray-500"
          }
        >
          {d[k].length} / {limit}
        </span>
        <input
          ref={k === "text" ? textField : undefined}
          onFocus={(event) => {
            if (d[k] === p.sample) event.currentTarget.select();
          }}
          maxLength={limit}
          value={d[k]}
          onChange={(e) => set({ [k]: e.target.value })}
        />
      </label>
    );
  }
  return (
    <>
      <header>
        <div className="wrap flex items-center justify-between">
          <div className="brand">
            <Layers size={32} strokeWidth={2.5} />
            Stariva<span>Print</span>
          </div>
          <nav aria-label="Тип изделия">
            {products.map((v, i) => {
              const Icon = [Tag, Sprout, TreePine][i];
              return (
                <button
                  type="button"
                  key={i}
                  aria-pressed={i === d.cat}
                  onClick={() => {
                    if (d.cat !== i) {
                      switchDesign(drafts.current.get(i) ?? initial(i));
                      if (!onAdd) window.scrollTo(0, 0);
                    }
                  }}
                >
                  <Icon size={20} />
                  {v.name}
                </button>
              );
            })}
          </nav>
          {!onAdd && (
            <button
              type="button"
              className="bag"
              onClick={(event) => {
                opener.current = event.currentTarget;
                drawer(true);
              }}
            >
              <ShoppingBag size={20} />
              Корзина <b>{cart.length}</b>
            </button>
          )}
        </div>
      </header>
      <main className="wrap">
        <div className="heading">
          {onAdd && (
            <span className="current-size">
              {p.name} · {dimension(d)}
            </span>
          )}
          <h1>Конфигуратор</h1>
          <button
            type="button"
            aria-label="Сбросить настройки"
            onClick={() => {
              switchDesign(initial(d.cat));
            }}
          >
            <RotateCcw size={16} />
            Сбросить
          </button>
        </div>
        <div className="layout">
          <aside>
            <div className={"card preview " + (zoom ? "zoom" : "")}>
              <div className="scene">
                <Preview d={d} scale={scale} />
                <span className="measure">{dimension(d)}</span>
                <button
                  type="button"
                  className="expand"
                  aria-label={zoom ? "Закрыть превью" : "Развернуть превью"}
                  onClick={() => expand(!zoom)}
                >
                  {zoom ? <X /> : <Expand />}
                </button>
              </div>
              <div className="tools">
                <button
                  type="button"
                  onClick={() => toggle(!scale)}
                  aria-pressed={scale}
                >
                  <Ruler size={19} />
                  Масштаб
                  <i className={scale ? "on" : ""} />
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => exportImage(false)}
                >
                  <Download size={18} />
                  Скачать PNG
                </button>
              </div>
            </div>
            <div className="summary">
              <strong>{p.shapes[d.shape]}</strong>
              <span>{p.mount[d.mount]}</span>
              <span>
                {palette[d.bg][0]} · {palette[d.fg][0]}
              </span>
            </div>
          </aside>
          <article ref={settings} className="card settings">
            <div className="tabs" role="group" aria-label="Настройки изделия">
              {panels.map(([label, title, Icon], i) => (
                <button
                  type="button"
                  key={title}
                  aria-pressed={i === panel}
                  onClick={() => openPanel(i)}
                >
                  <Icon size={20} />
                  {label}
                </button>
              ))}
            </div>
            <section className="step" key={panel}>
              <h2>{panels[panel][1]}</h2>
              {panel === 0 && (
                <>
                  <div className="choices">
                    {p.shapes.map((name, i) => (
                      <button
                        type="button"
                        key={i}
                        title={name}
                        aria-pressed={d.shape === i}
                        onClick={() =>
                          set({
                            shape: i,
                            mount:
                              d.cat === 1
                                ? i === 4
                                  ? 2
                                  : d.mount === 2
                                    ? 0
                                    : d.mount
                                : d.mount,
                          })
                        }
                      >
                        <Shape cat={d.cat} shape={i} />
                        {name === "Скруглённый прямоугольник"
                          ? "Скруглённый"
                          : name}
                        {i === d.shape && (
                          <b>
                            <Check size={12} strokeWidth={3} />
                          </b>
                        )}
                      </button>
                    ))}
                  </div>
                </>
              )}
              {panel === 1 && (
                <>
                  <div className="choices sizes">
                    {sizes.map((s, i) => (
                      <button
                        type="button"
                        key={i}
                        aria-pressed={i === d.size}
                        onClick={() => set({ size: i })}
                      >
                        <strong>{s}</strong>
                        {dimension(d, i)}
                        {p.labels && <small>{p.labels[i]}</small>}
                      </button>
                    ))}
                  </div>
                  <Select
                    label="Крепление"
                    options={p.mount}
                    value={d.mount}
                    set={(mount) =>
                      set({
                        mount,
                        ...(d.cat === 1
                          ? {
                              shape:
                                mount === 2 ? 4 : d.shape === 4 ? 0 : d.shape,
                            }
                          : {}),
                      })
                    }
                  />
                  {long && <p className="bad">{invalid}</p>}
                </>
              )}
              {panel === 2 && (
                <>
                  {field("text", p.field)}
                  {d.cat === 1 && (
                    <>
                      {field("note", "Год / заметка (необязательно)")}
                      <Select
                        label="Иконка"
                        options={icons}
                        value={d.icon}
                        set={(icon) => set({ icon })}
                      />
                    </>
                  )}
                  {d.cat === 2 && (
                    <label>
                      <input
                        type="checkbox"
                        checked={d.year}
                        onChange={() => set({ year: !d.year })}
                      />
                      Добавить год ({year})
                    </label>
                  )}
                  <div className="option-label">Шрифт</div>
                  <div
                    role="group"
                    aria-label="Шрифт"
                    className="flex flex-wrap gap-2"
                  >
                    {fonts.map((f, i) => (
                      <button
                        type="button"
                        className="chip"
                        key={f}
                        style={{ fontFamily: f, fontWeight: weights[i] }}
                        aria-pressed={i === d.font}
                        onClick={() => set({ font: i })}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </>
              )}
              {panel === 3 && (
                <>
                  {(["bg", "fg"] as const).map((k) => (
                    <div key={k}>
                      <div className="option-label">
                        {k === "bg" ? "Основа" : "Текст и рамка"}
                        <small className="float-right">
                          {palette[d[k]][0]}
                        </small>
                      </div>
                      <div
                        className="swatches"
                        role="group"
                        aria-label={k === "bg" ? "Основа" : "Текст и рамка"}
                      >
                        {palette.map(([name, color], i) => (
                          <button
                            type="button"
                            className="color"
                            key={name}
                            title={name}
                            aria-label={name}
                            aria-pressed={i === d[k]}
                            style={{ color }}
                            onClick={() => set({ [k]: i })}
                          />
                        ))}
                      </div>
                    </div>
                  ))}
                  {d.bg === d.fg && <p className="bad">{invalid}</p>}
                  <label>
                    <input
                      type="checkbox"
                      checked={d.frame}
                      onChange={() => set({ frame: !d.frame })}
                    />
                    Рельефная рамка по краю
                  </label>
                </>
              )}
              {panel === 4 && (
                <>
                  <Select
                    label="Материал"
                    options={p.materials.map(([n, v]) =>
                      v ? n + " (+" + money(v) + ")" : n,
                    )}
                    value={d.material}
                    set={(material) => set({ material })}
                  />
                  {d.cat === 1 ? (
                    <p className="notice">
                      Не выгорает на солнце и не боится морозов
                    </p>
                  ) : (
                    <>
                      <Select
                        label="Фурнитура"
                        options={p.extras.map(
                          (n, i) =>
                            n + (i ? " (+" + money(p.extra) + "/шт.)" : ""),
                        )}
                        value={d.extra}
                        set={(extra) => set({ extra })}
                      />
                      <label>
                        <input
                          type="checkbox"
                          checked={d.gift}
                          onChange={() => set({ gift: !d.gift })}
                        />
                        {p.option} (+{money(p.fee)}
                        {p.once ? " за заказ" : "/шт."})
                      </label>
                    </>
                  )}
                </>
              )}
            </section>
            <div className="price">
              <div className="row">
                <strong>Количество</strong>
                <small>от {p.min} шт.</small>
              </div>
              <div className="row quantities">
                <Count d={d} set={(q) => set({ q })} />
                {p.quick.map((q) => (
                  <button
                    type="button"
                    key={q}
                    aria-pressed={q === d.q}
                    onClick={() => set({ q })}
                  >
                    {q}
                  </button>
                ))}
              </div>
              <div className="row totals">
                <div>
                  <small>{money(discountedUnit)} / шт.</small>
                  {discount > 0 && <b className="discount">−{discount}%</b>}
                  <h2 aria-live="polite">{money(total)}</h2>
                </div>
                <button
                  type="button"
                  className="cta"
                  disabled={busy || !!invalid}
                  onClick={(event) => exportImage(true, event.currentTarget)}
                >
                  <ShoppingCart size={21} />В корзину
                </button>
              </div>
              {orderFee > 0 && (
                <small>
                  Включено: {p.option} — {money(orderFee)} за заказ
                </small>
              )}
              {savings > 0 && (
                <p className="savings">
                  Экономия за тираж: {money(savings)}
                  {!offer && " · Максимальная скидка"}
                </p>
              )}
              {offer && (
                <button
                  type="button"
                  className="tier-offer"
                  onClick={() => set({ q: offer.qty })}
                >
                  <span>
                    {offer.qty} шт. за {money(offer.total)} · −{offer.discount}%
                    <small>
                      {offer.total === total
                        ? "Больше изделий за ту же сумму"
                        : offer.total < total
                          ? `На ${money(total - offer.total)} дешевле текущего тиража`
                          : `${money(offer.discountedUnit)} / шт.`}
                    </small>
                  </span>
                  <strong>+{offer.qty - d.q} шт.</strong>
                </button>
              )}
              {invalid && (
                <button
                  type="button"
                  className="bad"
                  onClick={() => openPanel(!long && d.bg === d.fg ? 3 : 2)}
                >
                  {invalid}
                </button>
              )}
              {exportError && (
                <p className="bad" role="alert">
                  {exportError}
                </p>
              )}
              {storageError && (
                <p className="bad" role="alert">
                  {storageError}
                </p>
              )}
            </div>
          </article>
        </div>
      </main>
      {open && (
        <OrderDialog
          label="Корзина"
          close={() => drawer(false)}
          opener={opener.current}
          dismissOnBackdrop
        >
          <div className="drawer">
            <div className="row">
              <h2>Корзина</h2>
              <button
                type="button"
                aria-label="Закрыть"
                onClick={() => drawer(false)}
              >
                <X />
              </button>
            </div>
            {!cart.length ? (
              <p className="my-8">В корзине пока пусто</p>
            ) : (
              <fieldset disabled={busy}>
                {cart.map((item, i) => (
                  <div className="item" key={i}>
                    <img src={item.png} alt={item.text} />
                    <div>
                      <div className="row">
                        <strong>{products[item.cat].name}</strong>
                        <button
                          type="button"
                          aria-label="Удалить"
                          onClick={() => save(cart.filter((_, j) => j !== i))}
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                      <small>{details(item)}</small>
                      <div className="row mt-3">
                        <Count
                          d={item}
                          set={(q) =>
                            save(
                              cart.map((v, j) => (i === j ? { ...v, q } : v)),
                            )
                          }
                        />
                        <b>{money(lineTotal(cart, i))}</b>
                      </div>
                    </div>
                  </div>
                ))}
                <div className="row my-6">
                  <h2>Итого</h2>
                  <h2>
                    {money(
                      cart.reduce((sum, _, i) => sum + lineTotal(cart, i), 0),
                    )}
                  </h2>
                </div>
                <form onSubmit={checkout}>
                  <label>
                    Имя
                    <input
                      required
                      name="name"
                      pattern=".*\S.*"
                      maxLength={100}
                    />
                  </label>
                  <label>
                    Телефон или ник в Telegram
                    <input
                      required
                      name="contact"
                      pattern=".*\S.*"
                      maxLength={100}
                    />
                  </label>
                  <label>
                    Способ доставки
                    <select name="delivery">
                      {["СДЭК", "Почта России", "Ozon", "Самовывоз"].map(
                        (v) => (
                          <option key={v}>{v}</option>
                        ),
                      )}
                    </select>
                  </label>
                  <label>
                    Комментарий к заказу
                    <textarea name="comment" maxLength={700} />
                  </label>
                  <p className="bad">{storageError}</p>
                  <p className="bad">{checkoutError}</p>
                  <button type="submit" className="cta w-full mt-5">
                    {busy ? "Отправляем…" : "Оформить заказ"}
                  </button>
                </form>
              </fieldset>
            )}
          </div>
        </OrderDialog>
      )}
      {result.id && (
        <OrderDialog
          label="Результат заказа"
          close={() => done({ id: "", demo: "" })}
          opener={opener.current}
        >
          <div className="card modal">
            <h2>
              {result.demo
                ? "Демо-заказ создан"
                : "Заказ №" + result.id + " отправлен"}
            </h2>
            {result.demo && (
              <>
                <p className="notice">
                  Демо-режим. Заявка не отправлена в Telegram.
                </p>
                <div className="whitespace-pre-wrap my-5">{result.demo}</div>
              </>
            )}
            <button
              type="button"
              className="cta mt-4 w-full"
              onClick={() => done({ id: "", demo: "" })}
            >
              Готово
            </button>
          </div>
        </OrderDialog>
      )}
    </>
  );
}
