"use server";

import { logger } from "@acme/config";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getOwner } from "~/auth";
import { env } from "~/env";
import { directory } from "./workshop-store";
import { processPayment } from "./yookassa";

export async function paymentAction(_previous: string, form: FormData) {
  if (!(await getOwner())) return "Нет доступа к мастерской.";
  const shop = env.YOOKASSA_SHOP_ID,
    secret = env.YOOKASSA_SECRET_KEY,
    returnUrl = env.YOOKASSA_RETURN_URL;
  if (!shop || !secret || !returnUrl) return "ЮKassa не настроена.";
  const id = z.uuidv4().safeParse(form.get("id"));
  const version = Number(form.get("version"));
  if (!id.success || !Number.isSafeInteger(version))
    return "Проверьте номер заказа.";
  let message: string;
  try {
    const quote =
      form.get("action") === "create"
        ? {
            goods: Number(form.get("goods")),
            shipping: Number(form.get("shipping")),
          }
        : null;
    message = await processPayment(
      directory(),
      id.data,
      version,
      { shop, secret, returnUrl },
      quote,
    );
  } catch {
    logger.error("workshop.payment_failed");
    message =
      "Не удалось подтвердить платёж. Проверьте настройки и повторите проверку.";
  }
  revalidatePath("/");
  return message;
}
