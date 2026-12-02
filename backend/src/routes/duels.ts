import crypto from "crypto";
import { EventEmitter } from "events";
import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../middleware/auth";
import { AppError } from "../middleware/errorHandler";
import { prisma } from "../prisma/client";
import { pushNotification } from "../services/notify";
import { parseOptions } from "../utils/serializers";

export const duelsRouter = Router();
const duelBus = new EventEmitter();
duelBus.setMaxListeners(200);

function generateRoomCode(): string {
  return crypto.randomBytes(3).toString("hex").toUpperCase();
}

async function pickDuelQuestionIds(count = 10): Promise<number[]> {
  const all = await prisma.question.findMany({
    select: { id: true, categoryId: true },
  });
  const byCat = new Map<number, number[]>();
  for (const q of all) {
    const arr = byCat.get(q.categoryId) || [];
    arr.push(q.id);
    byCat.set(q.categoryId, arr);
  }
  const chosen: number[] = [];
  const cats = Array.from(byCat.keys()).sort(() => Math.random() - 0.5);
  for (const [, arr] of byCat) {
    arr.sort(() => Math.random() - 0.5);
  }
  while (chosen.length < count) {
    let added = false;
    for (const c of cats) {
      if (chosen.length >= count) break;
      const item = byCat.get(c)?.pop();
      if (item !== undefined) {
        chosen.push(item);
        added = true;
      }
    }
    if (!added) break;
  }
  return chosen.sort(() => Math.random() - 0.5);
}

async function buildDuelState(duelId: string) {
  const room = await prisma.duelRoom.findUnique({
    where: { id: duelId },
    include: {
      participants: {
        orderBy: { id: "asc" },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              avatar: true,
              duelRating: true,
              equippedFrame: true,
              equippedTitle: true,
            },
          },
        },
      },
    },
  });
  if (!room) return null;

  const qIds = JSON.parse(room.questionIdsJson) as number[];
  const dbQuestions = await prisma.question.findMany({
    where: { id: { in: qIds } },
    include: { category: { select: { id: true, name: true } } },
  });
  const qMap = new Map(dbQuestions.map((q) => [q.id, q]));

  const isFinished = room.status === "FINISHED";
  const questions = qIds
    .map((qid, idx) => {
      const q = qMap.get(qid);
      if (!q) return null;
      return {
        order: idx + 1,
        id: q.id,
        category: q.category,
        question: q.question,
        options: parseOptions(q.optionsJson),
        image: q.image,
        ...(isFinished
          ? { correctOption: q.correctOption, explanation: q.explanation }
          : {}),
      };
    })
    .filter(Boolean);

  return {
    id: room.id,
    code: room.code,
    status: room.status,
    isBotMatch: room.isBotMatch,
    winnerId: room.winnerId,
    createdAt: room.createdAt,
    startedAt: room.startedAt,
    finishedAt: room.finishedAt,
    totalQuestions: qIds.length,
    participants: room.participants.map((p) => ({
      id: p.id,
      userId: p.userId,
      isBot: p.isBot,
      displayName: p.displayName,
      score: p.score,
      correctCount: p.correctCount,
      answeredCount: p.answeredCount,
      finishedAt: p.finishedAt,
      user: p.user,
    })),
    questions,
  };
}

function broadcastDuel(duelId: string, state: unknown) {
  duelBus.emit(`duel:${duelId}`, state);
}

duelsRouter.get("/ratings", async (_req, res, next) => {
  try {
    const leaders = await prisma.user.findMany({
      orderBy: [{ duelRating: "desc" }, { duelsWon: "desc" }],
      take: 25,
      select: {
        id: true,
        name: true,
        avatar: true,
        duelRating: true,
        duelsPlayed: true,
        duelsWon: true,
        equippedFrame: true,
        equippedTitle: true,
      },
    });
    res.json({ leaders });
  } catch (err) {
    next(err);
  }
});

duelsRouter.use(requireAuth);

duelsRouter.get("/my", async (req, res, next) => {
  try {
    const rooms = await prisma.duelRoom.findMany({
      where: {
        participants: { some: { userId: req.user!.id } },
      },
      orderBy: { createdAt: "desc" },
      take: 15,
      include: {
        participants: {
          select: {
            id: true,
            userId: true,
            displayName: true,
            score: true,
            correctCount: true,
            isBot: true,
          },
        },
      },
    });
    res.json({ duels: rooms });
  } catch (err) {
    next(err);
  }
});

duelsRouter.post("/create", async (req, res, next) => {
  try {
    const qIds = await pickDuelQuestionIds(10);
    const code = generateRoomCode();
    const room = await prisma.duelRoom.create({
      data: {
        code,
        status: "WAITING",
        questionIdsJson: JSON.stringify(qIds),
        participants: {
          create: {
            userId: req.user!.id,
            displayName: req.user!.name,
          },
        },
      },
    });
    const state = await buildDuelState(room.id);
    res.status(201).json(state);
  } catch (err) {
    next(err);
  }
});

const joinSchema = z.object({
  code: z.string().trim().min(4).max(12),
});

duelsRouter.post("/join", async (req, res, next) => {
  try {
    const { code } = joinSchema.parse(req.body);
    const normalized = code.toUpperCase();
    const room = await prisma.duelRoom.findUnique({
      where: { code: normalized },
      include: { participants: true },
    });
    if (!room) {
      throw new AppError("Bunday kodli duel xonasi topilmadi.", 404);
    }

    const alreadyIn = room.participants.some((p) => p.userId === req.user!.id);
    if (!alreadyIn) {
      if (room.status !== "WAITING" || room.participants.length >= 2) {
        throw new AppError("Bu duel xonasi allaqachon to‘lgan yoki tugagan.", 400);
      }
      await prisma.duelParticipant.create({
        data: {
          duelId: room.id,
          userId: req.user!.id,
          displayName: req.user!.name,
        },
      });
      await prisma.duelRoom.update({
        where: { id: room.id },
        data: { status: "ACTIVE", startedAt: new Date() },
      });

      const host = room.participants[0];
      if (host?.userId) {
        await pushNotification({
          userId: host.userId,
          type: "DUEL",
          title: "Raqib duelga qo‘shildi!",
          body: `${req.user!.name} #${room.code} xonasiga kirdi. Bellashuv boshlandi!`,
          link: `/duels?room=${room.id}`,
        });
      }
    }

    const state = await buildDuelState(room.id);
    broadcastDuel(room.id, state);
    res.json(state);
  } catch (err) {
    next(err);
  }
});

duelsRouter.post("/bot-match", async (req, res, next) => {
  try {
    const qIds = await pickDuelQuestionIds(10);
    const code = generateRoomCode();
    const room = await prisma.duelRoom.create({
      data: {
        code,
        status: "ACTIVE",
        isBotMatch: true,
        startedAt: new Date(),
        questionIdsJson: JSON.stringify(qIds),
        participants: {
          create: [
            {
              userId: req.user!.id,
              displayName: req.user!.name,
            },
            {
              isBot: true,
              displayName: "YHQ Robo-Instruktor",
            },
          ],
        },
      },
    });
    const state = await buildDuelState(room.id);
    res.status(201).json(state);
  } catch (err) {
    next(err);
  }
});

duelsRouter.get("/:id", async (req, res, next) => {
  try {
    const state = await buildDuelState(String(req.params.id));
    if (!state) {
      throw new AppError("Duel xonasi topilmadi.", 404);
    }
    res.json(state);
  } catch (err) {
    next(err);
  }
});

duelsRouter.get("/:id/stream", async (req, res) => {
  const duelId = String(req.params.id);
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  const initial = await buildDuelState(duelId);
  if (initial) {
    res.write(`data: ${JSON.stringify(initial)}\n\n`);
  }

  const listener = (state: unknown) => {
    res.write(`data: ${JSON.stringify(state)}\n\n`);
  };
  duelBus.on(`duel:${duelId}`, listener);

  const heartbeat = setInterval(() => {
    res.write(": ping\n\n");
  }, 20000);

  req.on("close", () => {
    clearInterval(heartbeat);
    duelBus.off(`duel:${duelId}`, listener);
  });
});

const answerSchema = z.object({
  questionId: z.number().int().positive(),
  selectedAnswer: z.enum(["A", "B", "C", "D"]),
  elapsedMs: z.number().int().min(200).max(60000).optional().default(5000),
});

duelsRouter.post("/:id/answer", async (req, res, next) => {
  try {
    const duelId = String(req.params.id);
    const { questionId, selectedAnswer, elapsedMs } = answerSchema.parse(req.body);

    const room = await prisma.duelRoom.findUnique({
      where: { id: duelId },
      include: { participants: true },
    });
    if (!room) {
      throw new AppError("Duel topilmadi.", 404);
    }
    if (room.status === "FINISHED") {
      throw new AppError("Bu duel yakunlangan.", 400);
    }

    const qIds = JSON.parse(room.questionIdsJson) as number[];
    if (!qIds.includes(questionId)) {
      throw new AppError("Savol ushbu duelga tegishli emas.", 400);
    }

    const participant = room.participants.find((p) => p.userId === req.user!.id);
    if (!participant) {
      throw new AppError("Siz ushbu duel ishtirokchisi emassiz.", 403);
    }

    const existingAnswers = JSON.parse(participant.answersJson) as Array<{
      questionId: number;
      selectedAnswer: string;
      isCorrect: boolean;
      points: number;
    }>;
    if (existingAnswers.some((a) => a.questionId === questionId)) {
      throw new AppError("Bu savolga allaqachon javob berilgan.", 400);
    }

    const question = await prisma.question.findUnique({ where: { id: questionId } });
    if (!question) {
      throw new AppError("Savol topilmadi.", 404);
    }

    const isCorrect = question.correctOption === selectedAnswer;
    const speedBonus = isCorrect
      ? Math.max(0, Math.min(50, Math.round((15000 - elapsedMs) / 300)))
      : 0;
    const points = isCorrect ? 100 + speedBonus : 0;

    const updatedAnswers = [
      ...existingAnswers,
      { questionId, selectedAnswer, isCorrect, points },
    ];
    const nextAnsweredCount = updatedAnswers.length;
    const nextScore = participant.score + points;
    const nextCorrect = participant.correctCount + (isCorrect ? 1 : 0);

    await prisma.duelParticipant.update({
      where: { id: participant.id },
      data: {
        answersJson: JSON.stringify(updatedAnswers),
        answeredCount: nextAnsweredCount,
        score: nextScore,
        correctCount: nextCorrect,
        ...(nextAnsweredCount >= qIds.length ? { finishedAt: new Date() } : {}),
      },
    });

    // If Bot match, simulate intelligent bot answering the same question step
    if (room.isBotMatch) {
      const bot = room.participants.find((p) => p.isBot);
      if (bot && bot.answeredCount < nextAnsweredCount) {
        const botHits = Math.random() < 0.72;
        const botPts = botHits ? 100 + Math.floor(Math.random() * 35) : 0;
        const botAnswers = JSON.parse(bot.answersJson) as Array<unknown>;
        botAnswers.push({ questionId, isCorrect: botHits, points: botPts });
        await prisma.duelParticipant.update({
          where: { id: bot.id },
          data: {
            answersJson: JSON.stringify(botAnswers),
            answeredCount: bot.answeredCount + 1,
            score: bot.score + botPts,
            correctCount: bot.correctCount + (botHits ? 1 : 0),
            ...(bot.answeredCount + 1 >= qIds.length ? { finishedAt: new Date() } : {}),
          },
        });
      }
    }

    // Check if everyone finished
    const refreshedParticipants = await prisma.duelParticipant.findMany({
      where: { duelId },
    });
    const everyoneDone =
      refreshedParticipants.length >= 2 &&
      refreshedParticipants.every((p) => p.answeredCount >= qIds.length);

    if (everyoneDone) {
      const sorted = [...refreshedParticipants].sort(
        (a, b) => b.score - a.score || b.correctCount - a.correctCount
      );
      const top = sorted[0];
      const second = sorted[1];
      const isDraw = top && second && top.score === second.score;
      const winnerId = isDraw ? null : top?.userId || top?.id || null;

      await prisma.duelRoom.update({
        where: { id: duelId },
        data: { status: "FINISHED", winnerId, finishedAt: new Date() },
      });

      for (const p of refreshedParticipants) {
        if (!p.userId) continue;
        const won = !isDraw && winnerId === p.userId;
        const ratingDelta = isDraw
          ? 4
          : won
          ? room.isBotMatch
            ? 12
            : 22
          : room.isBotMatch
          ? -5
          : -14;
        const curUser = await prisma.user.findUnique({
          where: { id: p.userId },
          select: { duelRating: true },
        });
        const nextRating = Math.max(400, (curUser?.duelRating ?? 1000) + ratingDelta);
        await prisma.user.update({
          where: { id: p.userId },
          data: {
            duelRating: nextRating,
            duelsPlayed: { increment: 1 },
            ...(won ? { duelsWon: { increment: 1 } } : {}),
            xp: { increment: won ? 40 : 15 },
            coins: { increment: won ? 20 : 10 },
          },
        });

        await pushNotification({
          userId: p.userId,
          type: "DUEL",
          title: won ? "Duelda g‘alaba!" : isDraw ? "Duel durang!" : "Duel yakunlandi",
          body: `${p.score} ball to‘pladingiz (+${won ? 40 : 15} XP, +${won ? 20 : 10} tanga).`,
          link: `/duels?room=${duelId}`,
        });
      }
    }

    const state = await buildDuelState(duelId);
    broadcastDuel(duelId, state);

    res.json({
      isCorrect,
      correctOption: question.correctOption,
      explanation: question.explanation,
      points,
      state,
    });
  } catch (err) {
    next(err);
  }
});
