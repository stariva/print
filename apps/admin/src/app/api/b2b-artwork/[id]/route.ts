import { logger } from "@acme/config";
import { b2bRequest, db, eq } from "@acme/db";
import { downloadObject, isStorageConfigured } from "@acme/storage";
import { z } from "zod";
import { getOwner } from "~/auth";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await getOwner())) return new Response(null, { status: 403 });
  const id = z.uuidv4().safeParse((await params).id);
  if (!id.success) return new Response(null, { status: 404 });

  const rows = await db
    .select({
      key: b2bRequest.artworkFileKey,
      fileName: b2bRequest.artworkFileName,
    })
    .from(b2bRequest)
    .where(eq(b2bRequest.id, id.data))
    .limit(1);
  const artwork = rows[0];
  if (!artwork?.key) return new Response(null, { status: 404 });
  if (!isStorageConfigured()) return new Response(null, { status: 503 });

  try {
    const object = await downloadObject(artwork.key);
    const body = new Uint8Array(object.body.byteLength);
    body.set(object.body);
    const fileName = encodeURIComponent(
      artwork.fileName || "artwork.bin",
    ).replace(/['()*]/g, (char) => `%${char.charCodeAt(0).toString(16)}`);
    return new Response(body, {
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Length": String(object.body.byteLength),
        "Content-Disposition": `attachment; filename*=UTF-8''${fileName}`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    logger.error("workshop.b2b_artwork_download_failed", error);
    return new Response(null, { status: 502 });
  }
}
