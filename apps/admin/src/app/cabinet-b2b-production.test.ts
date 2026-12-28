import assert from "node:assert/strict";
import { test } from "node:test";
import { cabinetProductionOrder } from "./cabinet-b2b-production";

test("Согласованная заявка кабинета становится производственным заказом Ozon", () => {
  const { data, record } = cabinetProductionOrder({
    productType: "Бирки с логотипом",
    quantity: 50,
    requestedDate: "2027-01-20",
    pickupCity: "Москва, ПВЗ Ozon",
    artworkUrl: "https://disk.example.com/logo.pdf",
    artworkFileName: "logo.pdf",
    artworkDownloadPath: "/api/b2b-artwork/request-id",
    note: "Белый PLA, логотип чёрным",
    quotedTotalCents: 500_000,
    companyName: "Studio",
    customerName: "Максим",
    customerEmail: "owner@example.com",
  });

  assert.equal(data.total, 5000);
  assert.equal(data.business?.quantity, 50);
  assert.equal(data.business?.requestedDate, "2027-01-20");
  assert.equal(data.pickupPoint, "Москва, ПВЗ Ozon");
  assert.equal(data.items?.[0]?.subtotal, 5000);
  assert.equal(data.items?.[0]?.details, "Белый PLA, логотип чёрным");
  assert.match(data.note, /logo\.pdf/);
  assert.match(data.note, /\/api\/b2b-artwork\/request-id/);
  assert.equal(record.stage, "В работе");
  assert.equal(record.due, "2027-01-20");
  assert.equal(record.received, 0);
});
