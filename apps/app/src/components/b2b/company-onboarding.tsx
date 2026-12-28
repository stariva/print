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
  toast,
} from "@acme/ui";
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import type { FormEvent } from "react";

import { orpc } from "~/orpc/react";

export function CompanyOnboarding() {
  const router = useRouter();
  const createCompany = useMutation({
    ...orpc.b2b.createCompany.mutationOptions(),
    onSuccess: () => {
      toast.success("Профиль компании создан");
      router.refresh();
    },
    onError: (error) => {
      toast.error(error.message || "Не удалось создать компанию");
    },
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    createCompany.mutate({
      name: String(data.get("name") ?? ""),
      city: String(data.get("city") ?? ""),
    });
  }

  return (
    <Card className="mx-auto w-full max-w-2xl">
      <CardHeader>
        <CardTitle>Профиль компании</CardTitle>
        <CardDescription>
          Один раз укажите бренд и город — дальше заявки на тираж создаются в
          пару нажатий.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form className="grid gap-5" onSubmit={submit}>
          <div className="grid gap-2">
            <Label htmlFor="company-name">Название компании или бренда</Label>
            <Input
              id="company-name"
              name="name"
              maxLength={120}
              placeholder="Например, Studio Knit"
              required
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="company-city">Город</Label>
            <Input
              id="company-city"
              name="city"
              minLength={2}
              maxLength={120}
              placeholder="Москва"
              required
            />
          </div>
          <Button type="submit" disabled={createCompany.isPending}>
            {createCompany.isPending ? "Создание…" : "Создать профиль"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
