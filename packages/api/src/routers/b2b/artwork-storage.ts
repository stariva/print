import { randomUUID } from "node:crypto";

import { logger } from "@acme/config";
import {
  deleteObject,
  isStorageConfigured,
  uploadBufferToS3,
} from "@acme/storage";

import type { ObjectStorageGateway } from "../../storage-gateway";

const defaultStorage: ObjectStorageGateway = {
  isStorageConfigured,
  uploadBufferToS3,
  deleteObject,
};

export class ArtworkStorageUnavailableError extends Error {
  constructor() {
    super("Object storage is not configured");
  }
}

export class ArtworkUploadFailedError extends Error {
  constructor() {
    super("Artwork upload failed");
  }
}

export interface StoredArtwork {
  key: string;
  name: string;
  size: number;
  contentType: string;
}

function safeExtension(fileName: string) {
  const extension = fileName.split(".").at(-1)?.toLowerCase() ?? "bin";
  return extension.replace(/[^a-z0-9]/g, "") || "bin";
}

function artworkObjectKey(companyId: string, fileName: string) {
  return `b2b/${companyId}/${randomUUID()}/artwork.${safeExtension(fileName)}`;
}

export async function uploadB2BArtwork(
  file: File,
  companyId: string,
  storageOverride?: ObjectStorageGateway,
): Promise<StoredArtwork> {
  const storage = storageOverride ?? defaultStorage;
  if (!storage.isStorageConfigured())
    throw new ArtworkStorageUnavailableError();

  const key = artworkObjectKey(companyId, file.name);
  try {
    await storage.uploadBufferToS3(
      key,
      new Uint8Array(await file.arrayBuffer()),
      {
        contentType: file.type || "application/octet-stream",
        contentDisposition: "attachment",
        metadata: { companyid: companyId },
      },
    );
  } catch (error) {
    logger.error("b2b.artwork_upload_failed", error, { companyId, key });
    throw new ArtworkUploadFailedError();
  }

  return {
    key,
    name: file.name,
    size: file.size,
    contentType: file.type || "application/octet-stream",
  };
}

export async function deleteB2BArtworkQuietly(
  key: string,
  storageOverride?: ObjectStorageGateway,
) {
  try {
    const storage = storageOverride ?? defaultStorage;
    await storage.deleteObject(key);
  } catch (error) {
    logger.warn("b2b.artwork_cleanup_failed", { key, error: String(error) });
  }
}
