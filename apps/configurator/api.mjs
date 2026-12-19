import express from "express";
import { rateLimit } from "express-rate-limit";
import { existsSync } from "node:fs";
import { submit } from "./src/services/telegram.ts";
for (const file of [".env", ".env.local"])
  if (existsSync(file)) process.loadEnvFile(file);
export const api = express();
api.post(
  "/api/orders",
  rateLimit({ windowMs: 60000, limit: 10 }),
  express.json({ limit: "10mb" }),
  async (req, res) => {
    try {
      res.json(await submit(req.body));
    } catch {
      res
        .status(400)
        .json({
          error:
            "Не удалось подтвердить отправку. Проверьте данные и соединение.",
        });
    }
  },
);
