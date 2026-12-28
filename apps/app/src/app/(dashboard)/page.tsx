import { paths } from "@acme/config";
import { Badge, Card, CardContent, CardHeader, CardTitle } from "@acme/ui";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getSession } from "~/auth/server";
import {
  ApproveRequestButton,
  B2BRequestForm,
  CompanyOnboarding,
  RepeatRequestButton,
} from "~/components/b2b";
import { SiteHeader } from "~/components/layout";
import { api } from "~/orpc/server";

const statusLabels: Record<string, string> = {
  new: "Новая",
  quoted: "Рассчитана",
  approved: "Согласована",
  production: "В производстве",
  ready: "Готова",
  completed: "Завершена",
  cancelled: "Отменена",
};

const activeStatuses = new Set(["new", "quoted", "approved", "production"]);

function statusVariant(status: string): "default" | "secondary" | "outline" {
  if (status === "ready" || status === "production") return "default";
  if (status === "completed" || status === "cancelled") return "outline";
  return "secondary";
}

function fileSize(bytes: number) {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / 1024 / 1024).toLocaleString("ru-RU", {
      maximumFractionDigits: 1,
    })} МБ`;
  }
  return `${Math.max(1, Math.round(bytes / 1024)).toLocaleString("ru-RU")} КБ`;
}

export default function Page() {
  return (
    <>
      <SiteHeader title="B2B-кабинет" />
      <Suspense fallback={<p className="p-6">Загрузка B2B-кабинета…</p>}>
        <Dashboard />
      </Suspense>
    </>
  );
}

async function Dashboard() {
  const session = await getSession();
  if (!session?.user) redirect(paths.auth.login);
  const data = await api.b2b.overview();

  if (!data.company) {
    return (
      <main className="flex flex-1 items-center px-4 py-8 lg:px-6">
        <CompanyOnboarding />
      </main>
    );
  }

  const active = data.requests.filter((item) =>
    activeStatuses.has(item.status),
  ).length;
  const ordered = data.requests.reduce((sum, item) => sum + item.quantity, 0);
  const completed = data.requests.filter(
    (item) => item.status === "completed",
  ).length;
  const savedArtworks = Array.from(
    new Map(
      data.requests.flatMap((request) => {
        if (!request.artworkFileKey || !request.artworkFileName) return [];
        return [
          [
            request.artworkFileKey,
            {
              id: request.id,
              name: request.artworkFileName,
              size: request.artworkFileSize,
              productType: request.productType,
            },
          ] as const,
        ];
      }),
    ).values(),
  );

  return (
    <main className="flex flex-1 flex-col gap-6 px-4 py-6 lg:px-6">
      <section className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm text-muted-foreground">
              Компания
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{data.company.name}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {data.company.city} ·{" "}
              {data.membership?.role === "owner" ? "владелец" : "участник"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm text-muted-foreground">
              Активные заявки
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{active}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {ordered.toLocaleString("ru-RU")} изделий за всё время
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm text-muted-foreground">
              Завершено
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{completed}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              повторный заказ доступен из истории
            </p>
          </CardContent>
        </Card>
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,5fr)_minmax(340px,4fr)]">
        <section className="grid gap-4">
          <div>
            <h2 className="text-xl font-semibold">История заявок</h2>
            <p className="text-sm text-muted-foreground">
              Здесь видны этапы расчёта, согласования и производства.
            </p>
          </div>
          {data.requests.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-sm text-muted-foreground">
                Пока заявок нет. Отправьте первую — мастерская увидит её в
                разделе B2B.
              </CardContent>
            </Card>
          ) : (
            data.requests.map((request) => (
              <Card key={request.id}>
                <CardHeader>
                  <div>
                    <CardTitle>{request.productType}</CardTitle>
                    <p className="mt-2 text-sm text-muted-foreground">
                      {request.quantity.toLocaleString("ru-RU")} шт. ·{" "}
                      {new Date(request.createdAt).toLocaleDateString("ru-RU")}
                    </p>
                  </div>
                  <Badge variant={statusVariant(request.status)}>
                    {statusLabels[request.status] ?? request.status}
                  </Badge>
                </CardHeader>
                <CardContent className="grid gap-4">
                  <div className="grid gap-1 text-sm">
                    {request.quotedTotalCents !== null && (
                      <p className="font-medium">
                        <span className="font-normal text-muted-foreground">
                          Предложение мастерской:{" "}
                        </span>
                        {(request.quotedTotalCents / 100).toLocaleString(
                          "ru-RU",
                          { maximumFractionDigits: 2 },
                        )}{" "}
                        ₽ ·{" "}
                        {(
                          request.quotedTotalCents /
                          request.quantity /
                          100
                        ).toLocaleString("ru-RU", {
                          maximumFractionDigits: 2,
                        })}{" "}
                        ₽/шт.
                      </p>
                    )}
                    <p>
                      <span className="text-muted-foreground">Доставка: </span>
                      {request.pickupCity}
                    </p>
                    {request.requestedDate && (
                      <p>
                        <span className="text-muted-foreground">
                          Желаемая дата:{" "}
                        </span>
                        {new Date(
                          `${request.requestedDate}T00:00:00`,
                        ).toLocaleDateString("ru-RU")}
                      </p>
                    )}
                    {request.artworkFileName && (
                      <p>
                        <span className="text-muted-foreground">
                          Загруженный файл:{" "}
                        </span>
                        {request.artworkFileName}
                        {request.artworkFileSize
                          ? ` · ${fileSize(request.artworkFileSize)}`
                          : ""}
                      </p>
                    )}
                    {request.artworkUrl && (
                      <p>
                        <span className="text-muted-foreground">
                          Дополнительная ссылка:{" "}
                        </span>
                        <a
                          className="underline underline-offset-4"
                          href={request.artworkUrl}
                          rel="noreferrer"
                          target="_blank"
                        >
                          Открыть материалы
                        </a>
                      </p>
                    )}
                    <p>
                      <span className="text-muted-foreground">Задание: </span>
                      {request.note}
                    </p>
                    {request.repeatedFromId && (
                      <p className="text-muted-foreground">
                        Создана повтором предыдущей заявки
                      </p>
                    )}
                  </div>
                  {request.status === "quoted" &&
                    request.quotedTotalCents !== null && (
                      <p className="rounded-xl bg-muted p-3 text-sm text-muted-foreground">
                        Проверьте сумму и задание. После согласования мастерская
                        сможет передать заявку в производство; изменение цены
                        потребует нового подтверждения.
                      </p>
                    )}
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    {request.status === "quoted" &&
                      request.quotedTotalCents !== null && (
                        <ApproveRequestButton
                          id={request.id}
                          quotedTotalCents={request.quotedTotalCents}
                        />
                      )}
                    <RepeatRequestButton id={request.id} />
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </section>
        <B2BRequestForm
          defaultPickupCity={data.company.city}
          savedArtworks={savedArtworks}
        />
      </div>
    </main>
  );
}
