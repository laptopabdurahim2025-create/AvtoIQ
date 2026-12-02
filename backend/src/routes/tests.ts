import crypto from "crypto";
import { Router } from "express";
import { z } from "zod";
import { env } from "../config/env";
import { optionalAuth, requireAuth } from "../middleware/auth";
import { AppError } from "../middleware/errorHandler";
import { prisma } from "../prisma/client";
import {
  createTestSession,
  finalizeTest,
  getTestStateForClient,
  isExamType,
} from "../services/testService";
import { parseOptions } from "../utils/serializers";

export const testsRouter = Router();

const GUEST_COOKIE_NAME = "yhq_guest";

function getOrCreateGuestToken(req: import("express").Request, res: import("express").Response): string {
  const existing = req.cookies?.[GUEST_COOKIE_NAME];
  if (existing && typeof existing === "string" && existing.length >= 16) {
    return existing;
  }
  const token = crypto.randomUUID();
  res.cookie(GUEST_COOKIE_NAME, token, {
    httpOnly: true,
    secure: env.nodeEnv === "production",
    sameSite: "lax",
    maxAge: 30 * 24 * 60 * 60 * 1000,
  });
  return token;
}

function assertTestOwnership(
  test: { userId: string | null; guestToken: string | null },
  userId?: string,
  guestToken?: string
) {
  if (test.userId) {
    if (test.userId !== userId) {
      throw new AppError("Ushbu testga kirish huquqingiz yo‘q.", 403);
    }
    return;
  }
  if (test.guestToken && test.guestToken !== guestToken) {
    throw new AppError("Ushbu test sessiyasiga kirish huquqingiz yo‘q.", 403);
  }
}

const startExamSchema = z.object({
  mode: z.enum(["EXAM", "A1_EXAM"]).optional().default("EXAM"),
  strictMode: z.boolean().optional().default(false),
});

const startPracticeSchema = z.object({
  type: z.enum([
    "TICKET",
    "CATEGORY",
    "RANDOM",
    "ALL",
    "WRONG_ANSWERS",
    "BLITZ",
    "MARATHON",
  ]),
  ticketNumber: z.number().int().min(1).max(60).optional(),
  categoryId: z.number().int().positive().optional(),
  count: z.number().int().min(1).max(1200).optional(),
  shuffle: z.boolean().optional().default(true),
  strictMode: z.boolean().optional().default(false),
});

const submitAnswerSchema = z.object({
  questionId: z.number().int().positive(),
  selectedAnswer: z.enum(["A", "B", "C", "D"]),
});

testsRouter.post("/start", optionalAuth, async (req, res, next) => {
  try {
    const { mode, strictMode } = startExamSchema.parse(req.body ?? {});
    const guestToken = req.user ? undefined : getOrCreateGuestToken(req, res);

    const test = await createTestSession({
      userId: req.user?.id,
      guestToken,
      type: mode,
      strictMode,
    });
    const state = await getTestStateForClient(test.id);
    res.status(201).json(state);
  } catch (err) {
    next(err);
  }
});

testsRouter.post("/practice/start", optionalAuth, async (req, res, next) => {
  try {
    const parsed = startPracticeSchema.parse(req.body ?? {});
    const guestToken = req.user ? undefined : getOrCreateGuestToken(req, res);
    const test = await createTestSession({
      userId: req.user?.id,
      guestToken,
      type: parsed.type,
      ticketNumber: parsed.ticketNumber,
      categoryId: parsed.categoryId,
      count: parsed.count,
      shuffle: parsed.shuffle,
      strictMode: parsed.strictMode,
    });
    const state = await getTestStateForClient(test.id);
    res.status(201).json(state);
  } catch (err) {
    next(err);
  }
});

testsRouter.get("/tickets", optionalAuth, async (req, res, next) => {
  try {
    const userTicketTests = req.user
      ? await prisma.test.findMany({
          where: {
            userId: req.user.id,
            type: "TICKET",
            status: "FINISHED",
            ticketNumber: { not: null },
          },
          orderBy: { finishedAt: "desc" },
          select: {
            ticketNumber: true,
            correctAnswers: true,
            totalQuestions: true,
            passed: true,
          },
        })
      : [];

    const bestMap = new Map<
      number,
      { bestScore: number; totalQuestions: number; passed: boolean | null }
    >();
    for (const t of userTicketTests) {
      if (!t.ticketNumber) continue;
      const prev = bestMap.get(t.ticketNumber);
      if (!prev || t.correctAnswers > prev.bestScore) {
        bestMap.set(t.ticketNumber, {
          bestScore: t.correctAnswers,
          totalQuestions: t.totalQuestions,
          passed: t.passed,
        });
      }
    }

    const tickets = Array.from({ length: 60 }, (_, idx) => {
      const num = idx + 1;
      const attempt = bestMap.get(num) ?? null;
      return {
        ticketNumber: num,
        questionCount: 20,
        locked: false,
        attempt,
      };
    });

    res.json({ isPremium: true, tickets });
  } catch (err) {
    next(err);
  }
});

testsRouter.get("/leaderboard", async (_req, res, next) => {
  try {
    const topStats = await prisma.userStatistics.findMany({
      where: { testsCompleted: { gt: 0 } },
      orderBy: [{ bestScore: "desc" }, { averageScore: "desc" }, { totalCorrect: "desc" }],
      take: 25,
      include: {
        user: {
          select: { id: true, name: true, avatar: true, streakDays: true },
        },
      },
    });

    res.json({
      leaderboard: topStats.map((s, idx) => ({
        rank: idx + 1,
        userId: s.user.id,
        name: s.user.name,
        avatar: s.user.avatar,
        streakDays: s.user.streakDays,
        testsCompleted: s.testsCompleted,
        averageScore: s.averageScore,
        bestScore: s.bestScore,
        totalCorrect: s.totalCorrect,
      })),
    });
  } catch (err) {
    next(err);
  }
});

testsRouter.get("/badges", requireAuth, async (req, res, next) => {
  try {
    const unlocked = await prisma.userBadge.findMany({
      where: { userId: req.user!.id },
      orderBy: { unlockedAt: "asc" },
    });
    const unlockedMap = new Map(unlocked.map((b) => [b.badgeKey, b.unlockedAt]));

    const catalog = [
      { key: "first_test", name: "Ilk Qadam", description: "Birinchi testni yakunlash" },
      { key: "passed_exam", name: "Imtihon Ustasi", description: "Nazariy imtihondan o‘tish (18/20+)" },
      { key: "perfect_20", name: "Mukammal Natija", description: "20/20 (100%) ball to‘plash" },
      { key: "streak_7", name: "7 Kunlik Seriya", description: "Ketma-ket 7 kun mashq qilish" },
      { key: "century_correct", name: "100+ To‘g‘ri Javob", description: "Jami 100 ta to‘g‘ri javob yig‘ish" },
    ];

    res.json({
      badges: catalog.map((b) => ({
        ...b,
        unlocked: unlockedMap.has(b.key),
        unlockedAt: unlockedMap.get(b.key) ?? null,
      })),
    });
  } catch (err) {
    next(err);
  }
});

testsRouter.get("/history", requireAuth, async (req, res, next) => {
  try {
    const tests = await prisma.test.findMany({
      where: { userId: req.user!.id, status: "FINISHED" },
      orderBy: { finishedAt: "desc" },
      take: 50,
    });

    res.json({
      history: tests.map((t) => ({
        id: t.id,
        type: t.type,
        totalQuestions: t.totalQuestions,
        correctAnswers: t.correctAnswers,
        wrongAnswers: t.wrongAnswers,
        unanswered: t.unanswered,
        percentage:
          t.totalQuestions > 0
            ? Number(((t.correctAnswers / t.totalQuestions) * 100).toFixed(1))
            : 0,
        passed: t.passed,
        duration: t.duration,
        startedAt: t.startedAt,
        finishedAt: t.finishedAt,
      })),
    });
  } catch (err) {
    next(err);
  }
});

testsRouter.get("/wrong-answers", requireAuth, async (req, res, next) => {
  try {
    const wrong = await prisma.wrongAnswer.findMany({
      where: { userId: req.user!.id, resolved: false },
      orderBy: { updatedAt: "desc" },
      include: {
        question: {
          include: {
            category: { select: { id: true, name: true, slug: true } },
          },
        },
      },
    });

    res.json({
      total: wrong.length,
      items: wrong.map((w) => ({
        id: w.id,
        wrongCount: w.wrongCount,
        updatedAt: w.updatedAt,
        question: {
          id: w.question.id,
          categoryId: w.question.categoryId,
          category: w.question.category,
          question: w.question.question,
          options: parseOptions(w.question.optionsJson),
          image: w.question.image,
        },
      })),
    });
  } catch (err) {
    next(err);
  }
});

testsRouter.get("/:testId", optionalAuth, async (req, res, next) => {
  try {
    const testRecord = await prisma.test.findUnique({
      where: { id: String(req.params.testId) },
      select: { userId: true, guestToken: true },
    });
    if (!testRecord) {
      throw new AppError("Test topilmadi.", 404);
    }
    assertTestOwnership(testRecord, req.user?.id, req.cookies?.[GUEST_COOKIE_NAME]);
    const state = await getTestStateForClient(String(req.params.testId));
    res.json(state);
  } catch (err) {
    next(err);
  }
});

testsRouter.post("/:testId/answer", optionalAuth, async (req, res, next) => {
  try {
    const { questionId, selectedAnswer } = submitAnswerSchema.parse(req.body);
    const testId = String(req.params.testId);

    const test = await prisma.test.findUnique({
      where: { id: testId },
      include: { testQuestions: true },
    });

    if (!test) {
      throw new AppError("Test topilmadi.", 404);
    }

    assertTestOwnership(test, req.user?.id, req.cookies?.[GUEST_COOKIE_NAME]);

    if (test.status === "FINISHED") {
      throw new AppError("Yakunlangan test javoblarini o‘zgartirib bo‘lmaydi.", 400);
    }

    if (test.expiresAt && new Date() >= test.expiresAt) {
      await finalizeTest(test.id);
      throw new AppError("Imtihon vaqti tugagan. Test avtomatik yakunlandi.", 400);
    }

    const belongsToTest = test.testQuestions.some(
      (tq) => tq.questionId === questionId
    );
    if (!belongsToTest) {
      throw new AppError("Bu savol ushbu test tarkibiga kirmaydi.", 400);
    }

    const question = await prisma.question.findUnique({
      where: { id: questionId },
    });
    if (!question) {
      throw new AppError("Savol topilmadi.", 404);
    }

    const isCorrect = question.correctOption === selectedAnswer;

    await prisma.testAnswer.upsert({
      where: {
        testId_questionId: {
          testId: test.id,
          questionId,
        },
      },
      update: {
        selectedAnswer,
        isCorrect,
        answeredAt: new Date(),
      },
      create: {
        testId: test.id,
        questionId,
        selectedAnswer,
        isCorrect,
      },
    });

    if (isExamType(test.type)) {
      let autoFinished = false;
      if (test.strictMode) {
        const wrongSoFar = await prisma.testAnswer.count({
          where: { testId: test.id, isCorrect: false },
        });
        if (wrongSoFar >= 3) {
          await finalizeTest(test.id);
          autoFinished = true;
        }
      }
      res.json({
        saved: true,
        questionId,
        selectedAnswer,
        autoFinished,
      });
      return;
    }

    // Practice mode: return immediate feedback
    res.json({
      saved: true,
      questionId,
      selectedAnswer,
      isCorrect,
      correctOption: question.correctOption,
      explanation: question.explanation,
    });
  } catch (err) {
    next(err);
  }
});

testsRouter.post("/:testId/finish", optionalAuth, async (req, res, next) => {
  try {
    const testId = String(req.params.testId);
    const existing = await prisma.test.findUnique({
      where: { id: testId },
      select: { id: true, status: true, userId: true, guestToken: true },
    });

    if (!existing) {
      throw new AppError("Test topilmadi.", 404);
    }

    assertTestOwnership(existing, req.user?.id, req.cookies?.[GUEST_COOKIE_NAME]);

    if (existing.status === "FINISHED") {
      throw new AppError("Bu test allaqachon yakunlangan.", 400);
    }

    const finished = await finalizeTest(testId);
    res.json({
      id: finished.id,
      status: finished.status,
      finishedAt: finished.finishedAt,
    });
  } catch (err) {
    next(err);
  }
});

testsRouter.get("/:testId/result", optionalAuth, async (req, res, next) => {
  try {
    const testId = String(req.params.testId);
    let test = await prisma.test.findUnique({
      where: { id: testId },
      include: {
        testQuestions: {
          orderBy: { order: "asc" },
          include: {
            question: {
              include: {
                category: { select: { id: true, name: true, slug: true } },
              },
            },
          },
        },
        testAnswers: true,
      },
    });

    if (!test) {
      throw new AppError("Test topilmadi.", 404);
    }

    assertTestOwnership(test, req.user?.id, req.cookies?.[GUEST_COOKIE_NAME]);

    if (test.status === "IN_PROGRESS") {
      if (test.expiresAt && new Date() >= test.expiresAt) {
        await finalizeTest(test.id);
        test = (await prisma.test.findUnique({
          where: { id: testId },
          include: {
            testQuestions: {
              orderBy: { order: "asc" },
              include: {
                question: {
                  include: {
                    category: { select: { id: true, name: true, slug: true } },
                  },
                },
              },
            },
            testAnswers: true,
          },
        }))!;
      } else {
        throw new AppError("Natijani ko‘rish uchun avval testni yakunlang.", 400);
      }
    }

    const answerMap = new Map(test.testAnswers.map((a) => [a.questionId, a]));
    const percentage =
      test.totalQuestions > 0
        ? Number(((test.correctAnswers / test.totalQuestions) * 100).toFixed(1))
        : 0;

    res.json({
      id: test.id,
      type: test.type,
      status: test.status,
      totalQuestions: test.totalQuestions,
      passScore: test.passScore,
      correctAnswers: test.correctAnswers,
      wrongAnswers: test.wrongAnswers,
      unanswered: test.unanswered,
      percentage,
      passed: test.passed,
      duration: test.duration,
      startedAt: test.startedAt,
      finishedAt: test.finishedAt,
      breakdown: test.testQuestions.map((tq) => {
        const userAns = answerMap.get(tq.questionId);
        return {
          order: tq.order,
          questionId: tq.question.id,
          category: tq.question.category,
          question: tq.question.question,
          options: parseOptions(tq.question.optionsJson),
          image: tq.question.image,
          selectedAnswer: userAns?.selectedAnswer ?? null,
          correctOption: tq.question.correctOption,
          isCorrect: userAns ? userAns.isCorrect : false,
          explanation: tq.question.explanation,
          sourceReference: tq.question.sourceReference,
        };
      }),
    });
  } catch (err) {
    next(err);
  }
});
