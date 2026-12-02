import { Router } from "express";
import { AppError } from "../middleware/errorHandler";
import { prisma } from "../prisma/client";

export const roadSignsRouter = Router();

const ROAD_SIGN_GROUPS = [
  { key: "warning", name: "Ogohlantiruvchi belgilar" },
  { key: "priority", name: "Imtiyoz belgilari" },
  { key: "prohibitory", name: "Taqiqlovchi belgilar" },
  { key: "mandatory", name: "Buyuruvchi belgilar" },
  { key: "information", name: "Axborot-ko‘rsatkich belgilari" },
  { key: "service", name: "Servis belgilari" },
  { key: "additional", name: "Qo‘shimcha axborot belgilari" },
];

roadSignsRouter.get("/groups", async (_req, res, next) => {
  try {
    const counts = await prisma.roadSign.groupBy({
      by: ["groupKey"],
      _count: { id: true },
    });
    const countMap = new Map(counts.map((c) => [c.groupKey, c._count.id]));

    res.json({
      groups: ROAD_SIGN_GROUPS.map((g) => ({
        ...g,
        count: countMap.get(g.key) || 0,
      })),
    });
  } catch (err) {
    next(err);
  }
});

roadSignsRouter.get("/", async (req, res, next) => {
  try {
    const group = typeof req.query.group === "string" ? req.query.group.trim() : "";
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";

    const where: {
      groupKey?: string;
      OR?: Array<{ name?: { contains: string }; code?: { contains: string }; description?: { contains: string } }>;
    } = {};

    if (group && group !== "all") {
      where.groupKey = group;
    }

    if (search) {
      where.OR = [
        { name: { contains: search } },
        { code: { contains: search } },
        { description: { contains: search } },
      ];
    }

    const signs = await prisma.roadSign.findMany({
      where,
      orderBy: { code: "asc" },
    });

    res.json({
      total: signs.length,
      signs,
    });
  } catch (err) {
    next(err);
  }
});

roadSignsRouter.get("/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError("Noto‘g‘ri yo‘l belgisi ID.", 400);
    }

    const sign = await prisma.roadSign.findUnique({ where: { id } });
    if (!sign) {
      throw new AppError("Yo‘l belgisi topilmadi.", 404);
    }

    res.json(sign);
  } catch (err) {
    next(err);
  }
});
