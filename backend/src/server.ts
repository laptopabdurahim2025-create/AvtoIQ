import { createApp } from "./app";
import { env } from "./config/env";
import { prisma } from "./prisma/client";
import { seedDatabase } from "./prisma/seed";

async function bootstrap() {
  const count = await prisma.question.count();
  if (count === 0) {
    console.log("[BOOT] Ma’lumotlar bazasi bo‘sh, Baza JSON fayllari import qilinmoqda...");
    await seedDatabase();
  }

  const app = createApp();
  app.listen(env.port, env.host, () => {
    console.log(`[SERVER] AvtoIQ API http://${env.host}:${env.port} da ishga tushdi.`);
  });
}

bootstrap().catch((err) => {
  console.error("[BOOT ERROR]", err);
  process.exit(1);
});
