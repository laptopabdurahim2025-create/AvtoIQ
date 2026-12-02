import crypto from "crypto";
import { env } from "../config/env";
import { AppError } from "../middleware/errorHandler";
import { prisma } from "../prisma/client";
import { parseOptions } from "../utils/serializers";

export type TestType =
  | "EXAM"
  | "A1_EXAM"
  | "TICKET"
  | "CATEGORY"
  | "RANDOM"
  | "ALL"
  | "WRONG_ANSWERS"
  | "BLITZ"
  | "MARATHON";

export function isExamType(type: string): boolean {
  return type === "EXAM" || type === "A1_EXAM" || type === "TICKET";
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export async function finalizeTest(testId: string) {
  const test = await prisma.test.findUnique({
    where: { id: testId },
    include: {
      testQuestions: { orderBy: { order: "asc" } },
      testAnswers: true,
    },
  });

  if (!test) {
    throw new AppError("Test topilmadi.", 404);
  }
  if (test.status === "FINISHED") {
    return test;
  }

  const now = new Date();
  const effectiveFinish =
    test.expiresAt && now > test.expiresAt ? test.expiresAt : now;
  const duration = Math.max(
    1,
    Math.floor((effectiveFinish.getTime() - test.startedAt.getTime()) / 1000)
  );

  const correctAnswers = test.testAnswers.filter((a) => a.isCorrect).length;
  const wrongAnswers = test.testAnswers.filter((a) => !a.isCorrect).length;
  const unanswered = Math.max(0, test.totalQuestions - test.testAnswers.length);

  const passThreshold = test.passScore ?? env.examPassScore;
  const passed = isExamType(test.type) ? correctAnswers >= passThreshold : null;

  const updated = await prisma.test.update({
    where: { id: test.id },
    data: {
      status: "FINISHED",
      finishedAt: effectiveFinish,
      duration,
      correctAnswers,
      wrongAnswers,
      unanswered,
      passed,
    },
  });

  if (test.userId) {
    // Update WrongAnswer tracker
    for (const ans of test.testAnswers) {
      if (!ans.isCorrect) {
        await prisma.wrongAnswer.upsert({
          where: {
            userId_questionId: {
              userId: test.userId,
              questionId: ans.questionId,
            },
          },
          update: {
            wrongCount: { increment: 1 },
            resolved: false,
          },
          create: {
            userId: test.userId,
            questionId: ans.questionId,
            wrongCount: 1,
            resolved: false,
          },
        });
      } else if (test.type === "WRONG_ANSWERS") {
        await prisma.wrongAnswer.updateMany({
          where: {
            userId: test.userId,
            questionId: ans.questionId,
          },
          data: { resolved: true },
        });
      }
    }

    // Recompute UserStatistics from all finished tests of this user
    const finishedTests = await prisma.test.findMany({
      where: { userId: test.userId, status: "FINISHED" },
      select: { totalQuestions: true, correctAnswers: true, wrongAnswers: true },
    });

    const testsCompleted = finishedTests.length;
    const totalCorrect = finishedTests.reduce((s, t) => s + t.correctAnswers, 0);
    const totalWrong = finishedTests.reduce((s, t) => s + t.wrongAnswers, 0);
    const percentages = finishedTests.map((t) =>
      t.totalQuestions > 0 ? (t.correctAnswers / t.totalQuestions) * 100 : 0
    );
    const averageScore =
      testsCompleted > 0
        ? Number(
            (percentages.reduce((a, b) => a + b, 0) / testsCompleted).toFixed(1)
          )
        : 0;
    const bestScore =
      percentages.length > 0 ? Number(Math.max(...percentages).toFixed(1)) : 0;

    await prisma.userStatistics.upsert({
      where: { userId: test.userId },
      update: {
        testsCompleted,
        totalCorrect,
        totalWrong,
        averageScore,
        bestScore,
      },
      create: {
        userId: test.userId,
        testsCompleted,
        totalCorrect,
        totalWrong,
        averageScore,
        bestScore,
      },
    });

    // Update daily streak and XP
    const today = new Date().toISOString().slice(0, 10);
    const userRecord = await prisma.user.findUnique({
      where: { id: test.userId },
      select: { streakDays: true, lastActivityDate: true },
    });
    let currentStreak = userRecord?.streakDays ?? 0;
    const earnedXp = correctAnswers * 5 + (passed ? 25 : 0);
    const earnedCoins = passed ? 15 : correctAnswers >= 10 ? 5 : 2;
    if (userRecord && userRecord.lastActivityDate !== today) {
      const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
      currentStreak =
        userRecord.lastActivityDate === yesterday
          ? userRecord.streakDays + 1
          : 1;
      await prisma.user.update({
        where: { id: test.userId },
        data: {
          streakDays: currentStreak,
          lastActivityDate: today,
          xp: { increment: earnedXp },
          coins: { increment: earnedCoins },
        },
      });
    } else {
      await prisma.user.update({
        where: { id: test.userId },
        data: {
          xp: { increment: earnedXp },
          coins: { increment: earnedCoins },
        },
      });
    }

    // Unlock achievements / badges
    const badgesToUnlock: string[] = ["first_test"];
    if (passed) badgesToUnlock.push("passed_exam");
    if (test.totalQuestions >= 20 && correctAnswers === test.totalQuestions) {
      badgesToUnlock.push("perfect_20");
    }
    if (currentStreak >= 7) badgesToUnlock.push("streak_7");
    if (totalCorrect >= 100) badgesToUnlock.push("century_correct");

    for (const badgeKey of badgesToUnlock) {
      await prisma.userBadge.upsert({
        where: { userId_badgeKey: { userId: test.userId, badgeKey } },
        update: {},
        create: { userId: test.userId, badgeKey },
      });
    }
  }

  return updated;
}

export async function getDeterministicTicketQuestionIds(ticketNumber: number): Promise<number[]> {
  const all = await prisma.question.findMany({
    select: { id: true },
    orderBy: { id: "asc" },
  });
  // Deterministic cross-category mixing so every ticket contains questions from all topics
  const mixed = [...all].sort((a, b) => {
    const ha = ((a.id * 2654435761) >>> 0) % 1000003;
    const hb = ((b.id * 2654435761) >>> 0) % 1000003;
    return ha - hb;
  });
  const start = (ticketNumber - 1) * 20;
  return mixed.slice(start, start + 20).map((q) => q.id);
}

export async function createTestSession(params: {
  userId?: string;
  guestToken?: string;
  type: TestType;
  categoryId?: number;
  count?: number;
  shuffle?: boolean;
  ticketNumber?: number;
  strictMode?: boolean;
}) {
  let selectedIds: number[] = [];
  let passScore: number | null = null;
  let expiresAt: Date | null = null;

  if (params.type === "EXAM" || params.type === "A1_EXAM") {
    const requiredCount = env.examQuestionCount;
    const allQuestions = await prisma.question.findMany({
      select: { id: true, categoryId: true },
    });
    if (allQuestions.length < requiredCount) {
      throw new AppError(
        `Imtihon uchun bazada kamida ${requiredCount} ta savol bo‘lishi kerak (hozir: ${allQuestions.length}).`,
        400
      );
    }
    // Balanced mixed selection across all categories
    const byCategory = new Map<number, number[]>();
    for (const q of shuffleArray(allQuestions)) {
      const list = byCategory.get(q.categoryId) || [];
      list.push(q.id);
      byCategory.set(q.categoryId, list);
    }
    const chosen: number[] = [];
    const catKeys = shuffleArray(Array.from(byCategory.keys()));
    while (chosen.length < requiredCount) {
      let addedInRound = false;
      for (const cid of catKeys) {
        if (chosen.length >= requiredCount) break;
        const pool = byCategory.get(cid)!;
        const nextQ = pool.pop();
        if (nextQ !== undefined) {
          chosen.push(nextQ);
          addedInRound = true;
        }
      }
      if (!addedInRound) break;
    }
    selectedIds = shuffleArray(chosen);
    passScore =
      params.type === "A1_EXAM" ? env.a1PassScore : env.examPassScore;
    expiresAt = new Date(Date.now() + env.examDurationMinutes * 60 * 1000);
  } else if (params.type === "TICKET") {
    const tNum = params.ticketNumber ?? 1;
    if (tNum < 1 || tNum > 60) {
      throw new AppError("Bilet raqami 1 dan 60 gacha bo‘lishi kerak.", 400);
    }
    selectedIds = await getDeterministicTicketQuestionIds(tNum);
    if (selectedIds.length === 0) {
      throw new AppError("Bilet savollari topilmadi.", 404);
    }
    passScore = env.examPassScore;
    expiresAt = new Date(Date.now() + env.examDurationMinutes * 60 * 1000);
  } else if (params.type === "CATEGORY") {
    if (!params.categoryId) {
      throw new AppError("Kategoriya tanlanishi shart.", 400);
    }
    const catQuestions = await prisma.question.findMany({
      where: { categoryId: params.categoryId },
      select: { id: true },
      orderBy: { id: "asc" },
    });
    if (catQuestions.length === 0) {
      throw new AppError("Tanlangan kategoriyada savollar topilmadi.", 404);
    }
    const ids = catQuestions.map((q) => q.id);
    const shuffled = params.shuffle === false ? ids : shuffleArray(ids);
    selectedIds =
      params.count && params.count > 0
        ? shuffled.slice(0, Math.min(params.count, shuffled.length))
        : shuffled;
  } else if (params.type === "RANDOM") {
    const allIds = (await prisma.question.findMany({ select: { id: true } })).map(
      (q) => q.id
    );
    const requested = params.count || 20;
    if (allIds.length === 0) {
      throw new AppError("Bazadan savollar topilmadi.", 404);
    }
    selectedIds = shuffleArray(allIds).slice(
      0,
      Math.min(requested, allIds.length)
    );
  } else if (params.type === "ALL") {
    const allQuestions = await prisma.question.findMany({
      select: { id: true },
      orderBy: { id: "asc" },
    });
    if (allQuestions.length === 0) {
      throw new AppError("Bazadan savollar topilmadi.", 404);
    }
    const ids = allQuestions.map((q) => q.id);
    selectedIds = params.shuffle ? shuffleArray(ids) : ids;
  } else if (params.type === "BLITZ") {
    const allIds = (await prisma.question.findMany({ select: { id: true } })).map(
      (q) => q.id
    );
    if (allIds.length === 0) {
      throw new AppError("Bazadan savollar topilmadi.", 404);
    }
    selectedIds = shuffleArray(allIds).slice(0, Math.min(30, allIds.length));
    expiresAt = new Date(Date.now() + 3 * 60 * 1000); // 3 minutes blitz
  } else if (params.type === "MARATHON") {
    const allIds = (
      await prisma.question.findMany({ select: { id: true }, orderBy: { id: "asc" } })
    ).map((q) => q.id);
    if (allIds.length === 0) {
      throw new AppError("Bazadan savollar topilmadi.", 404);
    }
    selectedIds = params.shuffle ? shuffleArray(allIds) : allIds;
  } else if (params.type === "WRONG_ANSWERS") {
    if (!params.userId) {
      throw new AppError(
        "Xato savollar ustida ishlash uchun tizimga kiring.",
        401
      );
    }
    const wrong = await prisma.wrongAnswer.findMany({
      where: { userId: params.userId, resolved: false },
      select: { questionId: true },
      orderBy: { updatedAt: "desc" },
    });
    if (wrong.length === 0) {
      throw new AppError("Sizda hali xato javob berilgan savollar mavjud emas.", 404);
    }
    selectedIds = shuffleArray(wrong.map((w) => w.questionId));
  }

  const test = await prisma.test.create({
    data: {
      userId: params.userId ?? null,
      guestToken: params.guestToken ?? null,
      type: params.type,
      ticketNumber: params.ticketNumber ?? null,
      strictMode: Boolean(params.strictMode),
      status: "IN_PROGRESS",
      categoryId: params.categoryId ?? null,
      totalQuestions: selectedIds.length,
      passScore,
      unanswered: selectedIds.length,
      expiresAt,
      testQuestions: {
        create: selectedIds.map((qId, index) => ({
          questionId: qId,
          order: index + 1,
        })),
      },
    },
  });

  return test;
}

export async function getTestStateForClient(testId: string) {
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

  // Server-side timer check for exams
  if (
    test.status === "IN_PROGRESS" &&
    test.expiresAt &&
    new Date() >= test.expiresAt
  ) {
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
  }

  const remainingSeconds = test.expiresAt
    ? Math.max(0, Math.floor((test.expiresAt.getTime() - Date.now()) / 1000))
    : null;

  const answerMap = new Map(
    test.testAnswers.map((a) => [a.questionId, a])
  );

  const examMode = isExamType(test.type);

  return {
    id: test.id,
    type: test.type,
    ticketNumber: test.ticketNumber,
    strictMode: test.strictMode,
    status: test.status,
    totalQuestions: test.totalQuestions,
    passScore: test.passScore,
    startedAt: test.startedAt,
    expiresAt: test.expiresAt,
    remainingSeconds: test.status === "FINISHED" ? 0 : remainingSeconds,
    questions: test.testQuestions.map((tq) => {
      const userAns = answerMap.get(tq.questionId);
      // In EXAM mode, never expose correctOption/explanation while IN_PROGRESS
      const revealPracticeAnswer =
        !examMode && userAns !== undefined;

      return {
        order: tq.order,
        id: tq.question.id,
        categoryId: tq.question.categoryId,
        category: tq.question.category,
        question: tq.question.question,
        options: parseOptions(tq.question.optionsJson),
        image: tq.question.image,
        selectedAnswer: userAns?.selectedAnswer ?? null,
        ...(revealPracticeAnswer
          ? {
              isCorrect: userAns.isCorrect,
              correctOption: tq.question.correctOption,
              explanation: tq.question.explanation,
            }
          : {}),
      };
    }),
  };
}
