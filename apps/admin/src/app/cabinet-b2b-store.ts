import "server-only";

import { logger } from "@acme/config";
import { b2bCompany, b2bRequest, db, desc, eq, user } from "@acme/db";

import type { CabinetB2BRow } from "./cabinet-b2b";

export async function readCabinetB2B(): Promise<{
  rows: CabinetB2BRow[];
  failed: boolean;
}> {
  try {
    const rows = await db
      .select({
        id: b2bRequest.id,
        companyName: b2bCompany.name,
        companyCity: b2bCompany.city,
        contactEmail: user.email,
        productType: b2bRequest.productType,
        quantity: b2bRequest.quantity,
        requestedDate: b2bRequest.requestedDate,
        pickupCity: b2bRequest.pickupCity,
        artworkUrl: b2bRequest.artworkUrl,
        artworkFileKey: b2bRequest.artworkFileKey,
        artworkFileName: b2bRequest.artworkFileName,
        artworkFileSize: b2bRequest.artworkFileSize,
        note: b2bRequest.note,
        status: b2bRequest.status,
        quotedTotalCents: b2bRequest.quotedTotalCents,
        productionOrderId: b2bRequest.productionOrderId,
        createdAt: b2bRequest.createdAt,
      })
      .from(b2bRequest)
      .innerJoin(b2bCompany, eq(b2bCompany.id, b2bRequest.companyId))
      .innerJoin(user, eq(user.id, b2bRequest.createdById))
      .orderBy(desc(b2bRequest.createdAt))
      .limit(100);
    return { rows, failed: false };
  } catch {
    logger.error("workshop.cabinet_b2b_read_failed");
    return { rows: [], failed: true };
  }
}
