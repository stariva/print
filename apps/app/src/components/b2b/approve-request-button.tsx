"use client";

import { Button, toast } from "@acme/ui";
import { useMutation } from "@tanstack/react-query";
import { CheckCircle2 } from "lucide-react";
import { useRouter } from "next/navigation";

import { orpc } from "~/orpc/react";

export function ApproveRequestButton({
  id,
  quotedTotalCents,
}: {
  id: string;
  quotedTotalCents: number;
}) {
  const router = useRouter();
  const approve = useMutation({
    ...orpc.b2b.approveRequest.mutationOptions(),
    onSuccess: () => {
      toast.success("Предложение согласовано");
      router.refresh();
    },
    onError: (error) => {
      toast.error(error.message || "Не удалось согласовать заявку");
    },
  });

  return (
    <Button
      type="button"
      size="sm"
      disabled={approve.isPending}
      onClick={() => approve.mutate({ id, quotedTotalCents })}
    >
      <CheckCircle2 />
      {approve.isPending ? "Согласование…" : "Согласовать цену"}
    </Button>
  );
}
