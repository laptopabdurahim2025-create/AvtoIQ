import crypto from "crypto";
import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../middleware/auth";
import { AppError } from "../middleware/errorHandler";
import { prisma } from "../prisma/client";
import { pushNotification } from "../services/notify";

export const groupsRouter = Router();

groupsRouter.use(requireAuth);

function generateInviteCode(): string {
  return crypto.randomBytes(3).toString("hex").toUpperCase();
}

const createGroupSchema = z.object({
  name: z.string().trim().min(3, "Guruh nomi kamida 3 ta belgi").max(80),
  description: z.string().trim().max(300).optional(),
  targetCategory: z.enum(["B", "A1", "C"]).optional().default("B"),
});

groupsRouter.post("/", async (req, res, next) => {
  try {
    if (req.user!.role !== "ADMIN" && req.user!.role !== "INSTRUCTOR") {
      throw new AppError(
        "Guruh ochish uchun ADMIN yoki INSTRUCTOR huquqi kerak.",
        403
      );
    }
    const parsed = createGroupSchema.parse(req.body);
    const inviteCode = generateInviteCode();

    const group = await prisma.studyGroup.create({
      data: {
        ownerId: req.user!.id,
        name: parsed.name,
        description: parsed.description || null,
        targetCategory: parsed.targetCategory,
        inviteCode,
      },
    });
    res.status(201).json({ group });
  } catch (err) {
    next(err);
  }
});

const joinSchema = z.object({
  inviteCode: z.string().trim().min(4).max(12),
});

groupsRouter.post("/join", async (req, res, next) => {
  try {
    const { inviteCode } = joinSchema.parse(req.body);
    const group = await prisma.studyGroup.findUnique({
      where: { inviteCode: inviteCode.toUpperCase() },
    });
    if (!group) {
      throw new AppError("Bunday taklif kodli guruh topilmadi.", 404);
    }

    await prisma.groupMember.upsert({
      where: { groupId_userId: { groupId: group.id, userId: req.user!.id } },
      update: {},
      create: { groupId: group.id, userId: req.user!.id },
    });

    if (group.ownerId !== req.user!.id) {
      await pushNotification({
        userId: group.ownerId,
        type: "GROUP",
        title: "Guruhga yangi o‘quvchi qo‘shildi",
        body: `${req.user!.name} «${group.name}» guruhiga qo‘shildi.`,
        link: "/groups",
      });
    }

    res.json({ joined: true, group });
  } catch (err) {
    next(err);
  }
});

groupsRouter.get("/my", async (req, res, next) => {
  try {
    const userId = req.user!.id;
    const [ownedGroups, memberships] = await Promise.all([
      prisma.studyGroup.findMany({
        where: { ownerId: userId },
        orderBy: { createdAt: "desc" },
        include: {
          assignments: { orderBy: { createdAt: "desc" } },
          members: {
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  avatar: true,
                  xp: true,
                  streakDays: true,
                  statistics: true,
                },
              },
            },
          },
        },
      }),
      prisma.groupMember.findMany({
        where: { userId },
        include: {
          group: {
            include: {
              owner: { select: { id: true, name: true } },
              assignments: { orderBy: { createdAt: "desc" } },
              _count: { select: { members: true } },
              members: {
                include: {
                  user: {
                    select: {
                      id: true,
                      name: true,
                      xp: true,
                      streakDays: true,
                      statistics: true,
                    },
                  },
                },
              },
            },
          },
        },
      }),
    ]);

    res.json({
      ownedGroups,
      joinedGroups: memberships.map((m) => m.group),
    });
  } catch (err) {
    next(err);
  }
});

const assignmentSchema = z.object({
  title: z.string().trim().min(3).max(120),
  type: z.enum(["TICKET", "CATEGORY", "EXAM"]).default("TICKET"),
  ticketNumber: z.number().int().min(1).max(60).optional(),
  categoryId: z.number().int().min(1).max(11).optional(),
  dueDate: z.string().optional(),
});

groupsRouter.post("/:groupId/assignments", async (req, res, next) => {
  try {
    const groupId = String(req.params.groupId);
    const group = await prisma.studyGroup.findUnique({
      where: { id: groupId },
      include: { members: { select: { userId: true } } },
    });
    if (!group) {
      throw new AppError("Guruh topilmadi.", 404);
    }
    if (group.ownerId !== req.user!.id && req.user!.role !== "ADMIN") {
      throw new AppError("Topshiriq yaratish faqat guruh o‘qituvchisi uchun.", 403);
    }

    const parsed = assignmentSchema.parse(req.body);
    const assignment = await prisma.groupAssignment.create({
      data: {
        groupId,
        title: parsed.title,
        type: parsed.type,
        ticketNumber: parsed.ticketNumber ?? null,
        categoryId: parsed.categoryId ?? null,
        dueDate: parsed.dueDate ?? null,
      },
    });

    for (const m of group.members) {
      await pushNotification({
        userId: m.userId,
        type: "GROUP",
        title: `Yangi guruh topshirig‘i (${group.name})`,
        body: parsed.title,
        link: "/groups",
      });
    }

    res.status(201).json({ assignment });
  } catch (err) {
    next(err);
  }
});
