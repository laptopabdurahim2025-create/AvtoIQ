import crypto from "crypto";
import { Router } from "express";
import { OAuth2Client } from "google-auth-library";
import { z } from "zod";
import { env } from "../config/env";
import {
  AUTH_COOKIE_NAME,
  requireAuth,
  signAuthToken,
} from "../middleware/auth";
import { AppError } from "../middleware/errorHandler";
import { prisma } from "../prisma/client";

export const authRouter = Router();

function getAuthCookieOptions() {
  const usesHttps =
    env.frontendUrl.trim().toLowerCase().startsWith("https://") ||
    env.backendUrl.trim().toLowerCase().startsWith("https://");
  return {
    httpOnly: true,
    secure: env.nodeEnv === "production" && usesHttps,
    sameSite: "lax" as const,
  };
}

const googleAuthSchema = z.object({
  credential: z.string().min(1, "Google token talab etiladi."),
});

const telegramAuthSchema = z.object({
  id: z.union([z.number().int().positive(), z.string().min(1)]),
  first_name: z.string().min(1),
  last_name: z.string().optional(),
  username: z.string().optional(),
  photo_url: z.string().optional(),
  auth_date: z.coerce.number().int().positive(),
  hash: z.string().min(16),
});

export function verifyTelegramAuthData(
  payload: Record<string, string | number | undefined>,
  botToken: string
): boolean {
  const receivedHash = String(payload.hash || "");
  if (!receivedHash || !botToken) return false;

  const authDate = Number(payload.auth_date || 0);
  const nowSeconds = Math.floor(Date.now() / 1000);
  if (!Number.isFinite(authDate) || Math.abs(nowSeconds - authDate) > 86400) {
    return false;
  }

  const checkString = Object.entries(payload)
    .filter(([k, v]) => k !== "hash" && v !== undefined && v !== null && v !== "")
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v}`)
    .join("\n");

  const secretKey = crypto.createHash("sha256").update(botToken).digest();
  const computedHash = crypto
    .createHmac("sha256", secretKey)
    .update(checkString)
    .digest("hex");

  const bufA = Buffer.from(computedHash, "hex");
  const bufB = Buffer.from(receivedHash, "hex");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function serializeUserResponse(user: {
  id: string;
  name: string;
  email: string | null;
  telegramId: string | null;
  telegramUsername: string | null;
  authProvider: string;
  avatar: string | null;
  bio: string | null;
  city: string | null;
  xp: number;
  coins: number;
  examDate: string | null;
  equippedFrame: string | null;
  equippedTitle: string | null;
  duelRating: number;
  duelsPlayed: number;
  duelsWon: number;
  role: string;
  targetCategory: string;
  dailyGoal: number;
  streakDays: number;
  premiumUntil: Date | null;
  createdAt: Date;
  lastLoginAt: Date;
}) {
  return {
    ...user,
    isPremium:
      user.role === "ADMIN" ||
      Boolean(user.premiumUntil && user.premiumUntil > new Date()),
  };
}

authRouter.get("/config", (_req, res) => {
  res.json({
    googleEnabled: Boolean(env.googleClientId),
    googleClientId: env.googleClientId || null,
    telegramEnabled: Boolean(env.telegramBotToken && env.telegramBotUsername),
    telegramBotUsername: env.telegramBotUsername || null,
  });
});

authRouter.post("/google", async (req, res, next) => {
  try {
    if (!env.googleClientId) {
      throw new AppError(
        "Google OAuth sozlanmagan. Serverda GOOGLE_CLIENT_ID muhit o‘zgaruvchisini kiriting.",
        503
      );
    }

    const { credential } = googleAuthSchema.parse(req.body);
    const client = new OAuth2Client(env.googleClientId);

    const ticket = await client.verifyIdToken({
      idToken: credential,
      audience: env.googleClientId,
    });

    const payload = ticket.getPayload();
    if (!payload || !payload.sub || !payload.email) {
      throw new AppError("Google tokenini tekshirish muvaffaqiyatsiz tugadi.", 401);
    }

    const email = payload.email.toLowerCase();
    const isAdminEmail = env.adminEmails.includes(email);

    const existing = await prisma.user.findUnique({
      where: { googleId: payload.sub },
    });

    let user;
    if (existing) {
      user = await prisma.user.update({
        where: { id: existing.id },
        data: {
          authProvider: "GOOGLE",
          name: payload.name || existing.name,
          avatar: payload.picture || existing.avatar,
          lastLoginAt: new Date(),
          role: isAdminEmail ? "ADMIN" : existing.role,
        },
      });
    } else {
      user = await prisma.user.create({
        data: {
          googleId: payload.sub,
          authProvider: "GOOGLE",
          email,
          name: payload.name || email.split("@")[0],
          avatar: payload.picture || null,
          role: isAdminEmail ? "ADMIN" : "USER",
          lastLoginAt: new Date(),
          statistics: {
            create: {},
          },
        },
      });
    }

    const token = signAuthToken(user.id);
    res.cookie(AUTH_COOKIE_NAME, token, {
      ...getAuthCookieOptions(),
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.json({ user: serializeUserResponse(user) });
  } catch (err) {
    next(err);
  }
});

authRouter.post("/telegram", async (req, res, next) => {
  try {
    if (!env.telegramBotToken || !env.telegramBotUsername) {
      throw new AppError(
        "Telegram orqali kirish sozlanmagan. Serverda TELEGRAM_BOT_TOKEN va TELEGRAM_BOT_USERNAME muhit o‘zgaruvchilarini kiriting.",
        503
      );
    }

    const data = telegramAuthSchema.parse(req.body);
    if (!verifyTelegramAuthData(data, env.telegramBotToken)) {
      throw new AppError("Telegram autentifikatsiya imzosi yaroqsiz yoki eskirgan.", 401);
    }

    const telegramId = String(data.id);
    const username = data.username ? data.username.replace(/^@/, "") : null;
    const fullName = [data.first_name, data.last_name].filter(Boolean).join(" ").trim();
    const isAdminTg = username
      ? env.adminTelegramUsernames.includes(username.toLowerCase())
      : false;

    const existing = await prisma.user.findUnique({
      where: { telegramId },
    });

    let user;
    if (existing) {
      user = await prisma.user.update({
        where: { id: existing.id },
        data: {
          authProvider: "TELEGRAM",
          telegramUsername: username ?? existing.telegramUsername,
          name: fullName || existing.name,
          avatar: data.photo_url || existing.avatar,
          lastLoginAt: new Date(),
          role: isAdminTg ? "ADMIN" : existing.role,
        },
      });
    } else {
      user = await prisma.user.create({
        data: {
          telegramId,
          telegramUsername: username,
          authProvider: "TELEGRAM",
          name: fullName || username || `Telegram #${telegramId}`,
          avatar: data.photo_url || null,
          role: isAdminTg ? "ADMIN" : "USER",
          lastLoginAt: new Date(),
          statistics: {
            create: {},
          },
        },
      });
    }

    const token = signAuthToken(user.id);
    res.cookie(AUTH_COOKIE_NAME, token, {
      ...getAuthCookieOptions(),
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.json({ user: serializeUserResponse(user) });
  } catch (err) {
    next(err);
  }
});

authRouter.get("/me", requireAuth, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: {
        id: true,
        name: true,
        email: true,
        telegramId: true,
        telegramUsername: true,
        authProvider: true,
        avatar: true,
        bio: true,
        city: true,
        xp: true,
        coins: true,
        examDate: true,
        equippedFrame: true,
        equippedTitle: true,
        duelRating: true,
        duelsPlayed: true,
        duelsWon: true,
        role: true,
        targetCategory: true,
        dailyGoal: true,
        streakDays: true,
        premiumUntil: true,
        createdAt: true,
        lastLoginAt: true,
      },
    });
    if (!user) {
      throw new AppError("Foydalanuvchi topilmadi.", 404);
    }
    res.json({ user: serializeUserResponse(user) });
  } catch (err) {
    next(err);
  }
});

authRouter.post("/logout", (_req, res) => {
  res.clearCookie(AUTH_COOKIE_NAME, getAuthCookieOptions());
  res.json({ message: "Tizimdan muvaffaqiyatli chiqdingiz." });
});
