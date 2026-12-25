import { expect, mock, spyOn, test } from "bun:test";

test("Уведомление экранирует текст и прикрепляет PNG макета", async () => {
  mock.module("~/env", () => ({
    env: { VITE_TELEGRAM_BOT_TOKEN: "test", VITE_TELEGRAM_CHAT_ID: "test" },
  }));
  const requests = spyOn(globalThis, "fetch").mockImplementation(async () =>
    Response.json({ ok: true }),
  );
  try {
    const { notifyOrder } = await import("./notify");
    await notifyOrder("42", "<Тест>", ["Бирка"], "Итого", [
      { png: "data:image/png;base64,iVBORw0KGgo=" },
    ]);
    expect(
      requests.mock.calls.map(([url]) => String(url).split("/").pop()),
    ).toEqual(["sendMessage", "sendPhoto"]);
    const message = requests.mock.calls[0]?.[1]?.body as FormData;
    const photo = requests.mock.calls[1]?.[1]?.body as FormData;
    expect(message.get("text")).toContain("&lt;Тест&gt;");
    expect((photo.get("photo") as Blob).type).toBe("image/png");
  } finally {
    requests.mockRestore();
  }
});
