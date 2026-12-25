import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

export const env = createEnv({
  server: {
    YOOKASSA_SHOP_ID: z.string().trim().regex(/^\d+$/).optional(),
    YOOKASSA_SECRET_KEY: z.string().trim().min(1).optional(),
    YOOKASSA_RETURN_URL: z.url({ protocol: /^https$/ }).optional(),
    WORKSHOP_URL: z.url().default("http://localhost:3002"),
    WORKSHOP_ADMIN_EMAILS: z
      .string()
      .optional()
      .transform((value) =>
        (value ?? "")
          .split(",")
          .map((email) => email.trim().toLowerCase())
          .filter(Boolean),
      )
      .pipe(z.array(z.email())),
    ORDERS_DIR: z.string().trim().min(1).optional(),
  },
  experimental__runtimeEnv: {},
});
