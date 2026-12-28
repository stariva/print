import { b2bRequest } from "@acme/db";
import { b2bArtworkFileSchema } from "@acme/validators";
import { z } from "zod";

import { protectedProcedure } from "../../orpc";
import type { StoredArtwork } from "./artwork-storage";
import {
  ArtworkStorageUnavailableError,
  ArtworkUploadFailedError,
  deleteB2BArtworkQuietly,
  uploadB2BArtwork,
} from "./artwork-storage";
import { currentCompany, ownedRequest } from "./shared";

const requestInput = z.object({
  productType: z.string().trim().min(2).max(80),
  quantity: z.number().int().min(1).max(100_000),
  requestedDate: z.iso.date().optional(),
  pickupCity: z.string().trim().min(2).max(240),
  artworkUrl: z
    .url({ protocol: /^https?$/ })
    .max(500)
    .optional(),
  artwork: b2bArtworkFileSchema.optional(),
  reuseArtworkFromId: z.uuid().optional(),
  note: z.string().trim().min(2).max(2_000),
});

export const createRequest = protectedProcedure
  .errors({
    COMPANY_NOT_FOUND: { message: "Сначала создайте профиль компании" },
    STORAGE_UNAVAILABLE: {
      message: "Хранилище файлов не настроено. Отправьте заявку без файла.",
    },
    ARTWORK_UPLOAD_FAILED: {
      message: "Не удалось сохранить файл. Попробуйте ещё раз.",
    },
    ARTWORK_NOT_FOUND: { message: "Сохранённый файл макета не найден" },
  })
  .input(requestInput)
  .handler(async ({ context, input, errors }) => {
    const current = await currentCompany(context);
    if (!current) throw errors.COMPANY_NOT_FOUND();
    const { artwork, reuseArtworkFromId, ...values } = input;
    let storedArtwork: StoredArtwork | undefined;
    if (artwork) {
      try {
        storedArtwork = await uploadB2BArtwork(
          artwork,
          current.company.id,
          context.storage,
        );
      } catch (error) {
        if (error instanceof ArtworkStorageUnavailableError) {
          throw errors.STORAGE_UNAVAILABLE();
        }
        if (error instanceof ArtworkUploadFailedError) {
          throw errors.ARTWORK_UPLOAD_FAILED();
        }
        throw error;
      }
    } else if (reuseArtworkFromId) {
      const source = await ownedRequest(
        context,
        current.company.id,
        reuseArtworkFromId,
      );
      if (
        !source?.artworkFileKey ||
        !source.artworkFileName ||
        !source.artworkFileSize ||
        !source.artworkContentType
      ) {
        throw errors.ARTWORK_NOT_FOUND();
      }
      storedArtwork = {
        key: source.artworkFileKey,
        name: source.artworkFileName,
        size: source.artworkFileSize,
        contentType: source.artworkContentType,
      };
    }

    let request: typeof b2bRequest.$inferSelect | undefined;
    try {
      [request] = await context.db
        .insert(b2bRequest)
        .values({
          ...values,
          artworkFileKey: storedArtwork?.key,
          artworkFileName: storedArtwork?.name,
          artworkFileSize: storedArtwork?.size,
          artworkContentType: storedArtwork?.contentType,
          companyId: current.company.id,
          createdById: context.session.user.id,
        })
        .returning();
    } catch (error) {
      if (storedArtwork && artwork) {
        await deleteB2BArtworkQuietly(storedArtwork.key, context.storage);
      }
      throw error;
    }
    if (!request) throw new Error("Failed to create request");
    return request;
  });
