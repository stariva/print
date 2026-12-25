import "./styles.css";
export const metadata = {
  title: "StarivaPrint — мастерская 3D-печати",
  description:
    "Умная эстетика для дома, сада, творчества и праздников. Соберите свою 3D-бирку или выберите готовый подарок.",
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
