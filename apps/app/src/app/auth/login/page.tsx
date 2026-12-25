import type { Metadata } from "next";
import { UnifiedAuthForm } from "~/components/auth";

export const metadata: Metadata = {
  title: "Вход",
  description: "Войдите в свой аккаунт",
};

export default function LoginPage() {
  return <UnifiedAuthForm mode="signin" />;
}
