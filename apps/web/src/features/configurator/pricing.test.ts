import { test } from "bun:test";
import assert from "node:assert/strict";
import { item, subtotal } from "~/app/products";
import { catalogDesign, initial, palette, price, products } from "./pricing";

test("Корзина витрины учитывает разовую опцию только в первой позиции", () => {
  const { q, ...design } = initial(0);
  const line = item.parse({
    id: design.cat,
    color: 0,
    qty: q,
    custom: {
      ...design,
      gift: true,
      png: "data:image/png;base64,iVBORw0KGgo=",
    },
  });
  const catalog = { version: 1, entries: [] };
  const cart = [line, line];
  assert.equal(
    subtotal(cart, 0, catalog),
    price({ ...design, q, gift: true }).total,
  );
  assert.equal(subtotal(cart, 1, catalog), price({ ...design, q }).total);
});

test("Скидки и разовые опции", () => {
  for (const [q, discount] of [
    [5, 0],
    [9, 0],
    [10, 10],
    [29, 10],
    [30, 15],
    [49, 15],
    [50, 25],
  ] as const) {
    const value = price({
      ...initial(0),
      size: 0,
      q,
      gift: true,
      material: 1,
      extra: 1,
    });
    assert.equal(value.discount, discount);
    assert.equal(value.total, (85 * q * (100 - discount)) / 100 + 60);
  }
  assert.equal(
    price({ ...initial(2), gift: true, extra: 1, q: 10 }).total,
    3150,
  );
});
test("Экономия считается за тираж без разового сбора", () => {
  const design = { ...initial(0), size: 1, gift: true };
  const before = price({ ...design, q: 9 });
  const ten = price({ ...design, q: 10 });
  assert.equal(before.savings, 0);
  assert.equal(ten.total, before.total);
  assert.equal(ten.orderFee, 60);
  assert.equal(ten.savings, 58.5);
  const fifty = price({ ...design, q: 50 });
  assert.equal(fifty.savings, 731.25);
  assert.equal(fifty.next, undefined);
  assert.ok(fifty.total < price({ ...design, q: 49 }).total);
});

test("Персонализация товаров из каталога", () => {
  for (const [id, text, shape, shades] of [
    [
      0,
      "Handmade",
      "Скруглённый прямоугольник",
      [
        [3, "Карамель"],
        [0, "Шалфейный"],
        [1, "Молочный"],
      ],
    ],
    [
      2,
      "Мята",
      "Прямоугольник на ножке",
      [
        [0, "Шалфейный"],
        [2, "Терракота"],
        [7, "Графит"],
      ],
    ],
  ] as const) {
    for (const [color, name] of shades) {
      const d = catalogDesign(id, color);
      assert.ok(d);
      assert.equal(d.text, text);
      assert.equal(products[d.cat]!.shapes[d.shape], shape);
      assert.equal(palette[d.bg]![0], name);
      assert.notEqual(d.bg, d.fg);
      assert.equal(d.q, products[d.cat]!.min);
    }
  }
  assert.equal(catalogDesign(1, 1), undefined);
  assert.equal(catalogDesign(0, 7), undefined);
});
