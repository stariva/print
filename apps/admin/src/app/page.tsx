import { readCatalog } from "@acme/catalog/store";
import { Suspense } from "react";
import { getOwner } from "~/auth";
import { env } from "~/env";
import { CatalogEditor } from "./catalog-editor";
import { Login, Logout } from "./login";
import { Workshop } from "./workshop";
import { directory } from "./workshop-store";

function Brand() {
  return (
    <span className="inline-flex items-center gap-3 text-xl font-bold tracking-tight">
      <svg
        aria-hidden="true"
        width="36"
        height="36"
        viewBox="-24 -24 48 48"
        fill="currentColor"
      >
        {[0, 40, 80, 120, 160, 200, 240, 280, 320].map((angle) => (
          <ellipse
            key={angle}
            transform={`rotate(${angle})`}
            cy="-14"
            rx="4"
            ry="9"
          />
        ))}
      </svg>
      StarivaPrint
    </span>
  );
}

function Cover() {
  return (
    <div className="cover">
      <Brand />
      <svg
        className="relief"
        aria-hidden="true"
        viewBox="-260 -260 520 520"
        fill="none"
        stroke="currentColor"
      >
        {Array.from({ length: 42 }, (_, i) => i + 1).map((layer) => (
          <path
            key={layer}
            transform={`rotate(${layer * 1.6}) scale(${1 - layer * 0.018})`}
            d="M0 -244 C60 -244 67 -149 141 -141 S251 -58 210 12 S221 160 130 180 S50 262 -28 220 S-178 222 -192 122 S-274 26 -214 -61 S-207 -184 -118 -187 S-69 -244 0 -244Z"
          />
        ))}
      </svg>
      <p className="relative font-serif text-3xl sm:text-4xl">
        Мастерская 3D-печати
      </p>
    </div>
  );
}

const sections = [
  ["overview", "Обзор"],
  ["orders", "Заказы"],
  ["business", "B2B"],
  ["catalog", "Каталог"],
  ["queue", "Производство"],
  ["clients", "Клиенты"],
  ["finance", "Финансы"],
  ["material", "Склад"],
  ["printer", "Принтеры"],
] as const;
type PageProps = {
  searchParams: Promise<{
    section?: string | string[];
    order?: string | string[];
    price?: string | string[];
  }>;
};

async function Panel({ searchParams }: PageProps) {
  const owner = await getOwner();
  if (!owner)
    return (
      <main className="login-shell">
        <Cover />
        <div className="grid place-items-center px-6 py-10">
          <div className="w-full max-w-sm">
            <h1 className="font-serif text-4xl">Вход в мастерскую</h1>
            {env.WORKSHOP_ADMIN_EMAILS.length ? (
              <Login />
            ) : (
              <p className="mt-5">
                Доступ пока не настроен. Укажите WORKSHOP_ADMIN_EMAILS на
                сервере.
              </p>
            )}
          </div>
        </div>
      </main>
    );
  const { section: requested, order, price } = await searchParams;
  const suggestion =
    typeof price === "string" &&
    /^[1-9]\d{0,8}$/.test(price) &&
    Number(price) <= 100000000
      ? Number(price)
      : undefined;
  const active = sections.find(([key]) => key === requested)?.[0] ?? "overview";
  return (
    <>
      <header className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-6 md:px-8">
        <Brand />
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <span className="break-all">{owner.email}</span>
          <Logout />
        </div>
      </header>
      <nav
        className="mx-auto mb-6 grid max-w-6xl grid-cols-2 gap-2 px-4 sm:flex sm:flex-wrap md:px-8"
        aria-label="Разделы мастерской"
      >
        {sections.map(([key, title]) => (
          <a
            key={key}
            href={key === "overview" ? "/" : `/?section=${key}`}
            aria-current={key === active ? "page" : undefined}
            className="rounded-full border px-5 py-2.5 text-center text-sm font-semibold hover:border-primary aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground"
          >
            {title}
          </a>
        ))}
      </nav>
      {active === "catalog" ? (
        <CatalogEditor
          catalog={await readCatalog(directory())}
          suggestion={suggestion}
        />
      ) : (
        <Workshop
          section={active}
          orderKey={typeof order === "string" ? order : undefined}
        />
      )}
    </>
  );
}

export default function Page({ searchParams }: PageProps) {
  return (
    <Suspense fallback={<p className="p-6">Проверяем доступ…</p>}>
      <Panel searchParams={searchParams} />
    </Suspense>
  );
}
