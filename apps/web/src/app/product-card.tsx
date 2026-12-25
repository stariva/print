import type { Listing } from "@acme/catalog";
import {
  ArrowUpRight,
  Heart,
  PencilLine,
  ShoppingBag,
  Truck,
} from "lucide-react";
import { useState } from "react";
import { Quantity, Swatches } from "./designer";
import { ProductPhoto } from "./product-photo";
import { catalogDesign, colors, cost, type Item, money } from "./products";

function normalize(value: string) {
  return value
    .toLowerCase()
    .replaceAll("ё", "е")
    .replace(/[^а-яa-z0-9]+/g, " ")
    .trim();
}
export function matchesProduct(entry: Listing, query: string) {
  const words = normalize(
    [
      entry.name,
      entry.description,
      entry.category,
      ...entry.sizes,
      ...entry.colors.map((n) => colors[n]),
    ].join(" "),
  );
  return normalize(query)
    .split(" ")
    .every((part) => words.includes(part));
}

type Props = {
  entry: Listing;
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
  entry,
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
  const [size, setSize] = useState(entry.sizes[0]);
  const item = { id, color: selected, qty: expanded ? qty : 1, size };
  const options = entry.colors;
  const name = entry.name;
  const personal = !entry.photo && !!catalogDesign(id, selected);
  const image = <ProductPhoto entry={entry} id={id} color={selected} />;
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
          ) : entry.discount > 0 ? (
            <span className="badge">−{entry.discount}%</span>
          ) : null)}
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
        {expanded && <p>{entry.description}</p>}
        {entry.sizes.length > 0 && (
          <label className="catalog-size">
            Размер
            <select
              value={size}
              onChange={(event) => setSize(event.target.value)}
            >
              {entry.sizes.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
          </label>
        )}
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
            <small>{money(cost({ ...item, qty: 1 }, entry))} / шт.</small>
          </div>
        )}
        <div className="product-buy">
          <strong aria-live="polite">
            {entry.discount > 0 && (
              <s className="catalog-before">
                {money((entry.price * item.qty) / 100)}
              </s>
            )}
            {money(cost(item, entry))}
          </strong>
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
            Доставка только в ПВЗ Ozon. Оплата через ЮKassa после согласования
            срока и стоимости.
          </small>
        )}
      </div>
    </article>
  );
}
