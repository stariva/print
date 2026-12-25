import type { Metadata } from "next";
import { ForgotPasswordForm } from "~/components/auth";

export const metadata: Metadata = {
  title: "Забыли пароль",
  description: "Сбросьте пароль",
};

export default function ForgotPasswordPage() {
  return <ForgotPasswordForm />;
}
