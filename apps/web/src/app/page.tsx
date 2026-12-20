"use client";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Heart,
  Layers,
  Leaf,
  Menu,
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
  useEffect,
  useRef,
  useState,
} from "react";
import { Quantity, Swatches } from "./designer";
import {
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
const photos = ["/hero.webp", "/2.webp", "/1.webp", "/0.webp"];
const variants = [
  [3, 0, 1],
  [1, 8, 9],
  [0, 2, 7],
  [2, 1, 0],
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
  done,
}: {
  items?: Item[];
  done: (receipt: Receipt, submitted?: Item[]) => void;
}) {
  const [busy, set] = useState(false),
    [error, fail] = useState("");
  const attempt = useRef<{ id: string; body: FormData; items?: Item[] }>(null);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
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
              ? "Проверьте поля и размер файла."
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
  return (
    <form onSubmit={submit}>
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
      {items && (
        <select required name="delivery" aria-label="Способ доставки">
          {["СДЭК", "Почта России", "Ozon", "Wildberries", "Самовывоз"].map(
            (v) => (
              <option key={v}>{v}</option>
            ),
          )}
        </select>
      )}
      <textarea
        name="note"
        required={!items}
        minLength={items ? 0 : 2}
        maxLength={2000}
        placeholder={
          items
            ? "Город, адрес и комментарий к заказу"
            : "Расскажите о своей идее"
        }
        aria-label={items ? "Доставка" : "Описание идеи"}
      />
      {!items && (
        <label>
          Фото или эскиз до 10 МБ
          <input
            type="file"
            name="file"
            accept=".jpg,.jpeg,.png,.webp,.pdf,.stl"
          />
        </label>
      )}
      <small>
        Контактные данные используем для связи по заявке.{" "}
        {items && "Стоимость доставки уточним при подтверждении."}
      </small>
      {error && <p role="alert">{error}</p>}
      <button disabled={busy} className="primary">
        {busy ? "Отправляем…" : items ? "Оформить заказ" : "Отправить заявку"}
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
    [query, search] = useState(""),
    [selected, color] = useState(variants.map((v) => v[0]!)),
    [ready, start] = useState(false),
    [storageError, setStorageError] = useState(false),
    [order, setReceipt] = useState<Receipt>(),
    [retrying, setRetrying] = useState(false),
    [photo, zoom] = useState(0);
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
    } else dialog.current?.close();
  }, [modal]);
  function add(i: Item) {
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
  function navigate(n: number) {
    open("");
    if (n === 5) {
      open("Доставка");
      return;
    }
    if (n) filter([0, 0, 3, 2, 1][n]!);
    document.getElementById(n ? "catalog" : "design")?.scrollIntoView();
  }
  const nav = links.map((l, n) => (
    <button key={l} onClick={() => navigate(n)}>
      {l}
    </button>
  ));
  function cards(ids: number[]) {
    return ids.length ? (
      <div className="cards">
        {ids.map((id) => {
          const i = { id, color: selected[id]!, qty: 1 };
          return (
            <article key={id}>
              <div className="picture">
                <img src={"/" + id + ".webp"} alt={products[id]} />
                <span>
                  {["Хит", "Новинка", "Можно изменить текст", "Хит"][id]}
                </span>
                <button
                  aria-label="В избранное"
                  aria-pressed={fav.includes(id)}
                  onClick={() =>
                    like(
                      fav.includes(id)
                        ? fav.filter((x) => x !== id)
                        : [...fav, id],
                    )
                  }
                >
                  <Heart fill={fav.includes(id) ? "#c89b6e" : "none"} />
                </button>
              </div>
              <h3>{products[id]}</h3>
              <Swatches
                value={i.color}
                list={variants[id]}
                set={(v) => color(selected.map((c, j) => (id === j ? v : c)))}
              />
              <div className="between">
                <strong>{cost(i)} ₽</strong>
                <button className="primary" onClick={() => add(i)}>
                  В корзину
                </button>
              </div>
              {(id === 2 || id === 0) && (
                <button
                  className="customize"
                  onClick={() => {
                    navigate(0);
                    window.dispatchEvent(
                      new CustomEvent("customize", { detail: id }),
                    );
                  }}
                >
                  Изменить текст
                </button>
              )}
            </article>
          );
        })}
      </div>
    ) : (
      <p>
        {modal === "Поиск" ? "Ничего не найдено" : "В избранном пока пусто"}
      </p>
    );
  }
  function done(receipt: Receipt, submitted?: Item[]) {
    if (submitted) {
      const sent = new Set(submitted);
      save((current) => current.filter((line) => !sent.has(line)));
    }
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
        <div className="hero wrap">
          <div className="intro">
            <div className="eyebrow">
              <span />
              Мастерская 3D-печати
            </div>
            <h1>
              3D-декор и бирки
              <br /> с характером: готовые
              <br /> решения и{" "}
              <em>
                ваш
                <br /> уникальный дизайн
              </em>
            </h1>
            <p>
              Создаём эстетичные 3D-бирки, новогодние украшения, таблички для
              сада и полезные мелочи. Выберите готовое или соберите своё изделие
              в конструкторе за 1 минуту.
            </p>
            <div className="actions">
              <button className="primary" onClick={() => navigate(0)}>
                <WandSparkles />
                Создать в конфигураторе
              </button>
              <button className="secondary" onClick={() => navigate(1)}>
                Смотреть каталог <ArrowRight />
              </button>
            </div>
          </div>
          <div className="slider">
            <img
              key={slide}
              src={photos[slide]}
              alt={
                [
                  "Фактурные бирки и снежинка",
                  "Табличка для мяты",
                  "Украшение на ёлку",
                  "Бирка на сумке",
                ][slide]
              }
            />
            <div className="dots">
              {photos.map((s, n) => (
                <button
                  key={s}
                  aria-label={"Слайд " + (n + 1)}
                  aria-pressed={slide === n}
                  onClick={() => show(n)}
                />
              ))}
            </div>
            <div className="arrows">
              <button aria-label="Назад" onClick={() => show((slide + 3) % 4)}>
                <ChevronLeft />
              </button>
              <button aria-label="Вперёд" onClick={() => show((slide + 1) % 4)}>
                <ChevronRight />
              </button>
            </div>
          </div>
        </div>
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
        <section className="wrap" id="catalog">
          <h2>Каталог готовых изделий</h2>
          <div className="row filters">
            {cats.map((c, n) => (
              <button
                key={c}
                aria-pressed={cat === n}
                onClick={() => filter(n)}
              >
                {c}
              </button>
            ))}
          </div>
          {cards(ids.filter((n) => !cat || cat === n + 1))}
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
            <button key={l} onClick={() => open(l)}>
              {l}
            </button>
          ))}
        </div>
      </footer>
      <dialog
        ref={dialog}
        onCancel={() => open("")}
        onClick={(e) => {
          if (e.target === dialog.current) open("");
        }}
      >
        <div className="inside">
          <div className="between">
            <h2>{modal}</h2>
            <button aria-label="Закрыть" onClick={() => open("")}>
              <X />
            </button>
          </div>
          {modal === "Меню" && <div className="menu">{nav}</div>}
          {modal === "Поиск" && (
            <>
              <input
                aria-label="Искать"
                placeholder="Поиск по каталогу"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
              {cards(
                ids.filter((n) =>
                  (products[n] + " " + cats[n + 1])
                    .toLowerCase()
                    .includes(query.trim().toLowerCase()),
                ),
              )}
            </>
          )}
          {modal === "Избранное" && cards(fav)}
          {modal === "Корзина" &&
            (cart.length ? (
              <>
                {storageError && (
                  <p role="alert">
                    Недостаточно места для сохранения. Оформите заказ до
                    перезагрузки.
                  </p>
                )}
                {cart.map((i, n) => (
                  <div className="line" key={n}>
                    <div>
                      {(i.custom || !i.design) && (
                        <img
                          className="thumb"
                          src={i.custom?.png ?? "/" + i.id + ".webp"}
                          alt=""
                        />
                      )}
                      <strong>{title(i)}</strong>
                      <p>{details(i)}</p>
                    </div>
                    <div className="between">
                      <Quantity
                        min={minimum(i)}
                        qty={i.qty}
                        set={(qty) =>
                          save(
                            cart.map((x, j) => (j === n ? { ...x, qty } : x)),
                          )
                        }
                      />
                      <strong>{money(subtotal(cart, n))}</strong>
                      <button
                        aria-label="Удалить"
                        onClick={() => save(cart.filter((_, j) => j !== n))}
                      >
                        <Trash2 />
                      </button>
                    </div>
                  </div>
                ))}
                <h3>Итого {money(total(cart))}</h3>
                <Form items={cart} done={done} />
              </>
            ) : (
              <button className="primary" onClick={() => navigate(1)}>
                Перейти в каталог
              </button>
            ))}
          {modal === "Заявка принята" && order && (
            <div>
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
