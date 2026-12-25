import type { Metadata } from "next";
import { Suspense } from "react";
import { ResetPasswordForm } from "~/components/auth";

export const metadata: Metadata = {
  title: "Сброс пароля",
  description: "Задайте новый пароль для своего аккаунта",
};

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div>Загрузка…</div>}>
      <ResetPasswordForm />
    </Suspense>
  );
}
