import {
  ArrowUpRight,
  Heart,
  PencilLine,
  ShoppingBag,
  Truck,
} from "lucide-react";
import { useState } from "react";
import { Quantity, Swatches } from "./designer";
import { ProductPhoto, variants } from "./product-photo";
import { colors, cost, type Item, money, products } from "./products";

const descriptions = [
  "Бирка с рельефной надписью и сердечком для вязаных сумок, шарфов и пледов. Пришейте её через два отверстия по краям.",
  "Объёмная снежинка с петелькой для подвешивания. Украсьте ёлку, праздничный венок или подарочную упаковку.",
  "Табличка на ножке с названием растения и рельефными листочками. Вставьте её в землю рядом с мятой на грядке или в горшке.",
  "Ваза с рельефными спиральными гранями. Подойдёт для сухоцветов и декоративных веточек.",
];
function normalize(value: string) {
  return value
    .toLowerCase()
    .replaceAll("ё", "е")
    .replace(/[^а-яa-z0-9]+/g, " ")
    .trim();
}
export function matchesProduct(id: number, query: string) {
  const words = normalize(
    [
      products[id],
      descriptions[id],
      [
        "3D-бирки бирка рукоделие",
        "новый год новогодние украшения елка",
        "сад огород для сада растения",
        "для дома и подарков",
      ][id],
      ...(variants[id] ?? []).map((n) => colors[n]),
    ].join(" "),
  );
  return normalize(query)
    .split(" ")
    .every((part) => words.includes(part));
}

type Props = {
  id: number;
  selected: number;
  favorite: boolean;
  expanded: boolean;
  onFavorite: () => void;
  onColor: (value: number) => void;
  onView: () => void;
  onCustomize: () => void;
  onAdd: (item: Item) => void;
};
export function Product({
  id,
  selected,
  favorite,
  expanded,
  onFavorite,
  onColor,
  onView,
  onCustomize,
  onAdd,
}: Props) {
  const [qty, setQty] = useState(1);
  const item = { id, color: selected, qty: expanded ? qty : 1 };
  const options = variants[id];
  const name = products[id];
  if (!name || !options || options[0] === undefined) return null;

  const personal = id === 0 || id === 2;
  const image = <ProductPhoto id={id} color={selected} />;
  return (
    <article className={expanded ? "product expanded" : "product"}>
      <div className="picture">
        {expanded ? (
          image
        ) : (
          <button
            className="view-product"
            type="button"
            aria-label={`Подробнее о товаре ${name}`}
            onClick={onView}
          >
            {image}
            <ArrowUpRight />
          </button>
        )}
        {!expanded &&
          (personal ? (
            <button className="personalize" type="button" onClick={onCustomize}>
              <PencilLine />
              Свой текст
            </button>
          ) : (
            <span className="badge">{id === 1 ? "Новинка" : "Хит"}</span>
          ))}
        <button
          className="favorite"
          type="button"
          aria-label={`В избранное · ${name}`}
          aria-pressed={favorite}
          onClick={onFavorite}
        >
          <Heart fill={favorite ? "currentColor" : "none"} />
        </button>
      </div>
      <div className="product-info">
        <h3>
          {expanded ? (
            name
          ) : (
            <button type="button" onClick={onView}>
              {name}
            </button>
          )}
        </h3>
        {expanded && <p>{descriptions[id]}</p>}
        <div className="product-colors">
          <Swatches value={selected} list={options} set={onColor} />
          <span aria-live="polite">{colors[selected]}</span>
        </div>
        {expanded && (
          <small>
            Оттенок на экране может немного отличаться от оригинала.
          </small>
        )}
        {expanded && (
          <div className="product-quantity between">
            <Quantity qty={qty} set={setQty} />
            <small>{money(cost({ ...item, qty: 1 }))} / шт.</small>
          </div>
        )}
        <div className="product-buy">
          <strong aria-live="polite">{money(cost(item))}</strong>
          <button type="button" className="primary" onClick={() => onAdd(item)}>
            <ShoppingBag />В корзину
          </button>
        </div>
        {expanded && personal && (
          <button className="customize" type="button" onClick={onCustomize}>
            <PencilLine />
            Изменить текст в конфигураторе
          </button>
        )}
        {expanded && (
          <small className="product-delivery">
            <Truck />
            Доставка по России или самовывоз. Срок и стоимость согласуем до
            оплаты.
          </small>
        )}
      </div>
    </article>
  );
}
