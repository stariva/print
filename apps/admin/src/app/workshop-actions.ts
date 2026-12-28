"use server";

import { randomUUID } from "node:crypto";
import { logger } from "@acme/config";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getOwner } from "~/auth";
import { validateB2BStatusChange } from "./b2b-statuses";
import { cabinetProductionOrder } from "./cabinet-b2b-production";
import { createOrder } from "./order-store";
import { initial, production } from "./production";
import { resource } from "./resources";
import { directory, updateResource, updateWorkshop } from "./workshop-store";

function centsField(raw: FormDataEntryValue | null) {
  if (typeof raw !== "string" || !raw.trim()) return null;
  if (!/^\d+([.,]\d{1,2})?$/.test(raw.trim())) return Number.NaN;
  return Math.round(Number(raw.replace(",", ".")) * 100);
}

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

const cabinetStatus = z.enum([
  "new",
  "quoted",
  "approved",
  "production",
  "ready",
  "completed",
  "cancelled",
]);

export async function saveB2BStatus(_previous: string, form: FormData) {
  if (!(await getOwner())) return "Нет доступа к мастерской.";
  const id = z.uuid().safeParse(form.get("id"));
  const status = cabinetStatus.safeParse(form.get("status"));
  const quotedTotalCents = centsField(form.get("quotedTotal"));
  if (
    !id.success ||
    !status.success ||
    Number.isNaN(quotedTotalCents) ||
    (quotedTotalCents !== null && quotedTotalCents > 1_000_000_000)
  )
    return "Проверьте статус и сумму предложения.";
  try {
    const { db, b2bRequest, eq } = await import("@acme/db");
    const currentRows = await db
      .select({
        status: b2bRequest.status,
        quotedTotalCents: b2bRequest.quotedTotalCents,
        productionOrderId: b2bRequest.productionOrderId,
      })
      .from(b2bRequest)
      .where(eq(b2bRequest.id, id.data))
      .limit(1);
    const current = currentRows[0];
    if (!current) return "Заявка не найдена.";
    const invalid = validateB2BStatusChange({
      currentStatus: current.status,
      currentQuotedTotalCents: current.quotedTotalCents,
      productionOrderId: current.productionOrderId,
      nextStatus: status.data,
      nextQuotedTotalCents: quotedTotalCents,
    });
    if (invalid) return invalid;
    const rows = await db
      .update(b2bRequest)
      .set({
        status: status.data,
        quotedTotalCents,
        updatedAt: new Date(),
      })
      .where(eq(b2bRequest.id, id.data))
      .returning({ id: b2bRequest.id });
    if (!rows.length) return "Заявка не найдена.";
  } catch {
    logger.error("workshop.b2b_status_save_failed");
    return "Не удалось сохранить статус. Проверьте подключение к базе.";
  }
  revalidatePath("/");
  return "";
}

export async function moveB2BToProduction(_previous: string, form: FormData) {
  if (!(await getOwner())) return "Нет доступа к мастерской.";
  const id = z.uuid().safeParse(form.get("id"));
  if (!id.success) return "Заявка не найдена.";
  try {
    const { and, b2bCompany, b2bRequest, db, eq, isNull, user } = await import(
      "@acme/db"
    );
    const rows = await db
      .select({
        id: b2bRequest.id,
        productType: b2bRequest.productType,
        quantity: b2bRequest.quantity,
        requestedDate: b2bRequest.requestedDate,
        pickupCity: b2bRequest.pickupCity,
        artworkUrl: b2bRequest.artworkUrl,
        artworkFileKey: b2bRequest.artworkFileKey,
        artworkFileName: b2bRequest.artworkFileName,
        note: b2bRequest.note,
        status: b2bRequest.status,
        quotedTotalCents: b2bRequest.quotedTotalCents,
        productionOrderId: b2bRequest.productionOrderId,
        companyName: b2bCompany.name,
        customerName: user.name,
        customerEmail: user.email,
      })
      .from(b2bRequest)
      .innerJoin(b2bCompany, eq(b2bCompany.id, b2bRequest.companyId))
      .innerJoin(user, eq(user.id, b2bRequest.createdById))
      .where(eq(b2bRequest.id, id.data))
      .limit(1);
    const row = rows[0];
    if (!row) return "Заявка не найдена.";
    if (row.productionOrderId) {
      revalidatePath("/");
      return "";
    }
    if (row.status !== "approved")
      return "Сначала заказчик должен согласовать расчёт.";
    if (row.quotedTotalCents === null)
      return "Сначала укажите сумму предложения.";
    const { data, record } = cabinetProductionOrder({
      productType: row.productType,
      quantity: row.quantity,
      requestedDate: row.requestedDate,
      pickupCity: row.pickupCity,
      artworkUrl: row.artworkUrl,
      artworkFileName: row.artworkFileName,
      artworkDownloadPath: row.artworkFileKey
        ? `/api/b2b-artwork/${row.id}`
        : null,
      note: row.note,
      quotedTotalCents: row.quotedTotalCents,
      companyName: row.companyName,
      customerName: row.customerName,
      customerEmail: row.customerEmail,
    });
    await createOrder(directory(), row.id, data, record);
    const updated = await db
      .update(b2bRequest)
      .set({
        status: "production",
        productionOrderId: row.id,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(b2bRequest.id, row.id),
          eq(b2bRequest.status, "approved"),
          isNull(b2bRequest.productionOrderId),
        ),
      )
      .returning({ id: b2bRequest.id });
    if (!updated.length) {
      const currentRows = await db
        .select({ productionOrderId: b2bRequest.productionOrderId })
        .from(b2bRequest)
        .where(eq(b2bRequest.id, row.id))
        .limit(1);
      if (currentRows[0]?.productionOrderId !== row.id)
        return "Заявка уже изменена. Обновите страницу.";
    }
  } catch (error) {
    logger.error("workshop.b2b_production_move_failed", error);
    return "Не удалось передать заявку в производство.";
  }
  revalidatePath("/");
  return "";
}
