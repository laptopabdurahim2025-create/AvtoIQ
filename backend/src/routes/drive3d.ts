import { Router } from "express";
import { z } from "zod";
import { optionalAuth, requireAuth } from "../middleware/auth";
import { AppError } from "../middleware/errorHandler";
import { prisma } from "../prisma/client";
import { serializePublicQuestion } from "../utils/serializers";

export const drive3dRouter = Router();

// Public 3D scene & garage extensions configured from Admin Panel
drive3dRouter.get("/config", async (_req, res, next) => {
  try {
    const [customVehicles, customProps] = await Promise.all([
      prisma.customDriveVehicle.findMany({
        where: { isActive: true },
        orderBy: { createdAt: "desc" },
      }),
      prisma.mapPropPlacement.findMany({
        where: { isActive: true },
        orderBy: { createdAt: "desc" },
      }),
    ]);

    res.json({ customVehicles, customProps });
  } catch (err) {
    next(err);
  }
});

// Cheat-proof live situational YHQ question from ALL 1200+ DB questions without repeats
drive3dRouter.get("/quiz", async (req, res, next) => {
  try {
    const rawExclude = typeof req.query.exclude === "string" ? req.query.exclude : "";
    const excludeIds = rawExclude
      .split(",")
      .map((s) => Number.parseInt(s.trim(), 10))
      .filter((n) => Number.isInteger(n) && n > 0)
      .slice(0, 400);

    const baseWhere = excludeIds.length > 0 ? { id: { notIn: excludeIds } } : {};
    const rawSearch = typeof req.query.topic === "string" ? req.query.topic.trim() : "";
    const search = rawSearch && rawSearch !== "random" && rawSearch !== "all" ? rawSearch : "";

    let chosenWhere: Record<string, unknown> = baseWhere;
    let totalCount = 0;

    // Use topic only ~35% of the time AND only if enough unasked matching questions exist (>= 15),
    // otherwise draw truly at random from the entire 1200-question YHQ bank!
    if (search && Math.random() < 0.35) {
      const topicWhere = { ...baseWhere, question: { contains: search } };
      const topicCount = await prisma.question.count({ where: topicWhere });
      if (topicCount >= 15) {
        chosenWhere = topicWhere;
        totalCount = topicCount;
      }
    }

    if (totalCount === 0) {
      totalCount = await prisma.question.count({ where: chosenWhere });
    }

    // If the user somehow answered all excluded questions, reset pool cleanly
    if (totalCount === 0 && excludeIds.length > 0) {
      chosenWhere = {};
      totalCount = await prisma.question.count();
    }

    if (totalCount === 0) {
      throw new AppError("Savollar bazasi topilmadi.", 404);
    }

    const skip = Math.floor(Math.random() * totalCount);
    const picked = await prisma.question.findFirst({
      where: chosenWhere,
      skip,
      include: { category: { select: { id: true, name: true, slug: true } } },
    });

    if (!picked) {
      throw new AppError("Savollar bazasi topilmadi.", 404);
    }

    res.json({ question: serializePublicQuestion(picked), totalPool: totalCount });
  } catch (err) {
    next(err);
  }
});

const verifyQuizSchema = z.object({
  questionId: z.number().int().positive(),
  selectedAnswer: z.enum(["A", "B", "C", "D"]),
});

drive3dRouter.post("/quiz/verify", optionalAuth, async (req, res, next) => {
  try {
    const { questionId, selectedAnswer } = verifyQuizSchema.parse(req.body ?? {});
    const q = await prisma.question.findUnique({ where: { id: questionId } });
    if (!q) {
      throw new AppError("Savol topilmadi.", 404);
    }

    const isCorrect = q.correctOption === selectedAnswer;
    let wallet: { xp: number; coins: number } | undefined;

    if (isCorrect && req.user) {
      wallet = await prisma.user.update({
        where: { id: req.user.id },
        data: { xp: { increment: 5 }, coins: { increment: 5 } },
        select: { xp: true, coins: true },
      });
    }

    res.json({
      isCorrect,
      correctOption: q.correctOption,
      explanation: q.explanation,
      wallet,
    });
  } catch (err) {
    next(err);
  }
});

// 3D Simulator Leaderboard (Top Speed & Discipline Records per mode)
drive3dRouter.get("/leaderboard", async (req, res, next) => {
  try {
    const mode = typeof req.query.mode === "string" ? req.query.mode : "avtodrom";
    const records = await prisma.driveRecord.findMany({
      where: { mode, passed: true },
      orderBy: [{ score: "desc" }, { elapsedSec: "asc" }],
      take: 15,
      include: {
        user: { select: { id: true, name: true, avatar: true } },
      },
    });
    res.json({ records });
  } catch (err) {
    next(err);
  }
});

const createRecordSchema = z.object({
  mode: z.enum(["avtodrom", "city", "freeroam", "race"]),
  vehicleId: z.string().trim().min(1).max(60),
  vehicleName: z.string().trim().min(1).max(80),
  score: z.number().int().min(0).max(100),
  elapsedSec: z.number().int().min(1).max(7200),
  passed: z.boolean(),
  violationsCount: z.number().int().min(0).max(100).default(0),
  quizCorrect: z.number().int().min(0).max(50).default(0),
  quizTotal: z.number().int().min(0).max(50).default(0),
});

drive3dRouter.post("/records", requireAuth, async (req, res, next) => {
  try {
    const parsed = createRecordSchema.parse(req.body ?? {});
    const record = await prisma.driveRecord.create({
      data: {
        ...parsed,
        userId: req.user!.id,
      },
    });
    res.status(201).json({ record });
  } catch (err) {
    next(err);
  }
});
