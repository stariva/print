import { isAdmin } from "@acme/auth/roles";
import { paths } from "@acme/config";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getSession } from "~/auth/server";
import {
  ChartAreaInteractive,
  DataTable,
  SectionCards,
} from "~/components/dashboard";
import { SiteHeader } from "~/components/layout";
import data from "./data.json";
import { Workshop } from "./workshop";

export default function Page() {
  return (
    <Suspense fallback={<p className="p-6">Загрузка кабинета…</p>}>
      <Dashboard />
    </Suspense>
  );
}

async function Dashboard() {
  const session = await getSession();
  if (!session?.user) redirect(paths.auth.login);
  if (isAdmin(session.user)) {
    if (!session.user.emailVerified) {
      return (
        <p className="p-6">
          Для доступа к заказам подтвердите почту: выйдите из аккаунта и войдите
          по коду из письма.
        </p>
      );
    }
    return <Workshop />;
  }
  return (
    <>
      <SiteHeader />
      <div className="flex flex-1 flex-col">
        <div className="@container/main flex flex-1 flex-col gap-2">
          <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
            <SectionCards />
            <div className="px-4 lg:px-6">
              <ChartAreaInteractive />
            </div>
            <DataTable data={data} />
          </div>
        </div>
      </div>
    </>
  );
}
