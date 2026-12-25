import { z } from "zod";
import { allowed, auth } from "~/auth";

const email = z.email().max(254);
const requestCode = z.strictObject({ email, type: z.literal("sign-in") });
const verifyCode = z.strictObject({ email, otp: z.string().regex(/^\d{6}$/) });

// Only expose OTP and logout, not the customer app's other auth endpoints.
export async function POST(request: Request) {
  const path = new URL(request.url).pathname;
  if (path === "/api/auth/sign-out") return auth.handler(request);
  const schema =
    path === "/api/auth/email-otp/send-verification-otp"
      ? requestCode
      : path === "/api/auth/sign-in/email-otp"
        ? verifyCode
        : null;
  if (!schema) return new Response(null, { status: 404 });
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return new Response(null, { status: 415 });
  }
  const body = schema.safeParse(
    await request
      .clone()
      .json()
      .catch(() => null),
  );
  if (!body.success) return new Response(null, { status: 400 });
  if (!allowed(body.data.email)) {
    return new Response(null, { status: schema === requestCode ? 200 : 401 });
  }
  return auth.handler(request);
}
