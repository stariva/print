import { env } from "~/env";

const escapeHtml = (s: string) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
export async function notifyOrder(
  id: string,
  header: string,
  cards: string[],
  footer: string,
  items: { png?: string }[],
) {
  const token = env.VITE_TELEGRAM_BOT_TOKEN,
    chat = env.VITE_TELEGRAM_CHAT_ID;
  if (!token || !chat)
    return { id, demo: [header, ...cards, footer].join("\n\n") };
  async function send(method: string, body: FormData) {
    body.append("chat_id", chat!);
    const res = await fetch(
      "https://api.telegram.org/bot" + token + "/" + method,
      { method: "POST", body, signal: AbortSignal.timeout(25000) },
    );
    if (!res.ok || !(await res.json()).ok) throw Error();
  }
  let message = "<b>" + escapeHtml(header) + "</b>";
  async function flush() {
    const data = new FormData();
    data.append("parse_mode", "HTML");
    data.append("text", message);
    await send("sendMessage", data);
    message = "№" + id;
  }
  for (const piece of [...cards.map(escapeHtml), "<b>" + footer + "</b>"]) {
    if (message.length + piece.length > 3950) await flush();
    message += "\n\n" + piece;
  }
  await flush();
  for (const [i, item] of items.entries()) {
    if (!item.png) continue;
    const form = new FormData();
    form.append(
      "photo",
      new Blob(
        [Uint8Array.from(Buffer.from(item.png.split(",")[1]!, "base64"))],
        { type: "image/png" },
      ),
      "print.png",
    );
    form.append("caption", "№" + id + " · " + cards[i]);
    await send("sendPhoto", form);
  }
  return { id };
}
