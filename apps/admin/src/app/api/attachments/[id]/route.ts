import { readFile } from "node:fs/promises";
import path from "node:path";
import { getOwner } from "~/auth";
import { readOrder } from "../../../order-store";
import { directory } from "../../../workshop-store";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await getOwner())) return new Response(null, { status: 403 });
  const { id } = await params;
  try {
    const root = directory();
    const order = await readOrder(root, id);
    if (!order.attachment) return new Response(null, { status: 404 });
    const file = await readFile(path.join(root, order.id, "attachment.bin"));
    const filename = encodeURIComponent(
      path.basename(order.attachment),
    ).replace(/['()*]/g, (char) => `%${char.charCodeAt(0).toString(16)}`);
    return new Response(new Uint8Array(file), {
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Disposition": `attachment; filename*=UTF-8''${filename}`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response(null, { status: 404 });
  }
}
