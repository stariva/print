import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

export const env = createEnv({
  server: {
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
