import assert from "node:assert/strict";
import { mkdtemp, readdir, rmdir, unlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { available, unitPrice } from "./index";
import {
  photoResponse,
  publishedCatalog,
  readCatalog,
  saveListing,
} from "./store";

test("Публикация, смена цены, скрытие фото и защита от одновременных правок", async () => {
  const root = await mkdtemp(path.join(tmpdir(), "stariva-catalog-"));
  try {
    const { entries } = await readCatalog(root);
    const id = entries.length;
    const draft = {
      ...entries[0]!,
      price: 10005,
      discount: 10,
      sizes: ["60 мм"],
      published: false,
    };
    assert.ok(await saveListing(root, 0, null, draft, new Uint8Array([1, 2])));
    const hidden = await publishedCatalog(root);
    assert.equal(hidden.entries[id], null);
    const photo = (await readCatalog(root)).entries[id]?.photo;
    assert.ok(photo);
    assert.equal((await photoResponse(root, photo)).status, 404);
    const active = { ...draft, published: true };
    const writes = await Promise.all([
      saveListing(root, 1, id, active),
      saveListing(root, 1, id, active),
    ]);
    assert.equal(writes.filter(Boolean).length, 1);
    const catalog = await publishedCatalog(root);
    const item = { id, color: 3, size: "60 мм" };
    assert.ok(available(catalog, item));
    assert.ok(!available(catalog, { ...item, size: "80 мм" }));
    assert.ok(!available(catalog, { ...item, color: 9 }));
    assert.equal(unitPrice(catalog.entries[id]!), 9005);
    assert.equal((await photoResponse(root, photo)).status, 200);
    assert.ok(await saveListing(root, 2, id, { ...draft, price: 20000 }));
    assert.equal((await photoResponse(root, photo)).status, 404);
    assert.ok(!available(await publishedCatalog(root), item));
    assert.equal(unitPrice(catalog.entries[id]!), 9005);
  } finally {
    const dir = path.join(root, "catalog");
    for (const file of await readdir(dir)) await unlink(path.join(dir, file));
    await rmdir(dir);
    await rmdir(root);
  }
});
