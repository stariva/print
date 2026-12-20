"use client";
import {
  Check,
  KeyRound,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  RotateCcw,
  ShoppingBag,
  Snowflake,
  Sprout,
  Tag,
} from "lucide-react";
import { useEffect, useState } from "react";
import {
  colors,
  cost,
  discount,
  fonts,
  type Item,
  palette,
  shapes,
  sizes,
  types,
} from "./products";
export function Quantity({
  min = 1,
  qty,
  set,
}: {
  min?: number;
  qty: number;
  set: (v: number) => void;
}) {
  return (
    <div className="quantity">
      <button
        type="button"
        aria-label="Уменьшить"
        disabled={qty <= min}
        onClick={() => set(qty - 1)}
      >
        <Minus />
      </button>
      <input
        aria-label="Количество"
        type="number"
        inputMode="numeric"
        key={qty}
        min={min}
        max="999"
        defaultValue={qty}
        onBlur={(e) => {
          const n = Math.max(min, Math.min(999, Math.round(+e.target.value)));
          e.target.value = String(n);
          set(n);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            e.currentTarget.blur();
          }
        }}
      />
      <button
        type="button"
        aria-label="Увеличить"
        disabled={qty === 999}
        onClick={() => set(qty + 1)}
      >
        <Plus />
      </button>
    </div>
  );
}
export function Swatches({
  value,
  set,
  list = palette.map((_, i) => i),
}: {
  value: number;
  set: (n: number) => void;
  list?: number[];
}) {
  return (
    <div className="swatches">
      {list.map((i) => (
        <button
          type="button"
          key={i}
          title={colors[i]}
          aria-label={colors[i]}
          aria-pressed={i === value}
          style={{
            background:
              i > 7
                ? "linear-gradient(130deg," +
                  palette[i] +
                  ",#fff8df," +
                  palette[i] +
                  ")"
                : palette[i],
          }}
          onClick={() => set(i)}
        >
          {i === value && <Check color={i === 7 ? "white" : "#303431"} />}
        </button>
      ))}
    </div>
  );
}
const paths = [
  "M62 65H338Q360 65 360 87V173Q360 195 338 195H62Q40 195 40 173V87Q40 65 62 65",
  "M200 25a105 105 0 1 1 0 210a105 105 0 1 1 0-210",
  "M200 45a160 85 0 1 1 0 170a160 85 0 1 1 0-170",
  "M95 195a52 52 0 0 1-3-104Q110 36 164 62Q225 1 270 78Q329 65 329 104C389 129 351 195 310 195Z",
  "M45 55H365L325 130L365 205H45Z",
  "M200 10L241 84L333 95L268 157L282 245L200 205L118 245L132 157L67 95L159 84Z",
];
const initial = {
  id: 0,
  color: 0,
  qty: 1,
  design: { label: "Handmade", shape: 0, font: 2, ink: 1, size: 1 },
};
export function Designer({ add }: { add: (i: Item) => void }) {
  const [i, set] = useState(initial),
    [full, expand] = useState(false);
  useEffect(() => {
    function customize(e: Event) {
      const garden = (e as CustomEvent).detail === 2;
      set({
        ...initial,
        id: garden ? 1 : 0,
        design: { ...initial.design, label: garden ? "Мята" : "Handmade" },
      });
      document
        .querySelector<HTMLInputElement>('[aria-label="Надпись"]')
        ?.select();
    }
    function close(e: KeyboardEvent) {
      if (e.key === "Escape") expand(false);
    }
    window.addEventListener("customize", customize);
    window.addEventListener("keydown", close);
    return () => {
      window.removeEventListener("customize", customize);
      window.removeEventListener("keydown", close);
    };
  }, []);
  const d = i.design;
  function change(p: Partial<typeof d>) {
    set({ ...i, design: { ...d, ...p } });
  }
  const width = [238, 155, 234, 217, 208, 122][d.shape]!;
  return (
    <div className={"designer " + (full ? "full" : "")}>
      <div className="options panel">
        <h3>
          <b>1</b>Тип изделия
        </h3>
        <div className="choices">
          {[Tag, Sprout, Snowflake, KeyRound].map((Icon, id) => (
            <button
              type="button"
              key={id}
              aria-pressed={id === i.id}
              onClick={() => set({ ...i, id })}
            >
              <Icon />
              {types[id]}
            </button>
          ))}
        </div>
        <h3>
          <b>2</b>Форма
        </h3>
        <div className="row">
          {shapes.map((s, shape) => (
            <button
              type="button"
              key={s}
              aria-pressed={shape === d.shape}
              onClick={() => change({ shape })}
            >
              {s}
            </button>
          ))}
        </div>
        <h3>
          <b>3</b>Текст и шрифт
        </h3>
        <div className="row">
          <input
            aria-label="Надпись"
            placeholder="Ваша надпись"
            value={d.label}
            maxLength={22}
            onChange={(e) => change({ label: e.target.value })}
          />
          <select
            aria-label="Шрифт"
            value={d.font}
            onChange={(e) => change({ font: +e.target.value })}
          >
            {fonts.map((f, n) => (
              <option key={f} value={n}>
                {f}
              </option>
            ))}
          </select>
        </div>
        <h3>
          <b>4</b>Цвет
        </h3>
        Основа · {colors[i.color]}
        <Swatches value={i.color} set={(color) => set({ ...i, color })} />
        Текст · {colors[d.ink]}
        <Swatches value={d.ink} set={(ink) => change({ ink })} />
        <h3>
          <b>5</b>Размер и количество
        </h3>
        <div className="row">
          {sizes.map((s, size) => (
            <button
              type="button"
              key={s}
              aria-pressed={size === d.size}
              onClick={() => change({ size })}
            >
              {s} мм
            </button>
          ))}
          <Quantity qty={i.qty} set={(qty) => set({ ...i, qty })} />
        </div>
        <p>От 10 шт. скидка 10%, от 50 шт. — 20%</p>
      </div>
      <div className="preview panel">
        <div className="between">
          <strong>Предпросмотр</strong>
          <div>
            <button type="button" title="Сбросить" onClick={() => set(initial)}>
              <RotateCcw />
            </button>
            <button
              type="button"
              title={full ? "Свернуть" : "На весь экран"}
              onClick={() => expand(!full)}
            >
              {full ? <Minimize2 /> : <Maximize2 />}
            </button>
          </div>
        </div>
        <div className="stage">
          <svg
            role="img"
            aria-label="Предпросмотр изделия"
            viewBox="0 0 400 270"
            style={{ width: 78 + d.size * 10 + "%" }}
          >
            <defs>
              <linearGradient id="shine">
                <stop stopColor="white" stopOpacity="0" />
                <stop offset=".45" stopColor="white" stopOpacity=".6" />
                <stop offset="1" stopOpacity="0" stopColor="white" />
              </linearGradient>
            </defs>
            {i.id === 1 && (
              <path
                d="M187 130H213V250L200 269L187 250Z"
                fill={palette[i.color]}
              />
            )}
            {i.id === 3 && (
              <circle
                cx="200"
                cy="39"
                r="31"
                stroke="#aaa"
                strokeWidth="6"
                fill="none"
              />
            )}
            <path key={d.shape} d={paths[d.shape]} fill={palette[i.color]} />
            {i.color > 7 && <path d={paths[d.shape]} fill="url(#shine)" />}
            {i.id !== 1 && (
              <circle
                cx="200"
                cy={[81, 49, 65, 68, 72, 65][d.shape]}
                r="6"
                fill="#534938"
              />
            )}
            <text
              x={d.shape === 4 ? 188 : 200}
              y="145"
              fontFamily={d.font === 1 ? "Manrope" : "Georgia,serif"}
              fontStyle={d.font === 2 ? "italic" : "normal"}
              textAnchor="middle"
              fill={palette[d.ink]}
              fontSize={Math.min(
                42,
                width / Math.max(1, d.label.length * 0.65),
              )}
            >
              {d.label}
            </text>
          </svg>
          <small>{sizes[d.size]} мм</small>
        </div>
        <div className="between">
          <strong>
            {cost(i)} ₽ {discount(i) > 0 && <small>−{discount(i)}%</small>}
          </strong>
          <button
            type="button"
            className="primary"
            disabled={!d.label.trim()}
            onClick={() => {
              expand(false);
              add(i);
            }}
          >
            <ShoppingBag />
            Добавить в корзину
          </button>
        </div>
      </div>
    </div>
  );
}
