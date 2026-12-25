import type { Production } from "./production";

export type Job = {
  key: string;
  created: string;
  name: string;
  title: string;
  stage: Production["stage"];
  due?: string;
  printerId?: string;
  plannedMinutes: number;
};

export type ClientOrder = Pick<
  Job,
  "key" | "created" | "name" | "title" | "stage"
> & {
  contact: string;
  paid: number;
};

export function moscowDay(date: Date) {
  return date.toLocaleDateString("sv-SE", { timeZone: "Europe/Moscow" });
}

export function formatDay(day: string) {
  return day.split("-").reverse().join(".");
}

export function printQueue(jobs: Job[]) {
  return jobs
    .filter((job) => job.stage === "Новая" || job.stage === "В работе")
    .sort((a, b) => {
      if (!a.due && b.due) return 1;
      if (a.due && !b.due) return -1;
      return (
        (a.due ?? "").localeCompare(b.due ?? "") ||
        a.created.localeCompare(b.created)
      );
    });
}

export function phoneDigits(value: string) {
  if (!/^\+?[\d\s()-]+$/.test(value)) return "";
  const digits = value.replace(/\D/g, "");
  return /^8\d{10}$/.test(digits) && !value.startsWith("+")
    ? `7${digits.slice(1)}`
    : digits;
}

function contactKey({ contact, key }: ClientOrder) {
  const value = contact.trim().toLowerCase();
  const digits = phoneDigits(value);
  if (digits.length >= 10 && digits.length <= 15) return `tel:${digits}`;
  if (
    /^@[a-z][\w]{3,31}$/.test(value) ||
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
  )
    return value;
  // Don't merge unrelated buyers who supplied the same placeholder.
  return `order:${key}`;
}

export function clientHistory(orders: ClientOrder[]) {
  const clients = new Map<
    string,
    { name: string; contact: string; paid: number; orders: ClientOrder[] }
  >();
  for (const order of [...orders].sort((a, b) =>
    b.created.localeCompare(a.created),
  )) {
    const key = contactKey(order);
    let client = clients.get(key);
    if (!client) {
      client = {
        name: order.name,
        contact: order.contact,
        paid: 0,
        orders: [],
      };
      clients.set(key, client);
    }
    client.orders.push(order);
    client.paid += order.paid;
  }
  return [...clients.values()];
}
