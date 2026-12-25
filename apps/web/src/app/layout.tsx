import { publishedCatalog } from "@acme/catalog/store";
import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { orders } from "~/orders-directory";
import { CatalogContext } from "./catalog-context";
import "./styles.css";

const title = "StarivaPrint — мастерская 3D-печати";
const description =
  "Бирки для рукоделия, садовые таблички и украшения на заказ. Создайте свой макет и узнайте цену в 3D-конфигураторе.";
export const metadata: Metadata = {
  title,
  description,
  openGraph: {
    title,
    description,
    locale: "ru_RU",
    siteName: "StarivaPrint",
    type: "website",
    images: [
      { url: "/hero.webp", alt: "Бирки и снежинка из мастерской StarivaPrint" },
    ],
  },
  metadataBase: new URL("https://starivaprint.ru"),
  icons: { icon: "/mark.svg" },
};
async function CatalogProvider({ children }: { children: React.ReactNode }) {
  await connection();
  return (
    <CatalogContext value={await publishedCatalog(orders())}>
      {children}
    </CatalogContext>
  );
}
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body>
        <Suspense fallback={<p className="wrap">Загружаем каталог…</p>}>
          <CatalogProvider>{children}</CatalogProvider>
        </Suspense>
      </body>
    </html>
  );
}
