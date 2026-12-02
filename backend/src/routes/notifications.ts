import { Router } from "express";
import { optionalAuth, requireAuth } from "../middleware/auth";
import { prisma } from "../prisma/client";

export const notificationsRouter = Router();

notificationsRouter.get("/announcements", optionalAuth, async (_req, res, next) => {
  try {
    const announcements = await prisma.platformAnnouncement.findMany({
      where: { isActive: true },
      orderBy: { createdAt: "desc" },
      take: 3,
    });
    res.json({ announcements });
  } catch (err) {
    next(err);
  }
});

notificationsRouter.get("/", requireAuth, async (req, res, next) => {
  try {
    const [notifications, unreadCount, announcements] = await Promise.all([
      prisma.notification.findMany({
        where: { userId: req.user!.id },
        orderBy: { createdAt: "desc" },
        take: 30,
      }),
      prisma.notification.count({
        where: { userId: req.user!.id, isRead: false },
      }),
      prisma.platformAnnouncement.findMany({
        where: { isActive: true },
        orderBy: { createdAt: "desc" },
        take: 3,
      }),
    ]);
    res.json({ notifications, unreadCount, announcements });
  } catch (err) {
    next(err);
  }
});

notificationsRouter.patch("/read-all", requireAuth, async (req, res, next) => {
  try {
    await prisma.notification.updateMany({
      where: { userId: req.user!.id, isRead: false },
      data: { isRead: true },
    });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

notificationsRouter.patch("/:id/read", requireAuth, async (req, res, next) => {
  try {
    await prisma.notification.updateMany({
      where: { id: String(req.params.id), userId: req.user!.id },
      data: { isRead: true },
    });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});
