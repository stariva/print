"use client";
import {
  Check,
  ChevronDown,
  Download,
  Expand,
  Minus,
  MoveDiagonal,
  Palette,
  Plus,
  RotateCcw,
  Ruler,
  Shapes,
  ShoppingCart,
  SlidersHorizontal,
  Sprout,
  Tag,
  TreePine,
  Type,
  X,
} from "lucide-react";
import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import styles from "./configurator.module.css";
import { Preview, png, Shape } from "./preview";
import {
  type Design,
  dimension,
  fonts,
  type Item,
  icons,
  initial,
  money,
  palette,
  price,
  products,
  sizes,
  weights,
  year,
} from "./pricing";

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
      <div className={styles.relative}>
        <select value={value} onChange={(e) => set(+e.target.value)}>
          {options.map((v, i) => (
            <option key={v} value={i}>
              {v}
            </option>
          ))}
        </select>
        <ChevronDown className={styles.chev} size={17} />
      </div>
    </label>
  );
}
function Count({ d, set }: { d: Design; set: (v: number) => void }) {
  const min = products[d.cat]!.min;
  const [v, edit] = useState(String(d.q));
  useEffect(() => edit(String(d.q)), [d.q]);
  return (
    <div className={styles.count}>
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
export default function Configurator({
  onAdd,
  customization,
}: {
  customization?: Design;
  onAdd: (item: Item) => void;
}) {
  const [d, change] = useState(initial(0)),
    [panel, selectPanel] = useState(0),
    [scale, toggle] = useState(false),
    [zoom, expand] = useState(false),
    [busy, wait] = useState(false),
    [exportError, warnExport] = useState("");
  const [, refresh] = useState(0);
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
  const set = (v: Partial<Design>) => change({ ...d, ...v });
  const p = products[d.cat]!,
    limit = p.limits[d.size]!,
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
  async function exportImage(add: boolean) {
    wait(true);
    try {
      const image = await png(d, scale);
      if (add) {
        warnExport("");
        onAdd({ ...d, png: image });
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
  function field(k: "text" | "note", name: string) {
    return (
      <label>
        {name}
        <span
          className={
            d[k].length > limit
              ? `${styles.bad} ${styles.counter}`
              : `${styles.muted} ${styles.counter}`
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
    <div className={styles.editor} data-zoomed={zoom || undefined}>
      <div className={styles.categories} role="group" aria-label="Тип изделия">
        {products.map((v, i) => {
          const Icon = [Tag, Sprout, TreePine][i]!;
          return (
            <button
              type="button"
              key={i}
              aria-pressed={i === d.cat}
              onClick={() => {
                if (d.cat !== i) {
                  switchDesign(drafts.current.get(i) ?? initial(i));
                }
              }}
            >
              <Icon size={20} />
              {v.name}
            </button>
          );
        })}
      </div>
      <div className={styles.workspace}>
        <div className={styles.heading}>
          <span className={styles.currentSize}>
            {p.name} · {dimension(d)}
          </span>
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
        <div className={styles.layout}>
          <aside>
            <div
              className={`${styles.card} ${styles.preview} ${zoom ? styles.zoom : ""}`}
            >
              <div className={styles.scene}>
                <Preview d={d} scale={scale} />
                <span className={styles.measure}>{dimension(d)}</span>
                <button
                  type="button"
                  className={styles.expand}
                  aria-label={zoom ? "Закрыть превью" : "Развернуть превью"}
                  onClick={() => expand(!zoom)}
                >
                  {zoom ? <X /> : <Expand />}
                </button>
              </div>
              <div className={styles.tools}>
                <button
                  type="button"
                  onClick={() => toggle(!scale)}
                  aria-pressed={scale}
                >
                  <Ruler size={19} />
                  Масштаб
                  <i className={scale ? styles.on : ""} />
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
            <div className={styles.summary}>
              <strong>{p.shapes[d.shape]}</strong>
              <span>{p.mount[d.mount]}</span>
              <span>
                {palette[d.bg]![0]} · {palette[d.fg]![0]}
              </span>
            </div>
          </aside>
          <article
            ref={settings}
            className={`${styles.card} ${styles.settings}`}
          >
            <div
              className={styles.tabs}
              role="group"
              aria-label="Настройки изделия"
            >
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
            <div className={styles.step} key={panel}>
              <h3>{panels[panel]![1]}</h3>
              {panel === 0 && (
                <>
                  <div className={styles.choices}>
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
                  <div className={`${styles.choices} ${styles.sizes}`}>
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
                  {long && <p className={styles.bad}>{invalid}</p>}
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
                  <div className={styles.optionLabel}>Шрифт</div>
                  <div
                    role="group"
                    aria-label="Шрифт"
                    className={styles.fontList}
                  >
                    {fonts.map((f, i) => (
                      <button
                        type="button"
                        className={styles.chip}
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
                      <div className={styles.optionLabel}>
                        {k === "bg" ? "Основа" : "Текст и рамка"}
                        <small className={styles.counter}>
                          {palette[d[k]]![0]}
                        </small>
                      </div>
                      <div
                        className={styles.swatches}
                        role="group"
                        aria-label={k === "bg" ? "Основа" : "Текст и рамка"}
                      >
                        {palette.map(([name, color], i) => (
                          <button
                            type="button"
                            className={styles.color}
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
                  {d.bg === d.fg && <p className={styles.bad}>{invalid}</p>}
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
                    <p className={styles.notice}>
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
            </div>
            <div className={styles.price}>
              <div className={styles.row}>
                <strong>Количество</strong>
                <small>от {p.min} шт.</small>
              </div>
              <div className={`${styles.row} ${styles.quantities}`}>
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
              <div className={`${styles.row} ${styles.totals}`}>
                <div>
                  <small>{money(discountedUnit)} / шт.</small>
                  {discount > 0 && (
                    <b className={styles.discount}>−{discount}%</b>
                  )}
                  <h3 aria-live="polite">{money(total)}</h3>
                </div>
                <button
                  type="button"
                  className={styles.cta}
                  disabled={busy || !!invalid}
                  onClick={() => exportImage(true)}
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
                <p className={styles.savings}>
                  Экономия за тираж: {money(savings)}
                  {!offer && " · Максимальная скидка"}
                </p>
              )}
              {offer && (
                <button
                  type="button"
                  className={styles.tierOffer}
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
                  className={styles.bad}
                  onClick={() => openPanel(!long && d.bg === d.fg ? 3 : 2)}
                >
                  {invalid}
                </button>
              )}
              {exportError && (
                <p className={styles.bad} role="alert">
                  {exportError}
                </p>
              )}
            </div>
          </article>
        </div>
      </div>
    </div>
  );
}
