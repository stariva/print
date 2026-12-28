import { B2BProductionButton } from "./b2b-production-button";
import { B2BStatusForm } from "./b2b-status-form";
import { b2bStatuses } from "./b2b-statuses";
import { rubles } from "./production";

export type CabinetB2BRow = {
  id: string;
  companyName: string;
  companyCity: string;
  contactEmail: string;
  productType: string;
  quantity: number;
  requestedDate: string | null;
  pickupCity: string;
  artworkUrl: string | null;
  artworkFileKey: string | null;
  artworkFileName: string | null;
  artworkFileSize: number | null;
  note: string;
  status: string;
  quotedTotalCents: number | null;
  productionOrderId: string | null;
  createdAt: Date;
};

function label(status: string) {
  return b2bStatuses.find(([value]) => value === status)?.[1] ?? status;
}

function formatDate(value: string) {
  return new Date(`${value}T00:00:00`).toLocaleDateString("ru-RU");
}

function fileSize(bytes: number | null) {
  if (!bytes) return "";
  if (bytes >= 1024 * 1024) {
    return ` · ${(bytes / 1024 / 1024).toLocaleString("ru-RU", {
      maximumFractionDigits: 1,
    })} МБ`;
  }
  return ` · ${Math.max(1, Math.round(bytes / 1024)).toLocaleString("ru-RU")} КБ`;
}

export function CabinetB2B({ rows }: { rows: CabinetB2BRow[] }) {
  return (
    <section className="space-y-3">
      <div>
        <h3 className="text-lg font-semibold">Заявки из B2B-кабинета</h3>
        <p className="text-sm text-muted-foreground">
          Их создают авторизованные компании в личном кабинете. Статус сразу
          становится виден заказчику.
        </p>
      </div>
      {!rows.length && (
        <p className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">
          Пока нет заявок из кабинета.
        </p>
      )}
      {rows.map((row) => (
        <details key={row.id} className="rounded-2xl border bg-card">
          <summary className="cursor-pointer p-4">
            <span className="wrap-break-word font-semibold">
              Кабинет · {row.companyName} · {row.productType} ·{" "}
              {row.quantity.toLocaleString("ru-RU")} шт.
            </span>{" "}
            · {label(row.status)}
            <span className="mt-1 block text-sm text-muted-foreground">
              {new Date(row.createdAt).toLocaleString("ru-RU", {
                timeZone: "Europe/Moscow",
                dateStyle: "medium",
                timeStyle: "short",
              })}{" "}
              МСК
              {row.requestedDate &&
                ` · Желаемая дата: ${formatDate(row.requestedDate)}`}
            </span>
          </summary>
          <div className="grid gap-4 border-t p-4 text-sm">
            <div className="grid gap-2">
              <p>
                <span className="text-muted-foreground">Контакт: </span>
                {row.contactEmail}
              </p>
              <p>
                <span className="text-muted-foreground">Компания: </span>
                {row.companyName} · {row.companyCity}
              </p>
              {row.quotedTotalCents !== null && (
                <p>
                  <span className="text-muted-foreground">Предложение: </span>
                  {rubles(row.quotedTotalCents)} ·{" "}
                  {rubles(Math.round(row.quotedTotalCents / row.quantity))}/шт.
                </p>
              )}
              <p>
                <span className="text-muted-foreground">Доставка Ozon: </span>
                {row.pickupCity}
              </p>
              {row.artworkFileKey && (
                <p>
                  <span className="text-muted-foreground">Файл макета: </span>
                  <a
                    className="underline underline-offset-4"
                    href={`/api/b2b-artwork/${row.id}`}
                  >
                    {row.artworkFileName || "Скачать файл"}
                  </a>
                  {fileSize(row.artworkFileSize)}
                </p>
              )}
              {row.artworkUrl && (
                <p>
                  <span className="text-muted-foreground">
                    Дополнительная ссылка:{" "}
                  </span>
                  <a
                    className="underline underline-offset-4"
                    href={row.artworkUrl}
                    rel="noreferrer"
                    target="_blank"
                  >
                    Открыть материалы
                  </a>
                </p>
              )}
              <p className="whitespace-pre-wrap">
                <span className="text-muted-foreground">Задание: </span>
                {row.note}
              </p>
            </div>
            <B2BStatusForm
              id={row.id}
              status={row.status}
              quotedTotalCents={row.quotedTotalCents}
            />
            {row.productionOrderId ? (
              <a
                className="text-sm font-medium underline underline-offset-4"
                href={`/?section=orders&order=${row.productionOrderId.slice(0, 18)}`}
              >
                Открыть производственный заказ
              </a>
            ) : (
              row.status === "approved" && <B2BProductionButton id={row.id} />
            )}
          </div>
        </details>
      ))}
    </section>
  );
}
