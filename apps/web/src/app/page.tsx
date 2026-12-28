"use client";
import { categories } from "@acme/catalog";
import {
  ArrowRight,
  ChevronLeft,
  CircleCheck,
  Heart,
  Layers,
  Leaf,
  Menu,
  Search,
  ShoppingBag,
  Sparkles,
  Trash2,
  Truck,
  Undo2,
  WandSparkles,
  X,
} from "lucide-react";
import dynamic from "next/dynamic";
import {
  type FormEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { env } from "~/env";
import { useCatalog } from "./catalog-context";
import { Quantity } from "./designer";
import { matchesProduct, Product } from "./product-card";
import { ProductPhoto } from "./product-photo";
import {
  canOrder,
  cartSummary,
  catalogDesign,
  details,
  type Item,
  item,
  minimum,
  money,
  subtotal,
  title,
} from "./products";
import { StorefrontHero } from "./storefront-hero";

const Configurator = dynamic(
  () => import("~/features/configurator/configurator"),
  { ssr: false },
);

const links = [
  "Конфигуратор",
  "Каталог",
  "Для сада",
  "Новый год",
  "3D-бирки",
  "Доставка",
  "Для бизнеса",
];
const gallery = [
  "Бирка на вязаной сумке",
  "Снежинка на ёлке",
  "Таблички на грядке",
  "Пряные травы на окне",
];
const benefits = [
  [
    "Экологичный и прочный пластик",
    "Для домашнего уюта и переменчивой погоды в саду.",
  ],
  ["Ваш дизайн без переплат", "Соберите изделие без долгих согласований."],
  ["Идеальная детализация", "Аккуратная печать и приятная на ощупь фактура."],
  [
    "Доставка через Ozon",
    "Бережно упакуем и отправим в согласованный пункт выдачи Ozon.",
  ],
];
function Logo() {
  return (
    <a className="logo" href="#top">
      <img src="/mark.svg" alt="" />
      Stariva<span>Print</span>
    </a>
  );
}
type Receipt = {
  id: string;
  demo?: string;
  notification?: "sent" | "demo" | "failed" | "pending";
};

function Form({
  business = false,
  items,
  children,
  done,
}: {
  business?: boolean;
  items?: Item[];
  children?: ReactNode;
  done: (receipt: Receipt, submitted?: Item[]) => void;
}) {
  const catalog = useCatalog();
  const [busy, set] = useState(false),
    [error, fail] = useState("");
  const attempt = useRef<{ id: string; body: FormData; items?: Item[] }>(null);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy || (items && !items.length)) return;
    const form = e.currentTarget;
    for (const key of ["name", "contact"]) {
      const input = form.elements.namedItem(key) as HTMLInputElement;
      if (input.value.trim().length < (key === "name" ? 1 : 4)) {
        input.setCustomValidity(
          key === "name"
            ? "Укажите имя"
            : "Укажите телефон или аккаунт для связи",
        );
        input.reportValidity();
        return;
      }
    }
    if (attempt.current?.items !== items) attempt.current = null;
    if (!attempt.current) {
      const body = new FormData(form);
      body.set("delivery", "Ozon");
      if (items) {
        body.set("items", JSON.stringify(items));
        body.set("catalogVersion", String(catalog.version));
      }
      attempt.current = { id: crypto.randomUUID(), body, items };
    }
    const submitted = attempt.current;
    set(true);
    fail("");
    try {
      const r = await fetch("/api/orders", {
        method: "POST",
        headers: { "Idempotency-Key": submitted.id },
        body: submitted.body,
      });
      if (!r.ok) {
        if (r.status === 409) {
          attempt.current = null;
          fail(
            "Каталог изменился. Обновите страницу и проверьте товары и цены перед оформлением.",
          );
          return;
        }
        if (
          r.status === 400 ||
          (await r.json().catch(() => null))?.error === "save_failed"
        ) {
          attempt.current = null;
          fail(
            r.status === 400
              ? "Проверьте введённые данные и параметры заказа."
              : "Не удалось сохранить заказ. Попробуйте позже.",
          );
          return;
        }
        throw Error();
      }
      const receipt: Receipt = await r.json();
      attempt.current = null;
      form.reset();
      done(receipt, submitted.items);
    } catch {
      fail("Не удалось получить ответ. Повторите отправку той же заявки.");
    } finally {
      set(false);
    }
  }
  function edit(e: FormEvent<HTMLFormElement>) {
    if (e.target instanceof HTMLInputElement) e.target.setCustomValidity("");
    attempt.current = null;
    fail("");
  }
  if (items) {
    const count = items.reduce((sum, i) => sum + i.qty, 0);
    const { savings, total } = cartSummary(items, catalog);
    return (
      <form className="checkout" onSubmit={submit} onInput={edit}>
        <div className="checkout-scroll">
          <fieldset disabled={busy} className="basket-lines">
            {children}
          </fieldset>
          <fieldset disabled={busy} className="checkout-fields">
            <h3>Оформление заказа</h3>
            <label>
              Ваше имя
              <input
                autoComplete="name"
                name="name"
                required
                maxLength={100}
                placeholder="Как к вам обращаться?"
              />
            </label>
            <label>
              Телефон, Telegram или WhatsApp
              <input
                name="contact"
                autoComplete="tel"
                autoCapitalize="none"
                spellCheck={false}
                required
                minLength={4}
                maxLength={120}
                placeholder="+7 или @username"
              />
            </label>
            <label>
              Город и адрес ПВЗ Ozon
              <input
                name="pickupPoint"
                required
                minLength={4}
                maxLength={240}
                placeholder="Город, улица, дом"
              />
            </label>
            <label>
              Комментарий <small>по желанию</small>
              <textarea
                name="note"
                rows={2}
                maxLength={2000}
                placeholder="Пожелания к заказу"
              />
            </label>
            <small>Используем ваши данные для связи по заказу.</small>
          </fieldset>
        </div>
        <div className="checkout-total">
          <div aria-live="polite" aria-atomic="true">
            {savings > 0 && (
              <div className="between checkout-savings">
                <span>Скидки</span>
                <span>−{money(savings)}</span>
              </div>
            )}
            <div className="between">
              <span>Товары · {count} шт.</span>
              <strong>{money(total)}</strong>
            </div>
          </div>
          <small>
            Доставка Ozon рассчитывается отдельно. После согласования пришлём
            ссылку на оплату через ЮKassa.
          </small>
          {error && <p role="alert">{error}</p>}
          <button type="submit" className="primary" disabled={busy}>
            {busy
              ? "Отправляем…"
              : error
                ? "Повторить отправку"
                : "Оформить заказ"}{" "}
            <ArrowRight />
          </button>
        </div>
      </form>
    );
  }

  return (
    <form onSubmit={submit} onInput={edit}>
      {business && (
        <>
          <input type="hidden" name="kind" value="b2b" />
          <label>
            Компания или бренд
            <input
              name="company"
              required
              maxLength={120}
              autoComplete="organization"
              placeholder="Название компании или ИП"
            />
          </label>
          <div className="batch-fields">
            <label>
              Тираж, шт.
              <input
                type="number"
                name="quantity"
                required
                min={1}
                max={100000}
                placeholder="100"
              />
            </label>
            <label>
              Желаемая дата
              <input type="date" name="requestedDate" />
            </label>
          </div>
          <input
            name="pickupPoint"
            aria-label="Город доставки Ozon"
            placeholder="Город доставки Ozon"
            required
            minLength={2}
            maxLength={240}
          />
        </>
      )}
      <input
        required
        name="name"
        maxLength={100}
        placeholder="Ваше имя"
        aria-label="Ваше имя"
      />
      <input
        required
        name="contact"
        minLength={4}
        maxLength={120}
        placeholder={
          business
            ? "Рабочая почта, телефон или Telegram"
            : "Телефон или Telegram / WhatsApp"
        }
        aria-label="Контакт"
      />
      <textarea
        name="note"
        required
        minLength={2}
        maxLength={2000}
        placeholder={
          business
            ? "Что печатаем? Укажите размеры, цвета, требования к логотипу и упаковке."
            : "Расскажите о своей идее"
        }
        aria-label="Описание идеи"
      />
      <label>
        Фото или эскиз до 10 МБ
        <input
          type="file"
          name="file"
          accept=".jpg,.jpeg,.png,.webp,.pdf,.stl"
        />
      </label>
      <small>
        Доставка в ПВЗ Ozon. Оплата через ЮKassa после согласования. Данные
        используем для связи по заявке.
      </small>
      {error && <p role="alert">{error}</p>}
      <button type="submit" disabled={busy} className="primary">
        {busy
          ? "Отправляем…"
          : business
            ? "Запросить расчёт"
            : "Отправить заявку"}
        <ArrowRight />
      </button>
    </form>
  );
}
export default function Home() {
  const catalog = useCatalog();
  const cats = [
    "Все",
    ...new Set([
      ...categories,
      ...catalog.entries.flatMap((entry) => (entry ? [entry.category] : [])),
    ]),
  ];
  const [cartChanged, setCartChanged] = useState(false);
  const [customization, customize] =
    useState<ReturnType<typeof catalogDesign>>();
  const [cart, save] = useState<Item[]>([]),
    [fav, like] = useState<number[]>([]),
    [cat, filter] = useState(0),
    [modal, open] = useState(""),
    [view, setView] = useState({ id: 0, back: "" }),
    [query, search] = useState(""),
    [selected, color] = useState(
      catalog.entries.map((entry) => entry?.colors[0] ?? 0),
    ),
    [ready, start] = useState(false),
    [storageError, setStorageError] = useState(false),
    [order, setReceipt] = useState<Receipt>(),
    [retrying, setRetrying] = useState(false),
    [photo, zoom] = useState(0);
  const [removed, remember] = useState<{ line: Item; index: number }>();
  function undoRemoval() {
    if (!removed) return;
    const next = cart.slice();
    next.splice(removed.index, 0, removed.line);
    save(next);
    remember(undefined);
  }
  const undo = removed && (
    <div className="undo between" role="status">
      Товар удалён
      <button type="button" onClick={undoRemoval}>
        <Undo2 />
        Вернуть
      </button>
    </div>
  );
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    try {
      const data = JSON.parse(localStorage.stariva || "{}");
      const saved: unknown[] = Array.isArray(data.cart) ? data.cart : [];
      const lines = saved.flatMap((value) => {
        const parsed = item.safeParse(value);
        return parsed.success && canOrder(catalog, parsed.data)
          ? [parsed.data]
          : [];
      });
      save(lines);
      setCartChanged(
        lines.length !== saved.length ||
          (lines.some((line) => !line.custom && !line.design) &&
            (data.catalogVersion ?? 0) !== catalog.version),
      );
      like(
        (data.fav || []).filter(
          (id: number) => Number.isInteger(id) && catalog.entries[id],
        ),
      );
    } catch {}
    start(true);
  }, [catalog]);
  useEffect(() => {
    if (ready)
      try {
        localStorage.stariva = JSON.stringify({
          cart,
          fav,
          catalogVersion: catalog.version,
        });
        setStorageError(false);
      } catch {
        setStorageError(true);
      }
  }, [ready, cart, fav, catalog.version]);
  useEffect(() => {
    if (modal) {
      dialog.current?.showModal();
      dialog.current?.scrollTo(0, 0);
      dialog.current
        ?.querySelector<HTMLInputElement>(".catalog-search")
        ?.focus();
    } else dialog.current?.close();
  }, [modal]);
  function add(i: Item) {
    remember(undefined);
    const n = cart.findIndex(
      (x) =>
        x.id === i.id &&
        JSON.stringify(x.custom && { ...x.custom, png: undefined }) ===
          JSON.stringify(i.custom && { ...i.custom, png: undefined }) &&
        x.color === i.color &&
        x.size === i.size &&
        JSON.stringify(x.design) === JSON.stringify(i.design) &&
        x.qty + i.qty <= 999,
    );
    save(
      n < 0
        ? [...cart, i]
        : cart.map((x, j) => (j === n ? { ...x, qty: x.qty + i.qty } : x)),
    );
    open("Корзина");
  }
  function browseCategory(category: number) {
    filter(category);
    document.getElementById("catalog")?.scrollIntoView();
  }
  function navigate(n: number) {
    open("");
    if (n === 6) {
      document.getElementById("b2b")?.scrollIntoView();
      return;
    }
    if (n === 5) {
      open("Доставка");
      return;
    }
    if (n) return browseCategory([0, 0, 3, 2, 1][n]!);
    document.getElementById("design")?.scrollIntoView();
  }
  const nav = links.map((l, n) => (
    <button type="button" key={l} onClick={() => navigate(n)}>
      {l}
    </button>
  ));
  function viewProduct(id: number) {
    setView({ id, back: modal });
    open("Об изделии");
  }
  function product(id: number, expanded: boolean) {
    const entry = catalog.entries[id];
    if (!entry) return null;
    return (
      <Product
        entry={entry}
        key={`${id}-${expanded}`}
        id={id}
        expanded={expanded}
        selected={selected[id]!}
        favorite={fav.includes(id)}
        onFavorite={() =>
          like(fav.includes(id) ? fav.filter((x) => x !== id) : [...fav, id])
        }
        onColor={(v) =>
          color((current) => current.map((c, j) => (id === j ? v : c)))
        }
        onAdd={add}
        onView={() => viewProduct(id)}
        onCustomize={() => {
          const design = catalogDesign(id, selected[id]!);
          if (!design) return;
          navigate(0);
          customize(design);
        }}
      />
    );
  }
  function cards(ids: number[], catalog = false) {
    if (!ids.length)
      return (
        <div className="no-results">
          <p>
            {catalog
              ? "В этой категории пока нет товаров"
              : modal === "Поиск"
                ? "По вашему запросу ничего не найдено"
                : "В избранном пока пусто"}
          </p>
          {modal === "Поиск" ? (
            <button
              type="button"
              className="secondary"
              onClick={() => search("")}
            >
              Сбросить поиск
            </button>
          ) : (
            <button
              type="button"
              className="primary"
              onClick={() => navigate(1)}
            >
              Перейти в каталог
            </button>
          )}
        </div>
      );
    return (
      <div className="cards products">
        {ids.map((id) => product(id, catalog && ids.length === 1))}
      </div>
    );
  }
  function done(receipt: Receipt, submitted?: Item[]) {
    if (submitted) {
      const sent = new Set(submitted);
      save((current) => current.filter((line) => !sent.has(line)));
    }
    remember(undefined);
    setReceipt(receipt);
    open("Заявка принята");
  }
  async function retryNotification() {
    if (!order || retrying) return;
    setRetrying(true);
    try {
      const response = await fetch("/api/orders", {
        method: "PATCH",
        headers: { "Idempotency-Key": order.id },
      });
      if (!response.ok) throw Error();
      const next: Receipt = await response.json();
      setReceipt((current) => (current?.id === order.id ? next : current));
    } catch {
      setReceipt((current) =>
        current?.id === order.id
          ? { ...current, notification: "failed" }
          : current,
      );
    } finally {
      setRetrying(false);
    }
  }
  const ids = catalog.entries.flatMap((entry, id) => (entry ? [id] : []));
  return (
    <>
      <header id="top">
        <div className="wrap between">
          <button
            type="button"
            className="mobile"
            aria-label="Меню"
            onClick={() => open("Меню")}
          >
            <Menu />
          </button>
          <Logo />
          <nav aria-label="Основное меню">{nav}</nav>
          <div className="tools">
            {[Search, Heart, ShoppingBag].map((Icon, n) => {
              const label = ["Поиск", "Избранное", "Корзина"][n]!;
              return (
                <button
                  type="button"
                  key={label}
                  aria-label={label}
                  onClick={() => open(label)}
                >
                  <Icon />
                  {n === 2 ? (
                    <b>{cart.reduce((s, i) => s + i.qty, 0)}</b>
                  ) : n === 1 && fav.length > 0 ? (
                    <b>{fav.length}</b>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>
      </header>
      <main>
        <StorefrontHero
          viewProduct={viewProduct}
          onDesign={() => navigate(0)}
          onCatalog={() => navigate(1)}
        />
        <section className="wrap" id="catalog">
          <div className="catalog-head">
            <h2>Готовые изделия</h2>
            <div className="row filters">
              {cats.map((c, n) => (
                <button
                  type="button"
                  key={c}
                  aria-pressed={cat === n}
                  onClick={() => filter(n)}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
          {cards(
            ids.filter(
              (n) => !cat || catalog.entries[n]?.category === cats[cat],
            ),
            true,
          )}
        </section>
        <section id="design">
          <div className="wrap">
            <h2>
              <Sparkles />
              Онлайн-конфигуратор
            </h2>
            <div className="design-editor">
              <Configurator
                customization={customization}
                onAdd={({ q, ...custom }) => {
                  add(item.parse({ id: custom.cat, color: 0, qty: q, custom }));
                }}
              />
            </div>
          </div>
        </section>

        <section className="white">
          <div className="wrap">
            <h2>Почему StarivaPrint</h2>
            <div className="cards">
              {[Leaf, WandSparkles, Layers, Truck].map((Icon, n) => (
                <div className="benefit" key={n}>
                  <Icon />
                  <h3>{benefits[n]?.[0]}</h3>
                  <p>{benefits[n]?.[1]}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
        <section className="wrap">
          <h2>Галерея вдохновения</h2>
          <div className="gallery">
            {[0, 2, 1, 3].map((id) => (
              <button
                type="button"
                key={id}
                onClick={() => {
                  zoom(id);
                  open(gallery[id]!);
                }}
              >
                <img
                  loading="lazy"
                  src={`/gallery${id}.webp`}
                  alt={gallery[id]}
                />
              </button>
            ))}
          </div>
        </section>
        <section className="wrap" id="b2b">
          <div>
            <span className="batch-mark">B2B · StarivaPrint</span>
            <h2>Тиражи для бизнеса</h2>
            <p>
              Бирки для коллекции, таблички для магазина или подарки с логотипом
              вашей компании.
            </p>
            <ol>
              <li>Пришлите задачу, тираж и макет, если он есть.</li>
              <li>
                Получите предложение с ценой за штуку, сроком и стоимостью
                доставки Ozon.
              </li>
              <li>Согласуйте макет и оплатите заказ по ссылке ЮKassa.</li>
            </ol>
            <p>Заявка на расчёт не обязывает вас оплачивать тираж.</p>
            <a className="business-cabinet" href={env.NEXT_PUBLIC_APP_URL}>
              Войти в B2B-кабинет
              <ArrowRight size={16} aria-hidden="true" />
            </a>
          </div>
          <Form business done={done} />
        </section>
        <section className="wrap" id="idea">
          <div>
            <h2>Индивидуальный заказ</h2>
            <p>
              Хотите напечатать что-то особенное? Пришлите нам идею или фото.
              Обсудим детали и рассчитаем стоимость.
            </p>
          </div>
          <Form done={done} />
        </section>
      </main>
      <footer className="wrap">
        <div>
          <Logo />
          <p>
            Умная эстетика для дома, сада,
            <br />
            творчества и праздников
          </p>
        </div>
        <div>{nav}</div>
        <div>
          <a href="mailto:hello@starivaprint.ru">hello@starivaprint.ru</a>
          <a href="https://t.me/starivaprint">Telegram</a>
          <a href="https://vk.com/starivaprint">ВКонтакте</a>
          <a href="#idea">Индивидуальный заказ</a>
        </div>
        <div>
          {["Реквизиты", "Политика конфиденциальности"].map((l) => (
            <button type="button" key={l} onClick={() => open(l)}>
              {l}
            </button>
          ))}
        </div>
      </footer>
      <dialog
        className={
          modal === "Корзина" && cart.length
            ? "basket"
            : modal === "Об изделии"
              ? "product-dialog"
              : modal === "Поиск" || modal === "Избранное"
                ? "listing-dialog"
                : ""
        }
        aria-labelledby="modal-heading"
        ref={dialog}
        onCancel={() => open("")}
        onKeyDown={(event) => {
          if (event.key === "Escape") open("");
        }}
        onClick={(e) => {
          if (e.target === dialog.current) open("");
        }}
      >
        <div className="inside">
          <div className="between">
            <h2 id="modal-heading">
              {modal === "Об изделии" && view.back ? (
                <button
                  type="button"
                  className="back-results"
                  onClick={() => open(view.back)}
                >
                  <ChevronLeft />
                  {view.back}
                </button>
              ) : (
                modal
              )}
            </h2>
            <button type="button" aria-label="Закрыть" onClick={() => open("")}>
              <X />
            </button>
          </div>
          {modal === "Об изделии" && product(view.id, true)}
          {modal === "Меню" && <div className="menu">{nav}</div>}
          {modal === "Поиск" && (
            <>
              <input
                type="search"
                className="catalog-search"
                aria-label="Искать"
                placeholder="Название, категория или цвет"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
              {cards(
                ids.filter((id) => matchesProduct(catalog.entries[id]!, query)),
              )}
            </>
          )}
          {modal === "Избранное" && cards(fav)}
          {modal === "Корзина" && cartChanged && (
            <p role="status">
              Каталог обновлён. Недоступные варианты убраны, проверьте состав и
              цены.
            </p>
          )}
          {(cart.length > 0 || removed) && (
            <div
              hidden={modal !== "Корзина" || !cart.length}
              className="basket-body"
            >
              <Form items={cart} done={done}>
                {storageError && (
                  <p role="alert">
                    Недостаточно места для сохранения. Оформите заказ до
                    перезагрузки.
                  </p>
                )}
                {cart.length > 0 && undo}
                {cart.map((i, n) => (
                  <div className="line" key={n}>
                    {i.design ? (
                      <div className="thumb">
                        <Layers />
                      </div>
                    ) : i.custom ? (
                      <img
                        className="thumb custom-thumb"
                        src={i.custom.png}
                        alt=""
                      />
                    ) : (
                      <ProductPhoto
                        thumbnail
                        id={i.id}
                        entry={catalog.entries[i.id]!}
                        color={i.color}
                      />
                    )}
                    <div className="line-info">
                      <strong>{title(i, catalog)}</strong>
                      {i.custom ? (
                        <details>
                          <summary>Параметры изделия</summary>
                          <p>{details(i)}</p>
                        </details>
                      ) : (
                        <p>{details(i)}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      className="remove-line"
                      aria-label={`Удалить ${title(i, catalog)}`}
                      onClick={() => {
                        remember({ line: i, index: n });
                        save(cart.filter((_, j) => j !== n));
                      }}
                    >
                      <Trash2 />
                    </button>
                    <div className="between">
                      <Quantity
                        min={minimum(i)}
                        qty={i.qty}
                        set={(qty) => {
                          if (qty !== i.qty)
                            save(
                              cart.map((x, j) => (j === n ? { ...x, qty } : x)),
                            );
                        }}
                      />
                      <strong>{money(subtotal(cart, n, catalog))}</strong>
                    </div>
                  </div>
                ))}
                <button
                  type="button"
                  className="continue"
                  onClick={() => open("")}
                >
                  {" "}
                  <ChevronLeft /> Продолжить покупки
                </button>
              </Form>
            </div>
          )}
          {modal === "Корзина" && !cart.length && (
            <div className="empty-cart">
              {undo}
              <ShoppingBag />
              <h3>Корзина пока пуста</h3>
              <button
                type="button"
                className="primary"
                onClick={() => navigate(1)}
              >
                Перейти в каталог <ArrowRight />
              </button>
            </div>
          )}
          {modal === "Заявка принята" && order && (
            <div className="confirmation">
              <CircleCheck />
              {order.demo ? (
                <span className="receipt">
                  Заказ сохранён. Демо-режим Telegram, сообщение не отправлено.
                  {"\n\n"}
                  {order.demo}
                </span>
              ) : (
                <p>Номер заявки № {order.id.slice(0, 8)}.</p>
              )}
              {order.notification === "failed" ||
              order.notification === "pending" ? (
                <>
                  <p role="status">
                    Заказ сохранён. Доставка уведомления в Telegram не
                    подтверждена.
                  </p>
                  <button
                    type="button"
                    className="primary"
                    disabled={retrying}
                    onClick={retryNotification}
                  >
                    {retrying ? "Отправляем…" : "Повторить уведомление"}
                  </button>
                </>
              ) : (
                !order.demo && <p>Свяжемся с вами для уточнения деталей.</p>
              )}
              <button
                className="secondary"
                type="button"
                onClick={() => open("")}
              >
                Вернуться в магазин
              </button>
            </div>
          )}
          {modal === "Доставка" && (
            <p>
              Доставка только в пункты выдачи Ozon. Укажите город и адрес ПВЗ.
              Согласуем срок и полную стоимость с доставкой, затем пришлём
              ссылку на оплату через ЮKassa. На сайте не нужно вводить данные
              карты.
            </p>
          )}
          {modal === "Реквизиты" && (
            <p>
              Мастерская StarivaPrint · starivaprint.ru
              <br />
              Запросить реквизиты продавца можно по адресу
              hello@starivaprint.ru.
            </p>
          )}
          {modal === "Политика конфиденциальности" && (
            <p>
              StarivaPrint сохраняет имя, контакт, состав заказа, адрес и
              прикреплённые файлы на сервере для обработки заявки и организации
              доставки. Корзина и избранное хранятся в вашем браузере. Для
              изменения или удаления данных напишите на hello@starivaprint.ru.
            </p>
          )}
          {modal === gallery[photo] && (
            <img src={"/gallery" + photo + ".webp"} alt={modal} />
          )}
        </div>
      </dialog>
    </>
  );
}
