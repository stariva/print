import { b2bRequest } from "@acme/db";
import { z } from "zod";

import { protectedProcedure } from "../../orpc";
import { currentCompany, ownedRequest } from "./shared";

export const repeatRequest = protectedProcedure
  .errors({
    COMPANY_NOT_FOUND: { message: "Сначала создайте профиль компании" },
    NOT_FOUND: { message: "Заявка не найдена" },
  })
  .input(z.object({ id: z.uuid() }))
  .handler(async ({ context, input, errors }) => {
    const current = await currentCompany(context);
    if (!current) throw errors.COMPANY_NOT_FOUND();
    const source = await ownedRequest(context, current.company.id, input.id);
    if (!source) throw errors.NOT_FOUND();
    const [request] = await context.db
      .insert(b2bRequest)
      .values({
        companyId: source.companyId,
        createdById: context.session.user.id,
        productType: source.productType,
        quantity: source.quantity,
        pickupCity: source.pickupCity,
        artworkUrl: source.artworkUrl,
        artworkFileKey: source.artworkFileKey,
        artworkFileName: source.artworkFileName,
        artworkFileSize: source.artworkFileSize,
        artworkContentType: source.artworkContentType,
        note: source.note,
        repeatedFromId: source.id,
      })
      .returning();
    if (!request) throw new Error("Failed to create request");
    return request;
  });
