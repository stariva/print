"use client";

import { type FormEvent, useState } from "react";

async function post(path: string, body: Record<string, string>) {
  return fetch(`/api/auth/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function Login() {
  const [address, setAddress] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const email = address || String(form.get("email")).trim().toLowerCase();
    setError("");
    setBusy(true);
    try {
      const response = address
        ? await post("sign-in/email-otp", {
            email,
            otp: String(form.get("otp")),
          })
        : await post("email-otp/send-verification-otp", {
            email,
            type: "sign-in",
          });
      if (response.status === 429)
        setError("Слишком много запросов. Попробуйте позже.");
      else if (!response.ok)
        setError(
          address
            ? "Не удалось войти. Проверьте код или запросите новый."
            : "Не удалось запросить код. Попробуйте позже.",
        );
      else if (address) window.location.replace("/");
      else setAddress(email);
    } catch {
      setError("Нет связи с сервером. Повторите попытку.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="mt-5 space-y-6" onSubmit={submit}>
      <p className="text-muted-foreground">
        {address
          ? `Если для ${address} открыт доступ, на эту почту придёт код из шести цифр.`
          : "Введите почту администратора. Мы отправим одноразовый код для входа."}
      </p>
      <label className="block text-sm font-semibold">
        {address ? "Код из письма" : "Электронная почта"}
        <input
          key={address ? "otp" : "email"}
          name={address ? "otp" : "email"}
          type={address ? "text" : "email"}
          autoComplete={address ? "one-time-code" : "email"}
          inputMode={address ? "numeric" : "email"}
          pattern={address ? "[0-9]{6}" : undefined}
          maxLength={address ? 6 : 254}
          required
          readOnly={busy}
          className="mt-2 block w-full rounded-xl border bg-white p-4 text-base font-normal"
          placeholder={address ? "000000" : "name@example.com"}
        />
      </label>
      {error && (
        <p className="text-sm text-red-800" role="alert">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={busy}
        className="w-full rounded-full bg-primary p-4 font-semibold text-primary-foreground hover:brightness-110"
      >
        {busy ? "Подождите…" : address ? "Войти" : "Получить код"}
      </button>
      {address && (
        <button
          type="button"
          disabled={busy}
          className="text-sm underline underline-offset-4"
          onClick={() => {
            setAddress("");
            setError("");
          }}
        >
          Изменить адрес или запросить новый код
        </button>
      )}
    </form>
  );
}

export function Logout() {
  const [error, setError] = useState(false);
  async function logout() {
    const response = await post("sign-out", {}).catch(() => null);
    if (response?.ok) window.location.replace("/");
    else setError(true);
  }
  return (
    <button
      type="button"
      className="underline underline-offset-4"
      onClick={logout}
    >
      {error ? "Не удалось выйти. Повторить" : "Выйти"}
    </button>
  );
}
