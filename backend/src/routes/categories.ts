import { Router } from "express";
import { AppError } from "../middleware/errorHandler";
import { prisma } from "../prisma/client";
import { serializePublicQuestion } from "../utils/serializers";

export const categoriesRouter = Router();

categoriesRouter.get("/", async (_req, res, next) => {
  try {
    const categories = await prisma.category.findMany({
      orderBy: { id: "asc" },
      include: {
        _count: {
          select: { questions: true },
        },
      },
    });

    res.json({
      categories: categories.map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        description: c.description,
        questionCount: c._count.questions,
      })),
    });
  } catch (err) {
    next(err);
  }
});

categoriesRouter.get("/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError("Noto‘g‘ri kategoriya ID.", 400);
    }

    const category = await prisma.category.findUnique({
      where: { id },
      include: { _count: { select: { questions: true } } },
    });

    if (!category) {
      throw new AppError("Kategoriya topilmadi.", 404);
    }

    res.json({
      id: category.id,
      name: category.name,
      slug: category.slug,
      description: category.description,
      questionCount: category._count.questions,
    });
  } catch (err) {
    next(err);
  }
});

categoriesRouter.get("/:id/questions", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError("Noto‘g‘ri kategoriya ID.", 400);
    }

    const category = await prisma.category.findUnique({ where: { id } });
    if (!category) {
      throw new AppError("Kategoriya topilmadi.", 404);
    }

    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 100));
    const page = Math.max(1, Number(req.query.page) || 1);

    const [questions, total] = await Promise.all([
      prisma.question.findMany({
        where: { categoryId: id },
        orderBy: { id: "asc" },
        skip: (page - 1) * limit,
        take: limit,
        include: { category: { select: { id: true, name: true, slug: true } } },
      }),
      prisma.question.count({ where: { categoryId: id } }),
    ]);

    res.json({
      category,
      total,
      page,
      limit,
      questions: questions.map(serializePublicQuestion),
    });
  } catch (err) {
    next(err);
  }
});
