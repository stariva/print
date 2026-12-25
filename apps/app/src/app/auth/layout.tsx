import { APP_CONFIG, paths } from "@acme/config";
import Link from "next/link";
import { redirect } from "next/navigation";
import { type ReactNode, Suspense } from "react";

import { getSession } from "~/auth/server";

const inks = ["#0796ab", "#dc3873", "#efa21c"];
const petals = Array.from({ length: 9 }, (_, i) => ({
  angle: i * 40,
  ink: inks[i % inks.length],
}));

function PrintMark() {
  return (
    <svg
      aria-hidden="true"
      viewBox="-24 -24 48 48"
      className="size-11 shrink-0"
    >
      {petals.map(({ angle, ink }) => (
        <ellipse
          key={angle}
          transform={`rotate(${angle})`}
          cy="-13"
          rx="6"
          ry="10"
          fill={ink}
          fillOpacity="0.85"
        />
      ))}
    </svg>
  );
}

/**
 * Auth pages are static (prerendered); the "already signed in" check reads
 * the session at request time, so it streams in behind its own boundary
 * instead of holding the forms back.
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Suspense fallback={null}>
        <RedirectIfSignedIn />
      </Suspense>
      <main className="bg-muted flex min-h-svh flex-col items-center justify-center bg-[radial-gradient(circle_at_0%_0%,#0796ab1a,transparent_45%),radial-gradient(circle_at_100%_100%,#dc38731a,transparent_45%)] px-4 pt-8 pb-20">
        <div className="flex w-full max-w-sm flex-col gap-6">
          <Link
            href={paths.dashboard.root}
            className="flex items-center gap-2 self-center rounded-sm text-2xl font-semibold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-4"
          >
            <PrintMark />
            {APP_CONFIG.name}
          </Link>
          {children}
        </div>
      </main>
    </>
  );
}

async function RedirectIfSignedIn() {
  const session = await getSession();
  if (session?.user) redirect(paths.dashboard.root);
  return null;
}
