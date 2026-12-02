import { Router } from "express";
import { z } from "zod";
import { optionalAuth, requireAuth } from "../middleware/auth";
import { AppError } from "../middleware/errorHandler";
import { prisma } from "../prisma/client";
import { pushNotification } from "../services/notify";

export const commentsRouter = Router();

commentsRouter.get("/question/:questionId", optionalAuth, async (req, res, next) => {
  try {
    const questionId = Number(req.params.questionId);
    if (!Number.isInteger(questionId) || questionId <= 0) {
      throw new AppError("Noto‘g‘ri savol ID.", 400);
    }

    const comments = await prisma.questionComment.findMany({
      where: { questionId },
      orderBy: [
        { isPinned: "desc" },
        { isVerified: "desc" },
        { likesCount: "desc" },
        { createdAt: "desc" },
      ],
      take: 60,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            avatar: true,
            role: true,
            equippedFrame: true,
            equippedTitle: true,
          },
        },
        likes: req.user
          ? { where: { userId: req.user.id }, select: { id: true } }
          : false,
      },
    });

    res.json({
      comments: comments.map((c) => ({
        id: c.id,
        questionId: c.questionId,
        content: c.content,
        isPinned: c.isPinned,
        isVerified: c.isVerified,
        likesCount: c.likesCount,
        likedByMe: Array.isArray(c.likes) && c.likes.length > 0,
        createdAt: c.createdAt,
        user: c.user,
      })),
    });
  } catch (err) {
    next(err);
  }
});

const createCommentSchema = z.object({
  content: z
    .string()
    .trim()
    .min(3, "Izoh kamida 3 ta belgi bo‘lsin")
    .max(800, "Izoh 800 ta belgidan oshmasin"),
});

commentsRouter.post("/question/:questionId", requireAuth, async (req, res, next) => {
  try {
    const questionId = Number(req.params.questionId);
    if (!Number.isInteger(questionId) || questionId <= 0) {
      throw new AppError("Noto‘g‘ri savol ID.", 400);
    }
    const { content } = createCommentSchema.parse(req.body);
    const exists = await prisma.question.findUnique({ where: { id: questionId } });
    if (!exists) {
      throw new AppError("Savol topilmadi.", 404);
    }

    const comment = await prisma.questionComment.create({
      data: {
        userId: req.user!.id,
        questionId,
        content,
        isVerified: req.user!.role === "ADMIN" || req.user!.role === "INSTRUCTOR",
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            avatar: true,
            role: true,
            equippedFrame: true,
            equippedTitle: true,
          },
        },
      },
    });

    await prisma.user.update({
      where: { id: req.user!.id },
      data: { xp: { increment: 3 } },
    });

    res.status(201).json({
      comment: { ...comment, likedByMe: false },
    });
  } catch (err) {
    next(err);
  }
});

commentsRouter.post("/:commentId/like", requireAuth, async (req, res, next) => {
  try {
    const commentId = String(req.params.commentId);
    const userId = req.user!.id;

    const existing = await prisma.commentLike.findUnique({
      where: { userId_commentId: { userId, commentId } },
    });

    let liked = false;
    let updatedCount = 0;

    if (existing) {
      await prisma.commentLike.delete({ where: { id: existing.id } });
      const updated = await prisma.questionComment.update({
        where: { id: commentId },
        data: { likesCount: { decrement: 1 } },
      });
      liked = false;
      updatedCount = Math.max(0, updated.likesCount);
    } else {
      await prisma.commentLike.create({ data: { userId, commentId } });
      const updated = await prisma.questionComment.update({
        where: { id: commentId },
        data: { likesCount: { increment: 1 } },
      });
      liked = true;
      updatedCount = updated.likesCount;
    }

    res.json({ liked, likesCount: updatedCount });
  } catch (err) {
    next(err);
  }
});

commentsRouter.patch("/:commentId/verify", requireAuth, async (req, res, next) => {
  try {
    if (req.user!.role !== "ADMIN" && req.user!.role !== "INSTRUCTOR") {
      throw new AppError("Faqat admin yoki instruktor tasdiqlay oladi.", 403);
    }
    const commentId = String(req.params.commentId);
    const existing = await prisma.questionComment.findUnique({
      where: { id: commentId },
    });
    if (!existing) {
      throw new AppError("Izoh topilmadi.", 404);
    }
    const updated = await prisma.questionComment.update({
      where: { id: commentId },
      data: {
        isVerified: !existing.isVerified,
        isPinned: !existing.isVerified,
      },
    });

    if (updated.isVerified && existing.userId !== req.user!.id) {
      await pushNotification({
        userId: existing.userId,
        type: "INFO",
        title: "Izohingiz tasdiqlandi!",
        body: `#${existing.questionId}-savoldagi izohingiz o‘qituvchi tomonidan tasdiqlangan javob sifatida qadab qo‘yildi.`,
      });
    }

    res.json({ comment: updated });
  } catch (err) {
    next(err);
  }
});

commentsRouter.delete("/:commentId", requireAuth, async (req, res, next) => {
  try {
    const commentId = String(req.params.commentId);
    const existing = await prisma.questionComment.findUnique({
      where: { id: commentId },
    });
    if (!existing) {
      throw new AppError("Izoh topilmadi.", 404);
    }
    if (existing.userId !== req.user!.id && req.user!.role !== "ADMIN") {
      throw new AppError("Ushbu izohni o‘chirishga ruxsat yo‘q.", 403);
    }
    await prisma.questionComment.delete({ where: { id: commentId } });
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});
