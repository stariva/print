"use server";

import { randomUUID } from "node:crypto";
import { logger } from "@acme/config";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getOwner } from "~/auth";
import { initial, production } from "./production";
import { resource } from "./resources";
import { updateResource, updateWorkshop } from "./workshop-store";

function numberField(raw: FormDataEntryValue | null) {
  return typeof raw === "string" && /^\d+([.,]\d{1,2})?$/.test(raw)
    ? Number(raw.replace(",", "."))
    : NaN;
}

export async function saveInventory(_previous: string, form: FormData) {
  if (!(await getOwner())) return "Нет доступа к мастерской.";
  const version = numberField(form.get("version"));
  const parsed = resource.safeParse({
    id: form.get("id") || randomUUID(),
    kind: form.get("kind"),
    name: form.get("name"),
    rate: numberField(form.get("rate")),
    color: form.get("color"),
    received: numberField(form.get("received")),
    threshold: numberField(form.get("threshold")),
    state: form.get("state"),
  });
  if (!parsed.success || !Number.isSafeInteger(version))
    return "Проверьте название, тариф и параметры.";
  try {
    if (!(await updateResource(version, parsed.data)))
      return "Данные уже изменены. Обновите страницу.";
  } catch {
    logger.error("workshop.resource_save_failed");
    return "Не удалось сохранить. Проверьте доступ к папке заказов.";
  }
  revalidatePath("/");
  return "";
}

export async function saveRecord(_previous: string, form: FormData) {
  if (!(await getOwner())) return "Нет доступа к мастерской.";
  const id = z.uuidv4().safeParse(form.get("id"));
  const version = z.string().regex(/^\d+$/).safeParse(form.get("version"));
  const values = Object.fromEntries(
    Object.keys(initial).map((key) => {
      const raw = form.get(key);
      if (key === "stage" || typeof raw !== "string") return [key, raw];
      return [key, numberField(raw)];
    }),
  );
  const record = production.safeParse({
    ...values,
    due: form.get("due") || undefined,
    materialId: form.get("materialId") || undefined,
    printerId: form.get("printerId") || undefined,
  });
  if (!id.success || !version.success || !record.success)
    return "Проверьте срок, статус, суммы и количество.";
  try {
    if (!(await updateWorkshop(id.data, Number(version.data), record.data))) {
      return "Заявка уже изменена. Обновите страницу перед сохранением.";
    }
  } catch {
    logger.error("workshop.save_failed");
    return "Не удалось сохранить изменения. Проверьте доступ к папке заказов.";
  }
  revalidatePath("/");
  return "";
}
