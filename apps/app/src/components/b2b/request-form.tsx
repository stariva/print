"use client";

import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Textarea,
  toast,
} from "@acme/ui";
import { B2B_ARTWORK_ACCEPT, isB2BArtworkFile } from "@acme/validators";
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { type FormEvent, useRef } from "react";

import { orpc } from "~/orpc/react";

const productExamples = [
  "Бирки с логотипом",
  "Топперы для цветов",
  "Номерки для кафе",
  "Корпоративные сувениры",
  "Серийное изделие",
];

export function B2BRequestForm({
  defaultPickupCity,
  savedArtworks,
}: {
  defaultPickupCity: string;
  savedArtworks: {
    id: string;
    name: string;
    size: number | null;
    productType: string;
  }[];
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const createRequest = useMutation({
    ...orpc.b2b.createRequest.mutationOptions(),
    onSuccess: () => {
      toast.success("Заявка отправлена мастерской");
      formRef.current?.reset();
      router.refresh();
    },
    onError: (error) => {
      toast.error(error.message || "Не удалось отправить заявку");
    },
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const requestedDate = String(data.get("requestedDate") ?? "");
    const artworkValue = data.get("artwork");
    const artwork =
      artworkValue instanceof File && artworkValue.size > 0
        ? artworkValue
        : undefined;
    if (artwork && !isB2BArtworkFile(artwork)) {
      toast.error(
        "Поддерживаются PDF, изображения и 3D-модели размером до 20 МБ",
      );
      return;
    }
    const reuseArtworkFromId =
      String(data.get("reuseArtworkFromId") ?? "") || undefined;
    createRequest.mutate({
      productType: String(data.get("productType") ?? ""),
      quantity: Number(data.get("quantity") ?? 0),
      requestedDate: requestedDate || undefined,
      pickupCity: String(data.get("pickupCity") ?? ""),
      artworkUrl: String(data.get("artworkUrl") ?? "") || undefined,
      artwork,
      reuseArtworkFromId: artwork ? undefined : reuseArtworkFromId,
      note: String(data.get("note") ?? ""),
    });
  }

  return (
    <Card id="new-request">
      <CardHeader>
        <CardTitle>Новая заявка на тираж</CardTitle>
        <CardDescription>
          Мастерская рассчитает цену, согласует макет и затем выставит счёт
          через ЮKassa.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form ref={formRef} className="grid gap-5" onSubmit={submit}>
          <div className="grid gap-2">
            <Label htmlFor="product-type">Что нужно изготовить</Label>
            <Input
              id="product-type"
              name="productType"
              list="b2b-product-examples"
              minLength={2}
              maxLength={80}
              placeholder="Например, бирки с логотипом"
              required
            />
            <datalist id="b2b-product-examples">
              {productExamples.map((item) => (
                <option key={item} value={item} />
              ))}
            </datalist>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="quantity">Количество, шт.</Label>
              <Input
                id="quantity"
                name="quantity"
                type="number"
                min={1}
                max={100000}
                placeholder="50"
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="requested-date">Желаемая дата готовности</Label>
              <Input id="requested-date" name="requestedDate" type="date" />
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="pickup-city">Город и ПВЗ Ozon для доставки</Label>
            <Input
              id="pickup-city"
              name="pickupCity"
              defaultValue={defaultPickupCity}
              minLength={2}
              maxLength={240}
              required
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="artwork">Файл логотипа, макета или 3D-модели</Label>
            <Input
              id="artwork"
              name="artwork"
              type="file"
              accept={B2B_ARTWORK_ACCEPT}
            />
            <p className="text-xs text-muted-foreground">
              PDF, изображение или модель до 20 МБ. Файл сохранится в заявке и
              будет использоваться при повторном заказе.
            </p>
          </div>
          {savedArtworks.length > 0 && (
            <div className="grid gap-2">
              <Label htmlFor="reuse-artwork">
                Или использовать сохранённый макет
              </Label>
              <select
                id="reuse-artwork"
                name="reuseArtworkFromId"
                className="h-9 w-full rounded-md border border-input bg-transparent px-2.5 py-1 text-base shadow-xs outline-none transition-[color,box-shadow] focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm dark:bg-input/30"
                defaultValue=""
              >
                <option value="">Не использовать сохранённый файл</option>
                {savedArtworks.map((artwork) => (
                  <option key={artwork.id} value={artwork.id}>
                    {artwork.name} · {artwork.productType}
                  </option>
                ))}
              </select>
              <p className="text-xs text-muted-foreground">
                Если выбрать новый файл, он заменит сохранённый в этой заявке.
              </p>
            </div>
          )}
          <div className="grid gap-2">
            <Label htmlFor="artwork-url">
              Или ссылка на дополнительные материалы
            </Label>
            <Input
              id="artwork-url"
              name="artworkUrl"
              type="url"
              maxLength={500}
              placeholder="https://disk.yandex.ru/…"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="note">Техническое задание</Label>
            <Textarea
              id="note"
              name="note"
              minLength={2}
              maxLength={2000}
              placeholder="Размер, цвет, материал, текст и особенности нанесения"
              required
              rows={5}
            />
          </div>
          <Button type="submit" disabled={createRequest.isPending}>
            {createRequest.isPending ? "Отправка…" : "Отправить на расчёт"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
