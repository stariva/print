import type { Metadata } from "next";
import { OTPForm } from "~/components/auth";

export const metadata: Metadata = {
  title: "Подтверждение кода",
  description: "Введите код подтверждения",
};

export default function OTPPage() {
  return (
    <div className="w-full max-w-xs self-center">
      <OTPForm />
    </div>
  );
}
