import { Router } from "express";
import { z } from "zod";
import { optionalAuth, requireAuth } from "../middleware/auth";
import { prisma } from "../prisma/client";

export const supportRouter = Router();

const createSupportSchema = z.object({
  name: z.string().trim().min(2, "Ismingiz kamida 2 ta belgi bo‘lsin").max(80),
  contact: z.string().trim().min(3, "Aloqa ma’lumotini kiriting").max(120),
  category: z
    .enum(["SAVOL_XATOSI", "TEXNIK", "TAKLIF", "UMUMIY"])
    .optional()
    .default("UMUMIY"),
  subject: z.string().trim().min(3, "Mavzu kamida 3 ta belgi bo‘lsin").max(150),
  message: z.string().trim().min(10, "Xabar matni kamida 10 ta belgi bo‘lsin").max(2000),
});

supportRouter.post("/", optionalAuth, async (req, res, next) => {
  try {
    const parsed = createSupportSchema.parse(req.body);
    const ticket = await prisma.supportTicket.create({
      data: {
        userId: req.user?.id || null,
        name: parsed.name,
        contact: parsed.contact,
        category: parsed.category,
        subject: parsed.subject,
        message: parsed.message,
      },
    });
    res.status(201).json({ ticket });
  } catch (err) {
    next(err);
  }
});

supportRouter.get("/my", requireAuth, async (req, res, next) => {
  try {
    const tickets = await prisma.supportTicket.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: "desc" },
    });
    res.json({ tickets });
  } catch (err) {
    next(err);
  }
});
