import { Router } from "express";
import { AppError } from "../middleware/errorHandler";
import { prisma } from "../prisma/client";
import { serializePublicQuestion } from "../utils/serializers";

export const questionsRouter = Router();

questionsRouter.get("/", async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    const categoryId = req.query.categoryId
      ? Number(req.query.categoryId)
      : undefined;
    const search =
      typeof req.query.search === "string" ? req.query.search.trim() : "";

    const where: {
      categoryId?: number;
      question?: { contains: string };
    } = {};

    if (categoryId && Number.isInteger(categoryId)) {
      where.categoryId = categoryId;
    }
    if (search) {
      where.question = { contains: search };
    }

    const [questions, total] = await Promise.all([
      prisma.question.findMany({
        where,
        orderBy: { id: "asc" },
        skip: (page - 1) * limit,
        take: limit,
        include: { category: { select: { id: true, name: true, slug: true } } },
      }),
      prisma.question.count({ where }),
    ]);

    res.json({
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      questions: questions.map(serializePublicQuestion),
    });
  } catch (err) {
    next(err);
  }
});

questionsRouter.get("/random", async (req, res, next) => {
  try {
    const count = Math.min(100, Math.max(1, Number(req.query.count) || 20));
    const allQuestions = await prisma.question.findMany({
      include: { category: { select: { id: true, name: true, slug: true } } },
    });

    const shuffled = [...allQuestions].sort(() => Math.random() - 0.5);
    const selected = shuffled.slice(0, count);

    res.json({
      total: selected.length,
      questions: selected.map(serializePublicQuestion),
    });
  } catch (err) {
    next(err);
  }
});

questionsRouter.get("/category/:categoryId", async (req, res, next) => {
  try {
    const categoryId = Number(req.params.categoryId);
    if (!Number.isInteger(categoryId) || categoryId <= 0) {
      throw new AppError("Noto‘g‘ri kategoriya ID.", 400);
    }

    const questions = await prisma.question.findMany({
      where: { categoryId },
      orderBy: { id: "asc" },
      include: { category: { select: { id: true, name: true, slug: true } } },
    });

    res.json({
      total: questions.length,
      questions: questions.map(serializePublicQuestion),
    });
  } catch (err) {
    next(err);
  }
});

questionsRouter.get("/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError("Noto‘g‘ri savol ID.", 400);
    }

    const question = await prisma.question.findUnique({
      where: { id },
      include: { category: { select: { id: true, name: true, slug: true } } },
    });

    if (!question) {
      throw new AppError("Savol topilmadi.", 404);
    }

    res.json(serializePublicQuestion(question));
  } catch (err) {
    next(err);
  }
});
