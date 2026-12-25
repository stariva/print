import type { Metadata } from "next";
import { Suspense } from "react";
import { ClientStatus } from "~/components/client-status";
import { StatusDetails } from "~/components/status-details";
import { StatusPanel } from "~/components/status-panel";
import { ORPCReactProvider } from "~/orpc/react";
import { api } from "~/orpc/server";
import "./status.css";

export const metadata: Metadata = {
  title: "Статус API | StarivaPrint",
  robots: { index: false },
};

async function ServerStatus() {
  const status = await api.system.status({ detailed: false });
  return (
    <StatusPanel title="Сервер" badge="RSC">
      <StatusDetails {...status} />
    </StatusPanel>
  );
}

export default function StatusPage() {
  return (
    <main className="wrap">
      <h1>Статус API</h1>
      <div className="grid gap-5 md:grid-cols-2">
        <Suspense fallback={<p>Проверяем сервер…</p>}>
          <ServerStatus />
        </Suspense>
        <ORPCReactProvider>
          <ClientStatus />
        </ORPCReactProvider>
      </div>
    </main>
  );
}
