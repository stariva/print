import { and, b2bRequest, eq } from "@acme/db";
import { z } from "zod";

import { protectedProcedure } from "../../orpc";
import { currentCompany, ownedRequest } from "./shared";

export const approveRequest = protectedProcedure
  .errors({
    COMPANY_NOT_FOUND: { message: "Сначала создайте профиль компании" },
    NOT_FOUND: { message: "Заявка не найдена" },
    INVALID_STATE: { message: "Заявку пока нельзя согласовать" },
  })
  .input(
    z.object({
      id: z.uuid(),
      quotedTotalCents: z.number().int().min(0).max(1_000_000_000),
    }),
  )
  .handler(async ({ context, input, errors }) => {
    const current = await currentCompany(context);
    if (!current) throw errors.COMPANY_NOT_FOUND();
    const source = await ownedRequest(context, current.company.id, input.id);
    if (!source) throw errors.NOT_FOUND();
    if (source.status === "approved") return source;
    if (
      source.status !== "quoted" ||
      source.quotedTotalCents === null ||
      source.quotedTotalCents !== input.quotedTotalCents
    )
      throw errors.INVALID_STATE();
    const [request] = await context.db
      .update(b2bRequest)
      .set({ status: "approved", updatedAt: new Date() })
      .where(
        and(
          eq(b2bRequest.id, input.id),
          eq(b2bRequest.companyId, current.company.id),
          eq(b2bRequest.status, "quoted"),
          eq(b2bRequest.quotedTotalCents, input.quotedTotalCents),
        ),
      )
      .returning();
    if (!request) throw errors.INVALID_STATE();
    return request;
  });
