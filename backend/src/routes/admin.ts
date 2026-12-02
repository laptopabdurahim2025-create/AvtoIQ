import fs from "node:fs";
import path from "node:path";
import express, { Router } from "express";
import { z } from "zod";
import { requireAdmin } from "../middleware/auth";
import { AppError } from "../middleware/errorHandler";
import { prisma } from "../prisma/client";
import { pushNotification } from "../services/notify";
import { parseOptions } from "../utils/serializers";
import { activateOrderPremium } from "./payments";

export const adminRouter = Router();

adminRouter.use(requireAdmin);

adminRouter.get("/dashboard", async (_req, res, next) => {
  try {
    const [
      usersCount,
      testsCount,
      questionsCount,
      categoriesCount,
      roadSignsCount,
      passedExamsCount,
      totalExamsCount,
      recentTests,
      hardestRaw,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.test.count({ where: { status: "FINISHED" } }),
      prisma.question.count(),
      prisma.category.count(),
      prisma.roadSign.count(),
      prisma.test.count({
        where: { status: "FINISHED", type: { in: ["EXAM", "A1_EXAM"] }, passed: true },
      }),
      prisma.test.count({
        where: { status: "FINISHED", type: { in: ["EXAM", "A1_EXAM"] } },
      }),
      prisma.test.findMany({
        where: { status: "FINISHED" },
        orderBy: { finishedAt: "desc" },
        take: 10,
        include: {
          user: { select: { id: true, name: true, email: true } },
        },
      }),
      prisma.wrongAnswer.groupBy({
        by: ["questionId"],
        _sum: { wrongCount: true },
        orderBy: { _sum: { wrongCount: "desc" } },
        take: 10,
      }),
    ]);

    const hardIds = hardestRaw.map((h) => h.questionId);
    const hardQuestions = hardIds.length
      ? await prisma.question.findMany({
          where: { id: { in: hardIds } },
          include: { category: { select: { id: true, name: true } } },
        })
      : [];
    const hardMap = new Map(hardQuestions.map((q) => [q.id, q]));

    const examPassRate =
      totalExamsCount > 0
        ? Number(((passedExamsCount / totalExamsCount) * 100).toFixed(1))
        : 0;

    res.json({
      counts: {
        users: usersCount,
        tests: testsCount,
        questions: questionsCount,
        categories: categoriesCount,
        roadSigns: roadSignsCount,
        examPassRate,
      },
      recentTests,
      hardestQuestions: hardestRaw
        .map((h) => {
          const q = hardMap.get(h.questionId);
          if (!q) return null;
          return {
            questionId: q.id,
            question: q.question,
            category: q.category.name,
            wrongCount: h._sum.wrongCount ?? 0,
          };
        })
        .filter(Boolean),
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.get("/analytics", async (_req, res, next) => {
  try {
    const now = new Date();
    const fourteenDaysAgo = new Date(now.getTime() - 13 * 86400000);
    fourteenDaysAgo.setHours(0, 0, 0, 0);

    const [
      allUsers,
      recentFinishedTests,
      testTypesRaw,
      passedExams,
      failedExams,
      categories,
      answersByCat,
    ] = await Promise.all([
      prisma.user.findMany({
        select: { id: true, createdAt: true, lastLoginAt: true },
      }),
      prisma.test.findMany({
        where: { status: "FINISHED", finishedAt: { gte: fourteenDaysAgo } },
        select: { finishedAt: true, passed: true },
      }),
      prisma.test.groupBy({
        by: ["type"],
        where: { status: "FINISHED" },
        _count: { id: true },
      }),
      prisma.test.count({
        where: { status: "FINISHED", passed: true },
      }),
      prisma.test.count({
        where: { status: "FINISHED", passed: false },
      }),
      prisma.category.findMany({
        orderBy: { id: "asc" },
        select: { id: true, name: true },
      }),
      prisma.testAnswer.findMany({
        select: {
          isCorrect: true,
          question: { select: { categoryId: true } },
        },
      }),
    ]);

    // Build 14-day daily chart series
    const dailyMap = new Map<
      string,
      { date: string; tests: number; users: number }
    >();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 86400000);
      const key = d.toISOString().slice(0, 10);
      dailyMap.set(key, { date: key, tests: 0, users: 0 });
    }

    for (const t of recentFinishedTests) {
      if (!t.finishedAt) continue;
      const key = t.finishedAt.toISOString().slice(0, 10);
      const row = dailyMap.get(key);
      if (row) row.tests += 1;
    }

    let active24h = 0;
    let active7d = 0;
    const ms24h = now.getTime() - 86400000;
    const ms7d = now.getTime() - 7 * 86400000;

    for (const u of allUsers) {
      const createdKey = u.createdAt.toISOString().slice(0, 10);
      const row = dailyMap.get(createdKey);
      if (row) row.users += 1;
      if (u.lastLoginAt.getTime() >= ms24h) active24h += 1;
      if (u.lastLoginAt.getTime() >= ms7d) active7d += 1;
    }

    const catStatsMap = new Map<number, { total: number; correct: number }>();
    for (const a of answersByCat) {
      const cur = catStatsMap.get(a.question.categoryId) || {
        total: 0,
        correct: 0,
      };
      cur.total += 1;
      if (a.isCorrect) cur.correct += 1;
      catStatsMap.set(a.question.categoryId, cur);
    }

    res.json({
      dailyActivity: Array.from(dailyMap.values()),
      userStatus: {
        total: allUsers.length,
        active24h,
        active7d,
        inactive: Math.max(0, allUsers.length - active7d),
      },
      examResults: {
        passed: passedExams,
        failed: failedExams,
      },
      testTypes: testTypesRaw.map((t) => ({
        type: t.type,
        count: t._count.id,
      })),
      categoryAccuracy: categories.map((c) => {
        const s = catStatsMap.get(c.id) || { total: 0, correct: 0 };
        return {
          id: c.id,
          name: c.name,
          totalAnswers: s.total,
          accuracy:
            s.total > 0 ? Number(((s.correct / s.total) * 100).toFixed(1)) : 0,
        };
      }),
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.get("/users/:id", async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: String(req.params.id) },
      include: {
        statistics: true,
        tests: {
          where: { status: "FINISHED" },
          orderBy: { finishedAt: "desc" },
          take: 15,
        },
        badges: true,
      },
    });
    if (!user) {
      throw new AppError("Foydalanuvchi topilmadi.", 404);
    }
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

adminRouter.get("/users", async (req, res, next) => {
  try {
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const where = search
      ? {
          OR: [
            { name: { contains: search } },
            { email: { contains: search } },
            { telegramUsername: { contains: search } },
          ],
        }
      : {};

    const users = await prisma.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        telegramId: true,
        telegramUsername: true,
        authProvider: true,
        avatar: true,
        bio: true,
        city: true,
        xp: true,
        role: true,
        targetCategory: true,
        dailyGoal: true,
        streakDays: true,
        createdAt: true,
        lastLoginAt: true,
        _count: { select: { tests: true } },
      },
    });
    res.json({ users });
  } catch (err) {
    next(err);
  }
});

const roleUpdateSchema = z.object({
  role: z.enum(["USER", "INSTRUCTOR", "ADMIN"]),
});

adminRouter.patch("/users/:id/role", async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const { role } = roleUpdateSchema.parse(req.body);
    if (id === req.user!.id && role !== "ADMIN") {
      throw new AppError("O‘zingizning admin huquqingizni olib tashlay olmaysiz.", 400);
    }

    const updated = await prisma.user.update({
      where: { id },
      data: { role },
      select: { id: true, name: true, email: true, role: true },
    });

    await prisma.adminAuditLog.create({
      data: {
        adminId: req.user!.id,
        adminName: req.user!.name,
        action: "UPDATE_USER_ROLE",
        targetType: "User",
        targetId: id,
        details: `${updated.name} -> ${role}`,
      },
    });

    res.json({ user: updated });
  } catch (err) {
    next(err);
  }
});

adminRouter.get("/questions", async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    const categoryId = req.query.categoryId ? Number(req.query.categoryId) : undefined;
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";

    const where: {
      categoryId?: number;
      question?: { contains: string };
    } = {};
    if (categoryId && Number.isInteger(categoryId)) where.categoryId = categoryId;
    if (search) where.question = { contains: search };

    const [questions, total] = await Promise.all([
      prisma.question.findMany({
        where,
        orderBy: { id: "asc" },
        skip: (page - 1) * limit,
        take: limit,
        include: { category: { select: { id: true, name: true } } },
      }),
      prisma.question.count({ where }),
    ]);

    res.json({
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      questions: questions.map((q) => ({
        id: q.id,
        categoryId: q.categoryId,
        category: q.category,
        question: q.question,
        options: parseOptions(q.optionsJson),
        correctOption: q.correctOption,
        explanation: q.explanation,
        image: q.image,
        sourceReference: q.sourceReference,
      })),
    });
  } catch (err) {
    next(err);
  }
});

const questionPayloadSchema = z.object({
  categoryId: z.number().int().positive(),
  question: z.string().trim().min(5),
  options: z
    .array(
      z.object({
        id: z.enum(["A", "B", "C", "D"]),
        text: z.string().trim().min(1),
      })
    )
    .length(4),
  correctOption: z.enum(["A", "B", "C", "D"]),
  explanation: z.string().trim().min(5),
  image: z.string().nullable().optional(),
  sourceReference: z.string().nullable().optional(),
});

adminRouter.post("/questions", async (req, res, next) => {
  try {
    const data = questionPayloadSchema.parse(req.body);
    const maxRow = await prisma.question.aggregate({ _max: { id: true } });
    const nextId = (maxRow._max.id ?? 1200) + 1;

    const created = await prisma.question.create({
      data: {
        id: nextId,
        categoryId: data.categoryId,
        question: data.question,
        optionsJson: JSON.stringify(data.options),
        correctOption: data.correctOption,
        explanation: data.explanation,
        image: data.image ?? null,
        sourceReference:
          data.sourceReference ?? "O‘zbekiston YHQ (VM 172-son qarori)",
      },
    });
    res.status(201).json({ question: created });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch("/questions/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError("Noto‘g‘ri savol ID.", 400);
    }
    const data = questionPayloadSchema.partial().parse(req.body);
    const updated = await prisma.question.update({
      where: { id },
      data: {
        ...(data.categoryId !== undefined ? { categoryId: data.categoryId } : {}),
        ...(data.question !== undefined ? { question: data.question } : {}),
        ...(data.options !== undefined
          ? { optionsJson: JSON.stringify(data.options) }
          : {}),
        ...(data.correctOption !== undefined
          ? { correctOption: data.correctOption }
          : {}),
        ...(data.explanation !== undefined
          ? { explanation: data.explanation }
          : {}),
        ...(data.image !== undefined ? { image: data.image } : {}),
        ...(data.sourceReference !== undefined
          ? { sourceReference: data.sourceReference }
          : {}),
      },
    });
    res.json({ question: updated });
  } catch (err) {
    next(err);
  }
});

adminRouter.delete("/questions/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError("Noto‘g‘ri savol ID.", 400);
    }
    await prisma.question.delete({ where: { id } });
    res.json({ deleted: true, id });
  } catch (err) {
    next(err);
  }
});

const roadSignSchema = z.object({
  code: z.string().trim().min(1).max(20),
  name: z.string().trim().min(2).max(120),
  groupKey: z.enum([
    "warning",
    "priority",
    "prohibitory",
    "mandatory",
    "information",
    "service",
    "additional",
  ]),
  groupName: z.string().trim().min(2),
  description: z.string().trim().min(5),
  usage: z.string().trim().min(5),
});

adminRouter.post("/road-signs", async (req, res, next) => {
  try {
    const data = roadSignSchema.parse(req.body);
    const created = await prisma.roadSign.create({ data });
    res.status(201).json({ sign: created });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch("/road-signs/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError("Noto‘g‘ri belgi ID.", 400);
    }
    const data = roadSignSchema.partial().parse(req.body);
    const updated = await prisma.roadSign.update({ where: { id }, data });
    res.json({ sign: updated });
  } catch (err) {
    next(err);
  }
});

adminRouter.delete("/road-signs/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError("Noto‘g‘ri belgi ID.", 400);
    }
    await prisma.roadSign.delete({ where: { id } });
    res.json({ deleted: true, id });
  } catch (err) {
    next(err);
  }
});

// =====================================================================
// PAYMENT SETTINGS & ORDERS MANAGEMENT
// =====================================================================
adminRouter.get("/payment-settings", async (_req, res, next) => {
  try {
    const settings = await prisma.paymentSettings.upsert({
      where: { id: 1 },
      update: {},
      create: { id: 1 },
    });
    res.json({ settings });
  } catch (err) {
    next(err);
  }
});

const paymentSettingsSchema = z.object({
  cardNumber: z.string().trim().min(12).max(30).optional(),
  cardHolder: z.string().trim().min(2).max(80).optional(),
  weeklyPrice: z.number().int().min(1000).max(5000000).optional(),
  monthlyPrice: z.number().int().min(1000).max(5000000).optional(),
  quarterlyPrice: z.number().int().min(1000).max(10000000).optional(),
  paymeEnabled: z.boolean().optional(),
  clickEnabled: z.boolean().optional(),
});

adminRouter.patch("/payment-settings", async (req, res, next) => {
  try {
    const data = paymentSettingsSchema.parse(req.body);
    const settings = await prisma.paymentSettings.upsert({
      where: { id: 1 },
      update: data,
      create: { id: 1, ...data },
    });
    res.json({ settings });
  } catch (err) {
    next(err);
  }
});

adminRouter.get("/payment-orders", async (_req, res, next) => {
  try {
    const orders = await prisma.paymentOrder.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        user: { select: { id: true, name: true, email: true, premiumUntil: true } },
      },
    });
    res.json({ orders });
  } catch (err) {
    next(err);
  }
});

adminRouter.post("/payment-orders/:id/approve", async (req, res, next) => {
  try {
    const result = await activateOrderPremium(
      String(req.params.id),
      `admin_${req.user!.id}_${Date.now()}`
    );
    res.json(result);
  } catch (err) {
    next(err);
  }
});

adminRouter.post("/payment-orders/:id/reject", async (req, res, next) => {
  try {
    const updated = await prisma.paymentOrder.update({
      where: { id: String(req.params.id) },
      data: { status: "REJECTED" },
    });
    res.json({ order: updated });
  } catch (err) {
    next(err);
  }
});

adminRouter.get("/support", async (_req, res, next) => {
  try {
    const tickets = await prisma.supportTicket.findMany({
      orderBy: [{ createdAt: "desc" }],
      take: 150,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            telegramUsername: true,
            authProvider: true,
          },
        },
      },
    });
    res.json({ tickets });
  } catch (err) {
    next(err);
  }
});

const supportReplySchema = z.object({
  status: z.enum(["OPEN", "IN_PROGRESS", "RESOLVED"]),
  adminReply: z.string().trim().max(2000).optional(),
});

adminRouter.patch("/support/:id", async (req, res, next) => {
  try {
    const parsed = supportReplySchema.parse(req.body);
    const updated = await prisma.supportTicket.update({
      where: { id: String(req.params.id) },
      data: {
        status: parsed.status,
        ...(parsed.adminReply !== undefined
          ? { adminReply: parsed.adminReply, repliedAt: new Date() }
          : {}),
      },
    });

    if (updated.userId) {
      await pushNotification({
        userId: updated.userId,
        type: "SUPPORT",
        title: `Murojaatingizga javob (${updated.status})`,
        body: updated.adminReply || `«${updated.subject}» holati yangilandi.`,
        link: "/support",
      });
    }

    res.json({ ticket: updated });
  } catch (err) {
    next(err);
  }
});

adminRouter.get("/questions/export", async (_req, res, next) => {
  try {
    const questions = await prisma.question.findMany({
      orderBy: { id: "asc" },
      include: { category: { select: { id: true, name: true } } },
    });
    res.json({
      exportedAt: new Date().toISOString(),
      total: questions.length,
      questions: questions.map((q) => ({
        id: q.id,
        categoryId: q.categoryId,
        categoryName: q.category.name,
        question: q.question,
        options: parseOptions(q.optionsJson),
        correctOption: q.correctOption,
        explanation: q.explanation,
      })),
    });
  } catch (err) {
    next(err);
  }
});

const bulkImportSchema = z.object({
  questions: z
    .array(
      z.object({
        categoryId: z.number().int().positive(),
        question: z.string().trim().min(5),
        options: z
          .array(
            z.object({
              id: z.enum(["A", "B", "C", "D"]),
              text: z.string().trim().min(1),
            })
          )
          .length(4),
        correctOption: z.enum(["A", "B", "C", "D"]),
        explanation: z.string().trim().min(3),
      })
    )
    .min(1)
    .max(200),
});

adminRouter.post("/questions/import", async (req, res, next) => {
  try {
    const { questions } = bulkImportSchema.parse(req.body);
    const maxRow = await prisma.question.findFirst({
      orderBy: { id: "desc" },
      select: { id: true },
    });
    let nextId = (maxRow?.id ?? 1200) + 1;

    await prisma.$transaction(async (tx) => {
      for (const q of questions) {
        await tx.question.create({
          data: {
            id: nextId++,
            categoryId: q.categoryId,
            question: q.question,
            optionsJson: JSON.stringify(q.options),
            correctOption: q.correctOption,
            explanation: q.explanation,
          },
        });
      }
      await tx.adminAuditLog.create({
        data: {
          adminId: req.user!.id,
          adminName: req.user!.name,
          action: "IMPORT_QUESTIONS",
          targetType: "Question",
          details: `${questions.length} ta savol import qilindi`,
        },
      });
    });

    res.status(201).json({ imported: questions.length });
  } catch (err) {
    next(err);
  }
});

adminRouter.get("/audit-logs", async (_req, res, next) => {
  try {
    const logs = await prisma.adminAuditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 60,
    });
    res.json({ logs });
  } catch (err) {
    next(err);
  }
});

adminRouter.get("/announcements", async (_req, res, next) => {
  try {
    const announcements = await prisma.platformAnnouncement.findMany({
      orderBy: { createdAt: "desc" },
      take: 30,
    });
    res.json({ announcements });
  } catch (err) {
    next(err);
  }
});

const announcementSchema = z.object({
  title: z.string().trim().min(3).max(100),
  message: z.string().trim().min(5).max(400),
  tone: z.enum(["INFO", "SUCCESS", "WARNING"]).default("INFO"),
});

adminRouter.post("/announcements", async (req, res, next) => {
  try {
    const parsed = announcementSchema.parse(req.body);
    const created = await prisma.platformAnnouncement.create({
      data: parsed,
    });
    await prisma.adminAuditLog.create({
      data: {
        adminId: req.user!.id,
        adminName: req.user!.name,
        action: "CREATE_ANNOUNCEMENT",
        targetType: "PlatformAnnouncement",
        targetId: created.id,
        details: created.title,
      },
    });
    res.status(201).json({ announcement: created });
  } catch (err) {
    next(err);
  }
});

adminRouter.delete("/announcements/:id", async (req, res, next) => {
  try {
    await prisma.platformAnnouncement.delete({
      where: { id: String(req.params.id) },
    });
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

// ==================== 3D STUDIO CMS: GLB UPLOAD, VEHICLES & MAP PROPS ====================

const UPLOAD_3D_DIR = path.resolve(process.cwd(), "uploads", "3d");
const BUILTIN_MODELS_DIR = path.resolve(process.cwd(), "..", "frontend", "public", "models");

function listDirGlbFiles(baseDir: string, urlPrefix: string, sub = ""): Array<{ name: string; url: string; sizeBytes: number }> {
  const target = sub ? path.join(baseDir, sub) : baseDir;
  if (!fs.existsSync(target)) return [];
  const results: Array<{ name: string; url: string; sizeBytes: number }> = [];
  for (const entry of fs.readdirSync(target, { withFileTypes: true })) {
    const rel = sub ? `${sub}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      results.push(...listDirGlbFiles(baseDir, urlPrefix, rel));
    } else if (entry.name.toLowerCase().endsWith(".glb")) {
      const stat = fs.statSync(path.join(baseDir, rel));
      results.push({ name: rel, url: `${urlPrefix}/${rel}`, sizeBytes: stat.size });
    }
  }
  return results;
}

adminRouter.post(
  "/3d/upload",
  express.raw({ type: "application/octet-stream", limit: "45mb" }),
  async (req, res, next) => {
    try {
      const buf = req.body as Buffer;
      if (!Buffer.isBuffer(buf) || buf.length < 20) {
        throw new AppError("Fayl bo‘sh yoki noto‘g‘ri GLB format.", 400);
      }
      // Verify standard GLB binary magic header: 'glTF' (0x46546C67)
      if (buf.readUInt32LE(0) !== 0x46546c67) {
        throw new AppError("Faqat haqiqiy binary .glb (glTF 2.0) model yuklash mumkin!", 400);
      }

      const rawName = typeof req.query.name === "string" ? req.query.name : "model.glb";
      const kind = req.query.kind === "prop" ? "props" : "cars";
      const baseSlug = path
        .basename(rawName, path.extname(rawName))
        .toLowerCase()
        .replace(/[^a-z0-9-_]+/g, "-")
        .replace(/^-+|-+$/g, "") || "custom-model";
      const fileName = `${baseSlug}-${Date.now().toString(36)}.glb`;
      const targetDir = path.join(UPLOAD_3D_DIR, kind);
      fs.mkdirSync(targetDir, { recursive: true });
      fs.writeFileSync(path.join(targetDir, fileName), buf);

      const url = `/uploads/3d/${kind}/${fileName}`;
      await prisma.adminAuditLog.create({
        data: {
          adminId: req.user!.id,
          adminName: req.user!.name,
          action: "UPLOAD_3D_GLB",
          targetType: "3DAsset",
          details: `${kind}/${fileName} (${Math.round(buf.length / 1024)} KB)`,
        },
      });

      res.status(201).json({ url, fileName, sizeBytes: buf.length });
    } catch (err) {
      next(err);
    }
  }
);

adminRouter.get("/3d/studio", async (_req, res, next) => {
  try {
    const [vehicles, props] = await Promise.all([
      prisma.customDriveVehicle.findMany({ orderBy: { createdAt: "desc" } }),
      prisma.mapPropPlacement.findMany({ orderBy: { createdAt: "desc" } }),
    ]);
    const uploadedFiles = listDirGlbFiles(UPLOAD_3D_DIR, "/uploads/3d");
    const builtinProps = listDirGlbFiles(path.join(BUILTIN_MODELS_DIR, "props"), "/models/props");
    const builtinRoads = listDirGlbFiles(path.join(BUILTIN_MODELS_DIR, "roads"), "/models/roads");
    res.json({
      vehicles,
      props,
      files: {
        uploaded: uploadedFiles,
        builtinNature: [...builtinProps, ...builtinRoads],
      },
    });
  } catch (err) {
    next(err);
  }
});

const customVehicleSchema = z.object({
  name: z.string().trim().min(2).max(60),
  subtitle: z.string().trim().min(2).max(80),
  badge: z.string().trim().min(1).max(30).default("Yangi GLB"),
  description: z.string().trim().min(3).max(260),
  modelUrl: z.string().trim().min(1).max(300),
  priceCoins: z.number().int().min(0).max(50000).default(0),
  isPremium: z.boolean().default(false),
  maxSpeedKmh: z.number().int().min(40).max(240).default(115),
  accelForce: z.number().min(3).max(25).default(10.5),
  maxSteerRad: z.number().min(0.25).max(0.75).default(0.54),
  wheelBase: z.number().min(1.6).max(4.5).default(2.65),
  isElectric: z.boolean().default(false),
  isPolice: z.boolean().default(false),
  accentHex: z.string().trim().min(4).max(16).default("#22d3ee"),
  targetWidth: z.number().min(1.0).max(3.5).default(1.96),
  targetHeight: z.number().min(1.0).max(3.5).default(1.62),
  targetLength: z.number().min(2.2).max(9.0).default(4.35),
  isActive: z.boolean().default(true),
});

adminRouter.post("/3d/vehicles", async (req, res, next) => {
  try {
    const parsed = customVehicleSchema.parse(req.body ?? {});
    const slug = `${parsed.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now().toString(36)}`;
    const vehicle = await prisma.customDriveVehicle.create({
      data: { ...parsed, slug },
    });
    res.status(201).json({ vehicle });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch("/3d/vehicles/:id", async (req, res, next) => {
  try {
    const data = customVehicleSchema.partial().parse(req.body ?? {});
    const vehicle = await prisma.customDriveVehicle.update({
      where: { id: String(req.params.id) },
      data,
    });
    res.json({ vehicle });
  } catch (err) {
    next(err);
  }
});

adminRouter.delete("/3d/vehicles/:id", async (req, res, next) => {
  try {
    await prisma.customDriveVehicle.delete({ where: { id: String(req.params.id) } });
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

const mapPropSchema = z.object({
  mode: z.enum(["avtodrom", "city", "freeroam", "all"]).default("all"),
  category: z.enum(["nature", "building", "sign", "custom"]).default("nature"),
  label: z.string().trim().min(2).max(60),
  modelUrl: z.string().trim().min(1).max(300),
  x: z.number().min(-220).max(220),
  z: z.number().min(-220).max(220),
  y: z.number().min(-10).max(30).default(0),
  rotY: z.number().min(-7).max(7).default(0),
  scale: z.number().min(0.1).max(30).default(1),
  targetHeight: z.number().min(0.5).max(50).default(9),
  isActive: z.boolean().default(true),
});

adminRouter.post("/3d/props", async (req, res, next) => {
  try {
    const parsed = mapPropSchema.parse(req.body ?? {});
    const prop = await prisma.mapPropPlacement.create({ data: parsed });
    res.status(201).json({ prop });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch("/3d/props/:id", async (req, res, next) => {
  try {
    const data = mapPropSchema.partial().parse(req.body ?? {});
    const prop = await prisma.mapPropPlacement.update({
      where: { id: String(req.params.id) },
      data,
    });
    res.json({ prop });
  } catch (err) {
    next(err);
  }
});

adminRouter.delete("/3d/props/:id", async (req, res, next) => {
  try {
    await prisma.mapPropPlacement.delete({ where: { id: String(req.params.id) } });
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});
