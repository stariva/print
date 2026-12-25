import "server-only";
import { initAuth } from "@acme/auth";
import { env as config } from "@acme/config";
import { dispatchEmail } from "@acme/jobs";
import { headers } from "next/headers";
import { cache } from "react";
import { env } from "~/env";

export function allowed(email: string) {
  return env.WORKSHOP_ADMIN_EMAILS.includes(email.trim().toLowerCase());
}

export const auth = initAuth({
  baseUrl: env.WORKSHOP_URL,
  productionUrl: env.WORKSHOP_URL,
  secret: config.AUTH_SECRET,
  cookiePrefix: "stariva-workshop",
  async sendEmail({ email, type, otp }) {
    if (type !== "sign-in" || !otp || !allowed(email)) return;
    await dispatchEmail({
      template: "otp-sign-in",
      to: [email],
      subject: "Код входа в мастерскую StarivaPrint",
      props: { otp, isSignUp: false },
    });
  },
});

export const getOwner = cache(async () => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user.emailVerified || !allowed(session.user.email)) return null;
  return session.user;
});
