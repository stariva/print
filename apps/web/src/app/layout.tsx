import type { Metadata } from "next";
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
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
