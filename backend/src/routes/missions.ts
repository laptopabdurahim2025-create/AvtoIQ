import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../middleware/auth";
import { AppError } from "../middleware/errorHandler";
import { prisma } from "../prisma/client";
import { pushNotification } from "../services/notify";

export const missionsRouter = Router();

missionsRouter.use(requireAuth);

export const MISSIONS_CATALOG = [
  {
    key: "daily_1_test",
    title: "Kunlik imtihon mashqi",
    description: "Bugun kamida 1 ta test yoki bilet yakunlang.",
    target: 1,
    rewardXp: 30,
    rewardCoins: 15,
    period: "DAILY" as const,
  },
  {
    key: "daily_15_correct",
    title: "15 ta aniq zarba",
    description: "Bugungi testlarda kamida 15 ta to‘g‘ri javob toping.",
    target: 15,
    rewardXp: 40,
    rewardCoins: 20,
    period: "DAILY" as const,
  },
  {
    key: "daily_srs_5",
    title: "Xotira mustahkamlash (SRS)",
    description: "Bugun SRS rejasida kamida 5 ta savolni takrorlang.",
    target: 5,
    rewardXp: 35,
    rewardCoins: 15,
    period: "DAILY" as const,
  },
  {
    key: "daily_duel",
    title: "Arena jangchisi",
    description: "Bugun 1v1 Bilim Duellarida kamida 1 ta o‘yin tugating.",
    target: 1,
    rewardXp: 50,
    rewardCoins: 25,
    period: "DAILY" as const,
  },
  {
    key: "exam_pass_18",
    title: "Nazariy imtihon ustasi",
    description: "20 savollik imtihon yoki biletdan 18+ ball bilan o‘ting.",
    target: 1,
    rewardXp: 100,
    rewardCoins: 50,
    period: "WEEKLY" as const,
  },
];

export const SHOP_ITEMS = [
  {
    key: "frame_emerald",
    itemType: "FRAME",
    name: "Zumrad Chiroq Ramkasi",
    description: "Profilingiz atrofiga yashil premium nurlanish beradi.",
    price: 30,
    previewClass: "ring-4 ring-emerald-500 shadow-lg shadow-emerald-500/30",
  },
  {
    key: "frame_gold",
    itemType: "FRAME",
    name: "Oltin Chempion Ramkasi",
    description: "Reyting va duellarda oltin ramkada ajralib turing.",
    price: 75,
    previewClass: "ring-4 ring-amber-400 shadow-lg shadow-amber-400/40",
  },
  {
    key: "frame_neon",
    itemType: "FRAME",
    name: "Kiber Neon Ramkasi",
    description: "Ko‘k-binafsha kiber ramka uslubi.",
    price: 100,
    previewClass: "ring-4 ring-sky-400 shadow-lg shadow-sky-500/40",
  },
  {
    key: "title_pro",
    itemType: "TITLE",
    name: "Unvon: «Temir Nizam»",
    description: "Profilingiz va izohlaringiz yonida maxsus unvon.",
    price: 45,
    previewClass: "bg-brand-600 text-white",
  },
  {
    key: "title_drift",
    itemType: "TITLE",
    name: "Unvon: «Asfalt Ustasi»",
    description: "Yo‘l harakati bilimdoni maxsus nishoni.",
    price: 60,
    previewClass: "bg-amber-500 text-white",
  },
  {
    key: "title_legend",
    itemType: "TITLE",
    name: "Unvon: «YHQ Afsonasi»",
    description: "Eng faol va aniq haydovchilar uchun elita unvon.",
    price: 140,
    previewClass: "bg-violet-600 text-white",
  },
  {
    key: "streak_freeze",
    itemType: "BOOST",
    name: "Bonus: +50 Tajriba (XP)",
    description: "Darajangizni tezroq oshirish uchun +50 XP qo‘shadi.",
    price: 40,
    previewClass: "bg-sky-500 text-white",
  },
];

function getWeekKey(d: Date): string {
  const start = new Date(d.getFullYear(), 0, 1);
  const days = Math.floor((d.getTime() - start.getTime()) / 86400000);
  const week = Math.ceil((days + start.getDay() + 1) / 7);
  return `${d.getFullYear()}-W${String(week).padStart(2, "0")}`;
}

async function computeLiveProgress(userId: string) {
  const now = new Date();
  const startOfDay = new Date(now);
  startOfDay.setHours(0, 0, 0, 0);
  const startOfWeek = new Date(now.getTime() - 7 * 86400000);

  const [todayTests, todaySrs, todayDuels, weekPassed] = await Promise.all([
    prisma.test.findMany({
      where: { userId, status: "FINISHED", finishedAt: { gte: startOfDay } },
      select: { correctAnswers: true },
    }),
    prisma.questionReview.count({
      where: { userId, lastReviewedAt: { gte: startOfDay } },
    }),
    prisma.duelParticipant.count({
      where: { userId, finishedAt: { gte: startOfDay } },
    }),
    prisma.test.count({
      where: {
        userId,
        status: "FINISHED",
        passed: true,
        finishedAt: { gte: startOfWeek },
      },
    }),
  ]);

  const todayCorrect = todayTests.reduce((s, t) => s + t.correctAnswers, 0);

  return new Map<string, number>([
    ["daily_1_test", todayTests.length],
    ["daily_15_correct", todayCorrect],
    ["daily_srs_5", todaySrs],
    ["daily_duel", todayDuels],
    ["exam_pass_18", weekPassed],
  ]);
}

missionsRouter.get("/", async (req, res, next) => {
  try {
    const userId = req.user!.id;
    const now = new Date();
    const todayKey = now.toISOString().slice(0, 10);
    const weekKey = getWeekKey(now);

    const [progressMap, claimedRows, user, inventory] = await Promise.all([
      computeLiveProgress(userId),
      prisma.dailyMissionProgress.findMany({
        where: { userId, dateKey: { in: [todayKey, weekKey] } },
      }),
      prisma.user.findUnique({
        where: { id: userId },
        select: { xp: true, coins: true, equippedFrame: true, equippedTitle: true },
      }),
      prisma.userInventory.findMany({ where: { userId } }),
    ]);

    const missions = MISSIONS_CATALOG.map((m) => {
      const dateKey = m.period === "WEEKLY" ? weekKey : todayKey;
      const cur = Math.min(m.target, progressMap.get(m.key) ?? 0);
      const record = claimedRows.find(
        (r) => r.missionKey === m.key && r.dateKey === dateKey
      );
      return {
        ...m,
        progress: cur,
        completed: cur >= m.target,
        claimed: Boolean(record?.claimed),
      };
    });

    res.json({
      missions,
      wallet: {
        xp: user?.xp ?? 0,
        coins: user?.coins ?? 0,
        equippedFrame: user?.equippedFrame ?? null,
        equippedTitle: user?.equippedTitle ?? null,
      },
      ownedKeys: inventory.map((i) => i.itemKey),
      shopItems: SHOP_ITEMS,
    });
  } catch (err) {
    next(err);
  }
});

const claimSchema = z.object({
  missionKey: z.string().min(1),
});

missionsRouter.post("/claim", async (req, res, next) => {
  try {
    const userId = req.user!.id;
    const { missionKey } = claimSchema.parse(req.body);
    const mission = MISSIONS_CATALOG.find((m) => m.key === missionKey);
    if (!mission) {
      throw new AppError("Missiya topilmadi.", 404);
    }

    const now = new Date();
    const dateKey =
      mission.period === "WEEKLY" ? getWeekKey(now) : now.toISOString().slice(0, 10);

    const progressMap = await computeLiveProgress(userId);
    const current = progressMap.get(mission.key) ?? 0;
    if (current < mission.target) {
      throw new AppError("Missiya hali to‘liq bajarilmagan.", 400);
    }

    const existing = await prisma.dailyMissionProgress.findUnique({
      where: { userId_missionKey_dateKey: { userId, missionKey, dateKey } },
    });
    if (existing?.claimed) {
      throw new AppError("Bu mukofot allaqachon olingan.", 400);
    }

    await prisma.dailyMissionProgress.upsert({
      where: { userId_missionKey_dateKey: { userId, missionKey, dateKey } },
      update: { progress: current, claimed: true },
      create: {
        userId,
        missionKey,
        dateKey,
        progress: current,
        target: mission.target,
        claimed: true,
      },
    });

    const user = await prisma.user.update({
      where: { id: userId },
      data: {
        xp: { increment: mission.rewardXp },
        coins: { increment: mission.rewardCoins },
      },
      select: { xp: true, coins: true },
    });

    await pushNotification({
      userId,
      type: "MISSION",
      title: "Missiya mukofoti olindi!",
      body: `«${mission.title}» uchun +${mission.rewardXp} XP va +${mission.rewardCoins} tanga berildi.`,
      link: "/missions",
    });

    res.json({ claimed: true, xp: user.xp, coins: user.coins });
  } catch (err) {
    next(err);
  }
});

const shopActionSchema = z.object({
  itemKey: z.string().min(1),
});

missionsRouter.post("/shop/buy", async (req, res, next) => {
  try {
    const userId = req.user!.id;
    const { itemKey } = shopActionSchema.parse(req.body);
    const item = SHOP_ITEMS.find((i) => i.key === itemKey);
    if (!item) {
      throw new AppError("Mahsulot topilmadi.", 404);
    }

    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({
        where: { id: userId },
        select: { coins: true, xp: true },
      });
      if (!user || user.coins < item.price) {
        throw new AppError("Tangalar yetarli emas!", 400);
      }

      if (item.itemType !== "BOOST") {
        const owned = await tx.userInventory.findUnique({
          where: { userId_itemKey: { userId, itemKey } },
        });
        if (owned) {
          throw new AppError("Bu bezak sizda allaqachon mavjud.", 400);
        }
        await tx.userInventory.create({
          data: { userId, itemKey, itemType: item.itemType },
        });
      }

      const updatedUser = await tx.user.update({
        where: { id: userId },
        data: {
          coins: { decrement: item.price },
          ...(item.itemType === "BOOST" ? { xp: { increment: 50 } } : {}),
          ...(item.itemType === "FRAME" ? { equippedFrame: item.key } : {}),
          ...(item.itemType === "TITLE" ? { equippedTitle: item.name.replace("Unvon: ", "") } : {}),
        },
        select: { xp: true, coins: true, equippedFrame: true, equippedTitle: true },
      });
      return updatedUser;
    });

    res.json({ purchased: item.key, wallet: result });
  } catch (err) {
    next(err);
  }
});

missionsRouter.post("/shop/equip", async (req, res, next) => {
  try {
    const userId = req.user!.id;
    const { itemKey } = shopActionSchema.parse(req.body);
    const item = SHOP_ITEMS.find((i) => i.key === itemKey);
    if (!item || item.itemType === "BOOST") {
      throw new AppError("Bu elementni taqib bo‘lmaydi.", 400);
    }

    const owned = await prisma.userInventory.findUnique({
      where: { userId_itemKey: { userId, itemKey } },
    });
    if (!owned) {
      throw new AppError("Avval ushbu bezakni sotib oling.", 400);
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data:
        item.itemType === "FRAME"
          ? { equippedFrame: item.key }
          : { equippedTitle: item.name.replace("Unvon: ", "") },
      select: { equippedFrame: true, equippedTitle: true },
    });
    res.json({ wallet: updated });
  } catch (err) {
    next(err);
  }
});
