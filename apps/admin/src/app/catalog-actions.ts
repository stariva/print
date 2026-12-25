"use server";

import { listing } from "@acme/catalog";
import { readCatalog, saveListing } from "@acme/catalog/store";
import { logger } from "@acme/config";
import { revalidatePath } from "next/cache";
import sharp from "sharp";
import { getOwner } from "~/auth";
import { directory } from "./workshop-store";

export async function saveProduct(_previous: string, form: FormData) {
  if (!(await getOwner())) return "Нет доступа к мастерской.";
  const version = Number(form.get("version"));
  const id = form.get("id") === "new" ? null : Number(form.get("id"));
  const amount = String(form.get("price")).replace(",", ".");
  const parsed = listing.safeParse({
    name: form.get("name"),
    description: form.get("description"),
    category: form.get("category"),
    price: /^\d+(\.\d{1,2})?$/.test(amount)
      ? Math.round(Number(amount) * 100)
      : NaN,
    discount: Number(form.get("discount")),
    colors: [...new Set(form.getAll("colors").map(Number))],
    sizes: [
      ...new Set(
        String(form.get("sizes") ?? "")
          .split(",")
          .map((v) => v.trim())
          .filter(Boolean),
      ),
    ],
    published: form.get("published") === "on",
  });
  if (
    !parsed.success ||
    !Number.isSafeInteger(version) ||
    (id !== null && (!Number.isSafeInteger(id) || id < 0))
  ) {
    return "Проверьте название, категорию, цену, цвета и размеры. Укажите хотя бы один цвет.";
  }
  const file = form.get("photo");
  let photo: Uint8Array | undefined;
  if (file instanceof File && file.size) {
    if (file.size > 5 * 1024 * 1024)
      return "Фотография должна быть не больше 5 МБ.";
    try {
      const image = sharp(Buffer.from(await file.arrayBuffer()), {
        limitInputPixels: 25000000,
      });
      const { format } = await image.metadata();
      if (!["jpeg", "png", "webp"].includes(format))
        return "Выберите JPEG, PNG или WebP.";
      photo = await image
        .rotate()
        .resize(1200, 1200, { fit: "inside", withoutEnlargement: true })
        .webp({ quality: 86 })
        .toBuffer();
    } catch {
      return "Не удалось прочитать фото. Проверьте формат и разрешение (до 25 Мп).";
    }
  }
  try {
    const root = directory();
    if (
      parsed.data.published &&
      !photo &&
      (id === null ||
        (id >= 4 && !(await readCatalog(root)).entries[id]?.photo))
    ) {
      return "Добавьте фотографию перед публикацией или сохраните черновик.";
    }
    if (!(await saveListing(root, version, id, parsed.data, photo))) {
      return "Каталог уже изменён. Обновите страницу и повторите правку.";
    }
  } catch {
    logger.error("catalog.save_failed");
    return "Не удалось сохранить товар. Проверьте доступ к папке заказов.";
  }
  revalidatePath("/");
  return "";
}
