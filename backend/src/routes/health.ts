import { Router } from "express";
import { prisma } from "../prisma/client";

export const healthRouter = Router();

healthRouter.get("/", async (_req, res, next) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({
      status: "ok",
      service: "AvtoIQ API",
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    next(err);
  }
});
