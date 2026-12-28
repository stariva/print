"use client";

import { Button, toast } from "@acme/ui";
import { useMutation } from "@tanstack/react-query";
import { RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";

import { orpc } from "~/orpc/react";

export function RepeatRequestButton({ id }: { id: string }) {
  const router = useRouter();
  const repeat = useMutation({
    ...orpc.b2b.repeatRequest.mutationOptions(),
    onSuccess: () => {
      toast.success("Создана новая заявка по образцу");
      router.refresh();
    },
    onError: (error) => {
      toast.error(error.message || "Не удалось повторить заявку");
    },
  });

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={repeat.isPending}
      onClick={() => repeat.mutate({ id })}
    >
      <RotateCcw />
      Повторить
    </Button>
  );
}
