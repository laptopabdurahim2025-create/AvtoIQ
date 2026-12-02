import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import { AppError } from "../middleware/errorHandler";
import { prisma } from "../prisma/client";
import { parseOptions } from "../utils/serializers";

export const bookmarksRouter = Router();

bookmarksRouter.use(requireAuth);

bookmarksRouter.get("/", async (req, res, next) => {
  try {
    const bookmarks = await prisma.bookmark.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: "desc" },
      include: {
        question: {
          include: {
            category: { select: { id: true, name: true, slug: true } },
          },
        },
      },
    });

    res.json({
      total: bookmarks.length,
      bookmarks: bookmarks.map((b) => ({
        id: b.id,
        questionId: b.questionId,
        createdAt: b.createdAt,
        question: {
          id: b.question.id,
          categoryId: b.question.categoryId,
          category: b.question.category,
          question: b.question.question,
          options: parseOptions(b.question.optionsJson),
          image: b.question.image,
        },
      })),
    });
  } catch (err) {
    next(err);
  }
});

bookmarksRouter.post("/:questionId", async (req, res, next) => {
  try {
    const questionId = Number(req.params.questionId);
    if (!Number.isInteger(questionId) || questionId <= 0) {
      throw new AppError("Noto‘g‘ri savol ID.", 400);
    }

    const exists = await prisma.question.findUnique({ where: { id: questionId } });
    if (!exists) {
      throw new AppError("Savol topilmadi.", 404);
    }

    const bookmark = await prisma.bookmark.upsert({
      where: {
        userId_questionId: { userId: req.user!.id, questionId },
      },
      update: {},
      create: {
        userId: req.user!.id,
        questionId,
      },
    });

    res.status(201).json({ bookmarked: true, bookmark });
  } catch (err) {
    next(err);
  }
});

bookmarksRouter.delete("/:questionId", async (req, res, next) => {
  try {
    const questionId = Number(req.params.questionId);
    if (!Number.isInteger(questionId) || questionId <= 0) {
      throw new AppError("Noto‘g‘ri savol ID.", 400);
    }

    await prisma.bookmark.deleteMany({
      where: { userId: req.user!.id, questionId },
    });

    res.json({ bookmarked: false, questionId });
  } catch (err) {
    next(err);
  }
});
