import { Router } from "express";
import { prisma } from "../prisma/client";

export const statsRouter = Router();

statsRouter.get("/", async (_req, res, next) => {
  try {
    const [totalQuestions, totalCategories, totalUsers, completedTests] =
      await Promise.all([
        prisma.question.count(),
        prisma.category.count(),
        prisma.user.count(),
        prisma.test.count({ where: { status: "FINISHED" } }),
      ]);

    res.json({
      totalQuestions,
      totalCategories,
      totalUsers,
      completedTests,
    });
  } catch (err) {
    next(err);
  }
});
