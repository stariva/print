import { existsSync } from "node:fs";
import { isIP } from "node:net";
import express from "express";
import { rateLimit } from "express-rate-limit";
import { submit } from "./src/services/telegram.ts";

for (const file of [".env", ".env.local"])
  if (existsSync(file)) process.loadEnvFile(file);
export const api = express();
const proxies = process.env.TRUSTED_PROXY_IPS?.trim()
  ? process.env.TRUSTED_PROXY_IPS.split(",").map((ip) => ip.trim())
  : undefined;
if (proxies) {
  if (proxies.some((ip) => !isIP(ip))) {
    throw new Error("TRUSTED_PROXY_IPS must contain only IP addresses");
  }
  api.set("trust proxy", proxies);
}
api.post(
  "/api/orders",
  rateLimit({ windowMs: 60000, limit: 10 }),
  express.json({ limit: "10mb" }),
  async (req, res) => {
    try {
      res.json(await submit(req.body));
    } catch {
      res.status(400).json({
        error:
          "Не удалось подтвердить отправку. Проверьте данные и соединение.",
      });
    }
  },
);
