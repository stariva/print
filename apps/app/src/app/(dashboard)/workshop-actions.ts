"use server";

import { isAdmin } from "@acme/auth/roles";
import { logger } from "@acme/config";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSession } from "~/auth/server";
import { initial, production } from "./production";
import { updateWorkshop } from "./workshop-store";

export async function saveRecord(_previous: string, form: FormData) {
  const session = await getSession();
  if (!session?.user.emailVerified || !isAdmin(session.user))
    return "Нет доступа к мастерской.";
  const id = z.uuidv4().safeParse(form.get("id"));
  const version = z.string().regex(/^\d+$/).safeParse(form.get("version"));
  const values = Object.fromEntries(
    Object.keys(initial).map((key) => {
      const raw = form.get(key);
      if (key === "stage" || typeof raw !== "string") return [key, raw];
      return [
        key,
        /^\d+([.,]\d{1,2})?$/.test(raw) ? Number(raw.replace(",", ".")) : NaN,
      ];
    }),
  );
  const record = production.safeParse(values);
  if (!id.success || !version.success || !record.success)
    return "Проверьте статус, суммы и количество.";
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
