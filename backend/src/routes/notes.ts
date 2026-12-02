import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../middleware/auth";
import { AppError } from "../middleware/errorHandler";
import { prisma } from "../prisma/client";

export const notesRouter = Router();

notesRouter.use(requireAuth);

notesRouter.get("/", async (req, res, next) => {
  try {
    const notes = await prisma.questionNote.findMany({
      where: { userId: req.user!.id },
      orderBy: { updatedAt: "desc" },
      include: {
        question: {
          select: {
            id: true,
            question: true,
            category: { select: { id: true, name: true } },
          },
        },
      },
    });
    res.json({ notes });
  } catch (err) {
    next(err);
  }
});

notesRouter.get("/:questionId", async (req, res, next) => {
  try {
    const questionId = Number(req.params.questionId);
    if (!Number.isInteger(questionId) || questionId <= 0) {
      throw new AppError("Noto‘g‘ri savol ID.", 400);
    }
    const note = await prisma.questionNote.findUnique({
      where: { userId_questionId: { userId: req.user!.id, questionId } },
    });
    res.json({ note: note?.note ?? "" });
  } catch (err) {
    next(err);
  }
});

const noteSchema = z.object({
  note: z.string().trim().min(1, "Eslatma matni bo‘sh bo‘lmasin").max(1000),
});

notesRouter.put("/:questionId", async (req, res, next) => {
  try {
    const questionId = Number(req.params.questionId);
    if (!Number.isInteger(questionId) || questionId <= 0) {
      throw new AppError("Noto‘g‘ri savol ID.", 400);
    }
    const { note } = noteSchema.parse(req.body);
    const saved = await prisma.questionNote.upsert({
      where: { userId_questionId: { userId: req.user!.id, questionId } },
      update: { note },
      create: { userId: req.user!.id, questionId, note },
    });
    res.json({ note: saved });
  } catch (err) {
    next(err);
  }
});

notesRouter.delete("/:questionId", async (req, res, next) => {
  try {
    const questionId = Number(req.params.questionId);
    if (!Number.isInteger(questionId) || questionId <= 0) {
      throw new AppError("Noto‘g‘ri savol ID.", 400);
    }
    await prisma.questionNote.deleteMany({
      where: { userId: req.user!.id, questionId },
    });
    res.json({ deleted: true, questionId });
  } catch (err) {
    next(err);
  }
});
