import fs from "node:fs";
import path from "node:path";
import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import { env } from "./config/env";
import { errorHandler } from "./middleware/errorHandler";
import { adminRouter } from "./routes/admin";
import { authRouter } from "./routes/auth";
import { bookmarksRouter } from "./routes/bookmarks";
import { categoriesRouter } from "./routes/categories";
import { commentsRouter } from "./routes/comments";
import { drive3dRouter } from "./routes/drive3d";
import { duelsRouter } from "./routes/duels";
import { groupsRouter } from "./routes/groups";
import { healthRouter } from "./routes/health";
import { missionsRouter } from "./routes/missions";
import { notesRouter } from "./routes/notes";
import { notificationsRouter } from "./routes/notifications";
import { paymentsRouter } from "./routes/payments";
import { questionsRouter } from "./routes/questions";
import { roadSignsRouter } from "./routes/roadSigns";
import { srsRouter } from "./routes/srs";
import { statsRouter } from "./routes/stats";
import { supportRouter } from "./routes/support";
import { testsRouter } from "./routes/tests";
import { userRouter } from "./routes/user";

export function createApp() {
  const app = express();
  app.set("trust proxy", 1);

  const allowedOrigins = [
    ...env.frontendUrl.split(",").map((u) => u.trim()).filter(Boolean),
    "http://localhost:5173",
    "http://127.0.0.1:5173",
  ];

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginResourcePolicy: { policy: "cross-origin" },
    })
  );
  app.use(
    cors({
      origin: allowedOrigins,
      credentials: true,
    })
  );
  app.use(express.json({ limit: "1mb" }));
  app.use(cookieParser());
  app.use(
    ["/uploads", "/api/v1/uploads"],
    express.static(path.resolve(__dirname, "..", "uploads"))
  );

  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 500,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Juda ko‘p so‘rov yuborildi. Birozdan so‘ng urinib ko‘ring." },
  });
  app.use("/api/v1", apiLimiter);

  const cwdFrontendDist = path.resolve(process.cwd(), "..", "frontend", "dist");
  const relFrontendDist = path.resolve(__dirname, "..", "..", "frontend", "dist");
  const frontendDistDir = fs.existsSync(path.join(cwdFrontendDist, "index.html"))
    ? cwdFrontendDist
    : relFrontendDist;
  const frontendIndex = path.join(frontendDistDir, "index.html");
  const shouldServeFrontend =
    (env.nodeEnv === "production" || process.env.SERVE_FRONTEND === "true") &&
    fs.existsSync(frontendIndex);

  if (!shouldServeFrontend) {
    app.get("/", (_req, res) => {
      res.json({
        service: "AvtoIQ API",
        status: "ok",
        health: "/api/v1/health",
        frontend: env.frontendUrl,
        message: "API ishlamoqda. Asosiy veb-ilova frontend manzilida ochiladi.",
      });
    });
  }

  app.use("/api/v1/health", healthRouter);
  app.use("/api/v1/stats", statsRouter);
  app.use("/api/v1/auth", authRouter);
  app.use("/api/v1/categories", categoriesRouter);
  app.use("/api/v1/questions", questionsRouter);
  app.use("/api/v1/road-signs", roadSignsRouter);
  app.use("/api/v1/tests", testsRouter);
  app.use("/api/v1/user", userRouter);
  app.use("/api/v1/bookmarks", bookmarksRouter);
  app.use("/api/v1/notes", notesRouter);
  app.use("/api/v1/payments", paymentsRouter);
  app.use("/api/v1/support", supportRouter);
  app.use("/api/v1/duels", duelsRouter);
  app.use("/api/v1/srs", srsRouter);
  app.use("/api/v1/comments", commentsRouter);
  app.use("/api/v1/missions", missionsRouter);
  app.use("/api/v1/groups", groupsRouter);
  app.use("/api/v1/notifications", notificationsRouter);
  app.use("/api/v1/drive3d", drive3dRouter);
  app.use("/api/v1/admin", adminRouter);

  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "API yo‘nalishi topilmadi." });
  });

  if (shouldServeFrontend) {
    app.use(express.static(frontendDistDir));
    app.get("*", (_req, res) => {
      res.sendFile(frontendIndex);
    });
  } else {
    app.use((_req, res) => {
      res.status(404).json({ error: "API yo‘nalishi topilmadi." });
    });
  }

  app.use(errorHandler);

  return app;
}
