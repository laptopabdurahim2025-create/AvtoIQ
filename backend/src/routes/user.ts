import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../middleware/auth";
import { AppError } from "../middleware/errorHandler";
import { prisma } from "../prisma/client";

export const userRouter = Router();

userRouter.use(requireAuth);

userRouter.get("/profile", async (req, res, next) => {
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
        lastActivityDate: true,
        createdAt: true,
        lastLoginAt: true,
      },
    });
    if (!user) {
      throw new AppError("Foydalanuvchi topilmadi.", 404);
    }
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  bio: z.string().trim().max(300).nullable().optional(),
  city: z.string().trim().max(60).nullable().optional(),
  targetCategory: z.enum(["B", "A1", "C"]).optional(),
  dailyGoal: z.number().int().min(5).max(100).optional(),
});

userRouter.patch("/profile", async (req, res, next) => {
  try {
    const data = updateProfileSchema.parse(req.body);
    const updated = await prisma.user.update({
      where: { id: req.user!.id },
      data,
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
        lastActivityDate: true,
        createdAt: true,
        lastLoginAt: true,
      },
    });
    res.json({ user: updated });
  } catch (err) {
    next(err);
  }
});

userRouter.get("/statistics", async (req, res, next) => {
  try {
    const userId = req.user!.id;

    const [stats, unresolvedWrongCount, bookmarksCount, userInfo, recentTests, categories, userAnswers] =
      await Promise.all([
        prisma.userStatistics.findUnique({ where: { userId } }),
        prisma.wrongAnswer.count({ where: { userId, resolved: false } }),
        prisma.bookmark.count({ where: { userId } }),
        prisma.user.findUnique({
          where: { id: userId },
          select: { streakDays: true, dailyGoal: true, targetCategory: true },
        }),
        prisma.test.findMany({
          where: { userId, status: "FINISHED" },
          orderBy: { finishedAt: "desc" },
          take: 10,
        }),
        prisma.category.findMany({
          orderBy: { id: "asc" },
          include: { _count: { select: { questions: true } } },
        }),
        prisma.testAnswer.findMany({
          where: { test: { userId, status: "FINISHED" } },
          select: {
            isCorrect: true,
            question: { select: { categoryId: true } },
          },
        }),
      ]);

    const categoryMap = new Map<number, { answered: number; correct: number }>();
    for (const ans of userAnswers) {
      const catId = ans.question.categoryId;
      const cur = categoryMap.get(catId) || { answered: 0, correct: 0 };
      cur.answered += 1;
      if (ans.isCorrect) cur.correct += 1;
      categoryMap.set(catId, cur);
    }

    const avg = stats?.averageScore ?? 0;
    const completed = stats?.testsCompleted ?? 0;
    const readinessIndex = Math.min(
      100,
      Math.round(avg * 0.75 + Math.min(completed, 10) * 2.5)
    );

    res.json({
      statistics: {
        testsCompleted: completed,
        totalCorrect: stats?.totalCorrect ?? 0,
        totalWrong: stats?.totalWrong ?? 0,
        averageScore: avg,
        bestScore: stats?.bestScore ?? 0,
        unresolvedWrongCount,
        bookmarksCount,
        streakDays: userInfo?.streakDays ?? 0,
        dailyGoal: userInfo?.dailyGoal ?? 20,
        targetCategory: userInfo?.targetCategory ?? "B",
        readinessIndex,
      },
      recentScores: recentTests
        .slice()
        .reverse()
        .map((t) => ({
          id: t.id,
          type: t.type,
          percentage:
            t.totalQuestions > 0
              ? Number(((t.correctAnswers / t.totalQuestions) * 100).toFixed(1))
              : 0,
          finishedAt: t.finishedAt,
        })),
      latestTest: recentTests[0]
        ? {
          id: recentTests[0].id,
          type: recentTests[0].type,
          correctAnswers: recentTests[0].correctAnswers,
          totalQuestions: recentTests[0].totalQuestions,
          passed: recentTests[0].passed,
          finishedAt: recentTests[0].finishedAt,
        }
        : null,
      categoryProgress: categories.map((c) => {
        const p = categoryMap.get(c.id) || { answered: 0, correct: 0 };
        return {
          categoryId: c.id,
          name: c.name,
          totalQuestions: c._count.questions,
          answered: p.answered,
          correct: p.correct,
          accuracy:
            p.answered > 0
              ? Number(((p.correct / p.answered) * 100).toFixed(1))
              : 0,
        };
      }),
    });
  } catch (err) {
    next(err);
  }
});

const learnCompleteSchema = z.object({
  lessonId: z.string().trim().min(1).max(60),
  earnedXp: z.number().int().min(5).max(50),
  earnedCoins: z.number().int().min(1).max(25).optional().default(10),
});

userRouter.post("/learn-complete", async (req, res, next) => {
  try {
    const { earnedXp, earnedCoins } = learnCompleteSchema.parse(req.body ?? {});
    const userId = req.user!.id;
    const today = new Date().toISOString().slice(0, 10);
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

    const existing = await prisma.user.findUnique({
      where: { id: userId },
      select: { streakDays: true, lastActivityDate: true },
    });
    if (!existing) {
      throw new AppError("Foydalanuvchi topilmadi.", 404);
    }

    const nextStreak =
      existing.lastActivityDate === today
        ? existing.streakDays
        : existing.lastActivityDate === yesterday
          ? existing.streakDays + 1
          : 1;

    const updated = await prisma.user.update({
      where: { id: userId },
      data: {
        xp: { increment: earnedXp },
        coins: { increment: earnedCoins },
        streakDays: nextStreak,
        lastActivityDate: today,
      },
      select: {
        xp: true,
        coins: true,
        streakDays: true,
        lastActivityDate: true,
      },
    });

    res.json({ wallet: updated });
  } catch (err) {
    next(err);
  }
});

const GARAGE_CATALOG: Record<string, { price: number; name: string }> = {
  cobalt: { price: 0, name: "Cobalt / Gentra Sedan" },
  matiz: { price: 0, name: "Matiz Compact City" },
  spark: { price: 0, name: "Spark Sport Hatch" },
  byd: { price: 0, name: "BYD Electro EV" },
  police: { price: 0, name: "YHXX Patrol Police" },
};

const ALL_FREE_CAR_IDS = ["cobalt", "matiz", "spark", "byd", "police"];

const unlockCarSchema = z.object({
  carId: z.enum(["cobalt", "matiz", "spark", "byd", "police"]),
});

userRouter.get("/garage", async (req, res, next) => {
  try {
    const userId = req.user!.id;
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { xp: true, coins: true },
    });

    res.json({
      xp: user?.xp ?? 0,
      coins: user?.coins ?? 0,
      unlockedCarIds: ALL_FREE_CAR_IDS,
    });
  } catch (err) {
    next(err);
  }
});

userRouter.post("/garage/unlock", async (req, res, next) => {
  try {
    const userId = req.user!.id;
    const { carId } = unlockCarSchema.parse(req.body ?? {});
    const spec = GARAGE_CATALOG[carId];
    if (!spec) {
      throw new AppError("Avtomobil topilmadi.", 404);
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { coins: true, xp: true },
    });

    res.json({
      unlockedCarId: carId,
      coins: user?.coins ?? 0,
      xp: user?.xp ?? 0,
      unlockedCarIds: ALL_FREE_CAR_IDS,
    });
  } catch (err) {
    next(err);
  }
});

const driveRewardSchema = z.object({
  mode: z.enum(["avtodrom", "city", "freeroam", "pickup"]).optional().default("avtodrom"),
  earnedXp: z.number().int().min(1).max(80),
  earnedCoins: z.number().int().min(1).max(40),
});

userRouter.post("/drive-reward", async (req, res, next) => {
  try {
    const userId = req.user!.id;
    const { earnedXp, earnedCoins } = driveRewardSchema.parse(req.body ?? {});
    const today = new Date().toISOString().slice(0, 10);
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

    const existing = await prisma.user.findUnique({
      where: { id: userId },
      select: { streakDays: true, lastActivityDate: true },
    });
    if (!existing) {
      throw new AppError("Foydalanuvchi topilmadi.", 404);
    }

    const nextStreak =
      existing.lastActivityDate === today
        ? existing.streakDays
        : existing.lastActivityDate === yesterday
          ? existing.streakDays + 1
          : 1;

    const updated = await prisma.user.update({
      where: { id: userId },
      data: {
        xp: { increment: earnedXp },
        coins: { increment: earnedCoins },
        streakDays: nextStreak,
        lastActivityDate: today,
      },
      select: { xp: true, coins: true, streakDays: true, lastActivityDate: true },
    });

    res.json({ wallet: updated });
  } catch (err) {
    next(err);
  }
});
