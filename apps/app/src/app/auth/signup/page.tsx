import type { Metadata } from "next";
import { UnifiedAuthForm } from "~/components/auth";

export const metadata: Metadata = {
  title: "Регистрация",
  description: "Создайте новый аккаунт",
};

export default function SignUpPage() {
  return <UnifiedAuthForm mode="signup" />;
}
