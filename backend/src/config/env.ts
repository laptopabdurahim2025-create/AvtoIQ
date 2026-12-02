import dotenv from "dotenv";
import fs from "fs";
import path from "path";

const cwdEnv = path.resolve(process.cwd(), ".env");
const pkgEnv = path.resolve(__dirname, "..", "..", ".env");
dotenv.config({ path: fs.existsSync(cwdEnv) ? cwdEnv : pkgEnv });

export const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  host: (process.env.HOST || "0.0.0.0").trim(),
  port: Number(process.env.PORT) || 5000,
  backendUrl: process.env.BACKEND_URL || "http://localhost:5000",
  frontendUrl: process.env.FRONTEND_URL || "http://localhost:5173",
  databaseUrl: process.env.DATABASE_URL || "file:./dev.db",
  jwtSecret:
    process.env.JWT_SECRET ||
    "yhq_platforma_local_dev_secret_key_change_in_production_2026",
  googleClientId: (process.env.GOOGLE_CLIENT_ID || "").trim(),
  googleClientSecret: (process.env.GOOGLE_CLIENT_SECRET || "").trim(),
  telegramBotToken: (process.env.TELEGRAM_BOT_TOKEN || "").trim(),
  telegramBotUsername: (process.env.TELEGRAM_BOT_USERNAME || "").trim().replace(/^@/, ""),
  adminEmails: (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean),
  adminTelegramUsernames: (process.env.ADMIN_TELEGRAM_USERNAMES || "")
    .split(",")
    .map((u) => u.trim().replace(/^@/, "").toLowerCase())
    .filter(Boolean),
  examQuestionCount: Number(process.env.EXAM_QUESTION_COUNT) || 20,
  examDurationMinutes: Number(process.env.EXAM_DURATION_MINUTES) || 25,
  examPassScore: Number(process.env.EXAM_PASS_SCORE) || 18,
  a1PassScore: Number(process.env.A1_PASS_SCORE) || 16,
  paymeMerchantId: (process.env.PAYME_MERCHANT_ID || "").trim(),
  paymeSecretKey: (process.env.PAYME_SECRET_KEY || "").trim(),
  clickMerchantId: (process.env.CLICK_MERCHANT_ID || "").trim(),
  clickServiceId: (process.env.CLICK_SERVICE_ID || "").trim(),
  clickSecretKey: (process.env.CLICK_SECRET_KEY || "").trim(),
  smsWebhookSecret: (process.env.SMS_WEBHOOK_SECRET || "").trim(),
};
