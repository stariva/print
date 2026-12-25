import { unitPrice } from "@acme/catalog";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Plus,
  WandSparkles,
} from "lucide-react";
import { useRef, useState } from "react";
import { useCatalog } from "./catalog-context";
import { money } from "./products";

const slides = [
  { src: "/hero.webp", alt: "Фактурные бирки и снежинка", ids: [0, 1] },
  { src: "/2.webp", alt: "Табличка для мяты", ids: [2] },
  { src: "/1.webp", alt: "Украшение на ёлку", ids: [1] },
  { src: "/0.webp", alt: "Бирка на сумке", ids: [0] },
];

export function StorefrontHero({
  viewProduct,
  onDesign,
  onCatalog,
}: {
  viewProduct: (id: number) => void;
  onDesign: () => void;
  onCatalog: () => void;
}) {
  const { entries } = useCatalog();
  const [slide, show] = useState(0);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const active = slides[slide] ?? slides[0]!;
  function move(step: number) {
    show((current) => (current + step + slides.length) % slides.length);
  }
  return (
    <div
      className="hero"
      role="region"
      aria-label="Примеры изделий"
      aria-roledescription="карусель"
    >
      <div className="intro wrap">
        <div className="eyebrow">
          <svg aria-hidden="true" viewBox="-24 -24 48 48" fill="currentColor">
            {[0, 40, 80, 120, 160, 200, 240, 280, 320].map((angle) => (
              <ellipse
                key={angle}
                transform={`rotate(${angle})`}
                cy="-14"
                rx="4"
                ry="9"
              />
            ))}
          </svg>
          Мастерская 3D-печати
        </div>
        <h1>
          3D-декор и бирки
          <br />
          <em>с характером</em>
        </h1>
        <p>
          Добавьте имя на бирку, подпишите любимые травы или создайте украшение
          для ёлки. Выберите форму и цвет — сразу увидите макет и цену.
        </p>
        <div className="actions">
          <button type="button" className="primary" onClick={onDesign}>
            <WandSparkles />
            Создать свой дизайн
          </button>
          <button type="button" className="secondary" onClick={onCatalog}>
            В каталог <ArrowRight />
          </button>
        </div>
        <a className="idea-link" href="#idea">
          Есть своя идея? Обсудить заказ <ArrowRight />
        </a>
        <div className="dots">
          {slides.map(({ src, alt }, n) => (
            <button
              type="button"
              key={src}
              aria-label={`Слайд ${n + 1}: ${alt}`}
              aria-pressed={slide === n}
              onClick={() => show(n)}
            />
          ))}
        </div>
      </div>
      <div
        className="slider"
        onTouchStart={({ touches }) => {
          const point = touches[0];
          touch.current =
            touches.length === 1 && point
              ? { x: point.clientX, y: point.clientY }
              : null;
        }}
        onTouchCancel={() => {
          touch.current = null;
        }}
        onTouchEnd={({ changedTouches }) => {
          const start = touch.current;
          touch.current = null;
          const end = changedTouches[0];
          if (!start || !end) return;
          const dx = end.clientX - start.x;
          if (
            Math.abs(dx) > 50 &&
            Math.abs(dx) > Math.abs(end.clientY - start.y) * 1.5
          )
            move(dx < 0 ? 1 : -1);
        }}
      >
        <span className="visually-hidden" aria-live="polite" aria-atomic="true">
          {slide + 1} из {slides.length}. {active.alt}
        </span>
        <img
          key={active.src}
          src={active.src}
          fetchPriority="high"
          alt={active.alt}
        />
        {active.ids.map(
          (id) =>
            entries[id] &&
            !entries[id].photo && (
              <button
                type="button"
                key={id}
                className={`pin pin-${id}`}
                aria-label={entries[id].name}
                onClick={() => viewProduct(id)}
              >
                <Plus />
                <span>
                  {entries[id].name} · {money(unitPrice(entries[id]) / 100)}
                </span>
              </button>
            ),
        )}
        <div className="arrows">
          <button type="button" aria-label="Назад" onClick={() => move(-1)}>
            <ChevronLeft />
          </button>
          <button type="button" aria-label="Вперёд" onClick={() => move(1)}>
            <ChevronRight />
          </button>
        </div>
      </div>
    </div>
  );
}
