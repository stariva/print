"use client";
import {
  ArrowRight,
  Check,
  CircleCheck,
  Undo2,
  ChevronLeft,
  ChevronRight,
  Heart,
  Layers,
  Leaf,
  Menu,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Trash2,
  Truck,
  WandSparkles,
  X,
} from "lucide-react";
import Script from "next/script";
import {
  createElement,
  type FormEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { ProductPhoto, variants } from "./product-photo";
import { Product, matchesProduct } from "./product-card";
import { Quantity } from "./designer";
import {
  catalogDesign,
  cats,
  cost,
  details,
  type Item,
  item,
  minimum,
  money,
  products,
  subtotal,
  title,
  total,
} from "./products";

const links = [
  "Конфигуратор",
  "Каталог",
  "Для сада",
  "Новый год",
  "3D-бирки",
  "Доставка",
];
const gallery = [
  "Бирка на вязаной сумке",
  "Снежинка на ёлке",
  "Таблички на грядке",
  "Пряные травы на окне",
];
const slides = [
  { src: "/hero.webp", alt: "Фактурные бирки и снежинка", ids: [0, 1] },
  { src: "/2.webp", alt: "Табличка для мяты", ids: [2] },
  { src: "/1.webp", alt: "Украшение на ёлку", ids: [1] },
  { src: "/0.webp", alt: "Бирка на сумке", ids: [0] },
];
const benefits = [
  [
    "Экологичный и прочный пластик",
    "Для домашнего уюта и переменчивой погоды в саду.",
  ],
  ["Ваш дизайн без переплат", "Соберите изделие без долгих согласований."],
  ["Идеальная детализация", "Аккуратная печать и приятная на ощупь фактура."],
  [
    "Быстрая отправка по РФ",
    "Бережно упакуем и отправим СДЭК, Почтой России, Ozon или WB.",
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
  items,
  children,
  done,
}: {
  items?: Item[];
  children?: ReactNode;
  done: (receipt: Receipt, submitted?: Item[]) => void;
}) {
  const [busy, set] = useState(false),
    [error, fail] = useState("");
  const [delivery, choose] = useState("СДЭК");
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
      if (items) body.set("items", JSON.stringify(items));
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
      choose("СДЭК");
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
    const pickup = delivery === "Самовывоз";
    const count = items.reduce((sum, i) => sum + i.qty, 0);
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
            <fieldset className="shipping">
              <legend>Способ получения</legend>
              {["СДЭК", "Почта России", "Ozon", "Wildberries", "Самовывоз"].map(
                (v) => (
                  <label key={v}>
                    <input
                      type="radio"
                      name="delivery"
                      value={v}
                      checked={delivery === v}
                      onChange={() => choose(v)}
                    />
                    {delivery === v && <Check />}
                    {v}
                  </label>
                ),
              )}
            </fieldset>
            <label>
              {pickup ? "Комментарий" : "Город, адрес или пункт выдачи"}{" "}
              <small>по желанию</small>
              <textarea
                name="note"
                rows={2}
                maxLength={2000}
                placeholder={
                  pickup ? "Пожелания к заказу" : "Можно уточнить позже"
                }
              />
            </label>
            <small>Используем ваши данные для связи по заказу.</small>
          </fieldset>
        </div>
        <div className="checkout-total">
          <div className="between">
            <span>Итого · {count} шт.</span>
            <strong aria-live="polite">{money(total(items))}</strong>
          </div>
          <small>
            {pickup
              ? "Место и время самовывоза согласуем с вами."
              : "Срок и стоимость доставки согласуем до оплаты."}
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
        placeholder="Телефон или Telegram / WhatsApp"
        aria-label="Контакт"
      />
      <textarea
        name="note"
        required
        minLength={2}
        maxLength={2000}
        placeholder="Расскажите о своей идее"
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
      <small>Контактные данные используем для связи по заявке.</small>
      {error && <p role="alert">{error}</p>}
      <button type="submit" disabled={busy} className="primary">
        {busy ? "Отправляем…" : "Отправить заявку"}
        <ArrowRight />
      </button>
    </form>
  );
}
export default function Home() {
  const [slide, show] = useState(0),
    [cart, save] = useState<Item[]>([]),
    [fav, like] = useState<number[]>([]),
    [cat, filter] = useState(0),
    [modal, open] = useState(""),
    [view, setView] = useState({ id: 0, back: "" }),
    [query, search] = useState(""),
    [selected, color] = useState(variants.map((v) => v[0]!)),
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
      save((data.cart || []).filter((v: unknown) => item.safeParse(v).success));
      like(data.fav || []);
    } catch {}
    start(true);
  }, []);
  useEffect(() => {
    if (ready)
      try {
        localStorage.stariva = JSON.stringify({ cart, fav });
        setStorageError(false);
      } catch {
        setStorageError(true);
      }
  }, [ready, cart, fav]);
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
    return (
      <Product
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
        onCustomize={async () => {
          const design = catalogDesign(id, selected[id]!);
          if (!design) return;
          navigate(0);
          await customElements.whenDefined("print-designer");
          document
            .querySelector<
              HTMLElement & { customize: (value: typeof design) => void }
            >("print-designer")
            ?.customize(design);
        }}
      />
    );
  }
  function cards(ids: number[], catalog = false) {
    if (!ids.length)
      return (
        <div className="no-results">
          <p>
            {modal === "Поиск"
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
  const ids = products.map((_, n) => n);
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
          <nav>{nav}</nav>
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
        <div className="hero">
          <div className="intro wrap">
            <div className="eyebrow">
              <Sparkles />
              Мастерская 3D-печати
            </div>
            <h1>
              3D-декор и бирки
              <br />
              <em>с характером</em>
            </h1>
            <p>
              Бирки для ваших работ, украшения для дома и таблички для сада.
              Выберите готовое изделие или создайте своё в 3D-конфигураторе.
            </p>
            <div className="actions">
              <button
                type="button"
                className="primary"
                onClick={() => navigate(0)}
              >
                <WandSparkles />
                Создать свой дизайн
              </button>
              <button
                type="button"
                className="secondary"
                onClick={() => navigate(1)}
              >
                В каталог <ArrowRight />
              </button>
            </div>
            <div className="dots">
              {slides.map(({ src }, n) => (
                <button
                  type="button"
                  key={src}
                  aria-label={`Слайд ${n + 1}`}
                  aria-pressed={slide === n}
                  onClick={() => show(n)}
                />
              ))}
            </div>
          </div>
          <div className="slider">
            <img
              key={slide}
              src={slides[slide]!.src}
              alt={slides[slide]!.alt}
            />
            {slides[slide]!.ids.map((id) => (
              <button
                type="button"
                key={id}
                className={`pin pin-${id}`}
                aria-label={products[id]}
                onClick={() => viewProduct(id)}
              >
                <Plus />
                <span>
                  {products[id]} · {cost({ id, color: selected[id]!, qty: 1 })}{" "}
                  ₽
                </span>
              </button>
            ))}
            <div className="arrows">
              <button
                type="button"
                aria-label="Назад"
                onClick={() =>
                  show((slide + slides.length - 1) % slides.length)
                }
              >
                <ChevronLeft />
              </button>
              <button
                type="button"
                aria-label="Вперёд"
                onClick={() => show((slide + 1) % slides.length)}
              >
                <ChevronRight />
              </button>
            </div>
          </div>
        </div>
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
                  {["Все", "3D-бирки", "Новый год", "Сад", "Дом"][n]}
                </button>
              ))}
            </div>
          </div>
          {cards(
            ids.filter((n) => !cat || cat === n + 1),
            true,
          )}
        </section>
        <section id="design">
          <div className="wrap">
            <h2>
              <Sparkles />
              Онлайн-конфигуратор
            </h2>
            <Script
              src="/print-widget/widget.js"
              type="module"
              strategy="afterInteractive"
            />
            {createElement("print-designer", {
              ref: (el: HTMLElement | null) => {
                if (!el) return;
                function receive(event: Event) {
                  const { q, ...custom } = (event as CustomEvent).detail;
                  add(item.parse({ id: custom.cat, color: 0, qty: q, custom }));
                }
                el.addEventListener("print-add", receive);
                return () => el.removeEventListener("print-add", receive);
              },
            })}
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
                <img src={"/gallery" + id + ".webp"} alt={gallery[id]} />
              </button>
            ))}
          </div>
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
              {cards(ids.filter((id) => matchesProduct(id, query)))}
            </>
          )}
          {modal === "Избранное" && cards(fav)}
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
                      <ProductPhoto thumbnail id={i.id} color={i.color} />
                    )}
                    <div className="line-info">
                      <strong>{title(i)}</strong>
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
                      aria-label={`Удалить ${title(i)}`}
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
                      <strong>{money(subtotal(cart, n))}</strong>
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
              Отправляем по России СДЭК, Почтой России, через Ozon и
              Wildberries. Укажите город и удобный пункт выдачи при оформлении.
              Срок и стоимость согласуем до оплаты.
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
