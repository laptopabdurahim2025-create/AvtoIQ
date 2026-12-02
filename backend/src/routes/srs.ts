import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../middleware/auth";
import { AppError } from "../middleware/errorHandler";
import { prisma } from "../prisma/client";
import { parseOptions } from "../utils/serializers";

export const srsRouter = Router();

srsRouter.use(requireAuth);

export function computeNextSrsSchedule(params: {
  box: number;
  easeFactor: number;
  repetitions: number;
  lapses: number;
  quality: 0 | 1 | 2 | 3; // 0: Again, 1: Hard, 2: Good, 3: Easy
}) {
  let { box, easeFactor, repetitions, lapses } = params;
  const q = params.quality;

  if (q === 0) {
    box = 1;
    repetitions = 0;
    lapses += 1;
    easeFactor = Math.max(1.3, Number((easeFactor - 0.2).toFixed(2)));
    return { box, easeFactor, intervalDays: 1, repetitions, lapses };
  }

  repetitions += 1;
  if (q === 1) {
    box = Math.max(1, box);
    easeFactor = Math.max(1.3, Number((easeFactor - 0.1).toFixed(2)));
  } else if (q === 2) {
    box = Math.min(5, box + 1);
  } else {
    box = Math.min(5, box + 2);
    easeFactor = Math.min(3.0, Number((easeFactor + 0.15).toFixed(2)));
  }

  const boxIntervals: Record<number, number> = {
    1: 1,
    2: 3,
    3: 7,
    4: 14,
    5: 30,
  };
  let intervalDays = boxIntervals[box] || 1;
  if (q === 3 && box >= 2) {
    intervalDays = Math.round(intervalDays * 1.3);
  }

  return { box, easeFactor, intervalDays, repetitions, lapses };
}

srsRouter.get("/due", async (req, res, next) => {
  try {
    const userId = req.user!.id;
    const now = new Date();
    const limit = Math.min(30, Math.max(5, Number(req.query.limit) || 15));

    const dueReviews = await prisma.questionReview.findMany({
      where: { userId, nextReviewAt: { lte: now } },
      orderBy: [{ box: "asc" }, { nextReviewAt: "asc" }],
      take: limit,
      include: {
        question: {
          include: { category: { select: { id: true, name: true, slug: true } } },
        },
      },
    });

    const cards: Array<{
      questionId: number;
      box: number;
      intervalDays: number;
      repetitions: number;
      lapses: number;
      source: "SRS" | "WRONG" | "NEW";
      question: {
        id: number;
        categoryId: number;
        category: { id: number; name: string; slug: string };
        question: string;
        options: Array<{ id: string; text: string }>;
        image: string | null;
      };
    }> = dueReviews.map((r) => ({
      questionId: r.questionId,
      box: r.box,
      intervalDays: r.intervalDays,
      repetitions: r.repetitions,
      lapses: r.lapses,
      source: "SRS",
      question: {
        id: r.question.id,
        categoryId: r.question.categoryId,
        category: r.question.category,
        question: r.question.question,
        options: parseOptions(r.question.optionsJson),
        image: r.question.image,
      },
    }));

    const existingIds = new Set(cards.map((c) => c.questionId));

    // Fill remaining slots with unresolved WrongAnswers not yet in SRS
    if (cards.length < limit) {
      const wrongs = await prisma.wrongAnswer.findMany({
        where: {
          userId,
          resolved: false,
          questionId: { notIn: Array.from(existingIds) },
        },
        take: limit - cards.length,
        include: {
          question: {
            include: { category: { select: { id: true, name: true, slug: true } } },
          },
        },
      });
      for (const w of wrongs) {
        existingIds.add(w.questionId);
        cards.push({
          questionId: w.questionId,
          box: 1,
          intervalDays: 1,
          repetitions: 0,
          lapses: w.wrongCount,
          source: "WRONG",
          question: {
            id: w.question.id,
            categoryId: w.question.categoryId,
            category: w.question.category,
            question: w.question.question,
            options: parseOptions(w.question.optionsJson),
            image: w.question.image,
          },
        });
      }
    }

    // If still below limit, introduce fresh unseen questions
    if (cards.length < limit) {
      const reviewedIds = (
        await prisma.questionReview.findMany({
          where: { userId },
          select: { questionId: true },
        })
      ).map((x) => x.questionId);
      const excludeIds = Array.from(new Set([...reviewedIds, ...existingIds]));
      const fresh = await prisma.question.findMany({
        where: excludeIds.length ? { id: { notIn: excludeIds } } : {},
        take: limit - cards.length,
        orderBy: { id: "asc" },
        include: { category: { select: { id: true, name: true, slug: true } } },
      });
      for (const q of fresh) {
        cards.push({
          questionId: q.id,
          box: 1,
          intervalDays: 1,
          repetitions: 0,
          lapses: 0,
          source: "NEW",
          question: {
            id: q.id,
            categoryId: q.categoryId,
            category: q.category,
            question: q.question,
            options: parseOptions(q.optionsJson),
            image: q.image,
          },
        });
      }
    }

    const totalMastered = await prisma.questionReview.count({
      where: { userId, box: { gte: 4 } },
    });
    const totalInSrs = await prisma.questionReview.count({ where: { userId } });

    res.json({
      dueCount: dueReviews.length,
      totalInSrs,
      totalMastered,
      cards,
    });
  } catch (err) {
    next(err);
  }
});

const reviewSchema = z.object({
  questionId: z.number().int().positive(),
  quality: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]),
});

srsRouter.post("/review", async (req, res, next) => {
  try {
    const userId = req.user!.id;
    const { questionId, quality } = reviewSchema.parse(req.body);

    const question = await prisma.question.findUnique({ where: { id: questionId } });
    if (!question) {
      throw new AppError("Savol topilmadi.", 404);
    }

    const existing = await prisma.questionReview.findUnique({
      where: { userId_questionId: { userId, questionId } },
    });

    const nextSchedule = computeNextSrsSchedule({
      box: existing?.box ?? 1,
      easeFactor: existing?.easeFactor ?? 2.5,
      repetitions: existing?.repetitions ?? 0,
      lapses: existing?.lapses ?? 0,
      quality,
    });

    const nextReviewAt = new Date(
      Date.now() + nextSchedule.intervalDays * 24 * 60 * 60 * 1000
    );

    const saved = await prisma.questionReview.upsert({
      where: { userId_questionId: { userId, questionId } },
      update: {
        ...nextSchedule,
        nextReviewAt,
        lastReviewedAt: new Date(),
      },
      create: {
        userId,
        questionId,
        ...nextSchedule,
        nextReviewAt,
      },
    });

    if (nextSchedule.box >= 3) {
      await prisma.wrongAnswer.updateMany({
        where: { userId, questionId },
        data: { resolved: true },
      });
    }

    await prisma.user.update({
      where: { id: userId },
      data: { xp: { increment: 5 } },
    });

    res.json({
      review: saved,
      correctOption: question.correctOption,
      explanation: question.explanation,
    });
  } catch (err) {
    next(err);
  }
});

srsRouter.post("/reveal/:questionId", async (req, res, next) => {
  try {
    const questionId = Number(req.params.questionId);
    const question = await prisma.question.findUnique({
      where: { id: questionId },
      select: { id: true, correctOption: true, explanation: true },
    });
    if (!question) {
      throw new AppError("Savol topilmadi.", 404);
    }
    res.json(question);
  } catch (err) {
    next(err);
  }
});

const examDateSchema = z.object({
  examDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Sana YYYY-MM-DD formatda bo‘lsin")
    .nullable(),
});

srsRouter.put("/exam-date", async (req, res, next) => {
  try {
    const { examDate } = examDateSchema.parse(req.body);
    await prisma.user.update({
      where: { id: req.user!.id },
      data: { examDate },
    });
    res.json({ examDate });
  } catch (err) {
    next(err);
  }
});

srsRouter.get("/roadmap", async (req, res, next) => {
  try {
    const userId = req.user!.id;
    const [user, categories, answers, dueCount, srsBoxCounts] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: { examDate: true, dailyGoal: true, targetCategory: true },
      }),
      prisma.category.findMany({
        orderBy: { id: "asc" },
        include: { _count: { select: { questions: true } } },
      }),
      prisma.testAnswer.findMany({
        where: { test: { userId, status: "FINISHED" } },
        select: { isCorrect: true, question: { select: { categoryId: true } } },
      }),
      prisma.questionReview.count({
        where: { userId, nextReviewAt: { lte: new Date() } },
      }),
      prisma.questionReview.groupBy({
        by: ["box"],
        where: { userId },
        _count: { id: true },
      }),
    ]);

    const catStats = new Map<number, { total: number; correct: number }>();
    for (const a of answers) {
      const c = catStats.get(a.question.categoryId) || { total: 0, correct: 0 };
      c.total += 1;
      if (a.isCorrect) c.correct += 1;
      catStats.set(a.question.categoryId, c);
    }

    const weakestCategories = categories
      .map((c) => {
        const s = catStats.get(c.id) || { total: 0, correct: 0 };
        const accuracy = s.total > 0 ? Math.round((s.correct / s.total) * 100) : 0;
        return {
          id: c.id,
          name: c.name,
          totalQuestions: c._count.questions,
          answered: s.total,
          accuracy,
        };
      })
      .sort((a, b) => a.accuracy - b.accuracy || a.answered - b.answered)
      .slice(0, 4);

    let daysLeft: number | null = null;
    if (user?.examDate) {
      const diff = new Date(user.examDate).getTime() - Date.now();
      daysLeft = Math.max(0, Math.ceil(diff / 86400000));
    }

    const recommendedTicketsPerDay =
      daysLeft && daysLeft > 0 ? Math.max(1, Math.min(6, Math.ceil(60 / daysLeft))) : 2;

    res.json({
      examDate: user?.examDate || null,
      daysLeft,
      dailyGoal: user?.dailyGoal ?? 20,
      dueCount,
      recommendedTicketsPerDay,
      weakestCategories,
      boxes: [1, 2, 3, 4, 5].map((b) => ({
        box: b,
        count: srsBoxCounts.find((x) => x.box === b)?._count.id ?? 0,
      })),
    });
  } catch (err) {
    next(err);
  }
});
