import type { NewOrder } from "./order-store";
import { initial, type Production } from "./production";

export function cabinetProductionOrder(row: {
  productType: string;
  quantity: number;
  requestedDate: string | null;
  pickupCity: string;
  artworkUrl: string | null;
  artworkFileName?: string | null;
  artworkDownloadPath?: string | null;
  note: string;
  quotedTotalCents: number;
  companyName: string;
  customerName: string;
  customerEmail: string;
}): { data: NewOrder; record: Production } {
  const total = row.quotedTotalCents / 100;
  const artworkLines: string[] = [];
  if (row.artworkDownloadPath) {
    artworkLines.push(
      `Файл макета: ${row.artworkFileName || "загруженный файл"} — ${row.artworkDownloadPath}`,
    );
  }
  if (row.artworkUrl) {
    artworkLines.push(`Дополнительная ссылка на материалы: ${row.artworkUrl}`);
  }
  return {
    data: {
      name: row.customerName || row.companyName,
      contact: row.customerEmail,
      note: artworkLines.length
        ? artworkLines.join("\n")
        : "Заявка из B2B-кабинета",
      delivery: "Ozon",
      pickupPoint: row.pickupCity,
      business: {
        company: row.companyName,
        quantity: row.quantity,
        requestedDate: row.requestedDate ?? undefined,
      },
      total,
      items: [
        {
          title: row.productType,
          details: row.note,
          qty: row.quantity,
          subtotal: total,
        },
      ],
    },
    record: {
      ...initial,
      stage: "В работе",
      due: row.requestedDate ?? undefined,
    },
  };
}
