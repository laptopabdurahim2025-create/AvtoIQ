import crypto from "crypto";
import { Router } from "express";
import { z } from "zod";
import { env } from "../config/env";
import { optionalAuth, requireAuth } from "../middleware/auth";
import { AppError } from "../middleware/errorHandler";
import { prisma } from "../prisma/client";

export const paymentsRouter = Router();

export async function activateOrderPremium(
  orderId: string,
  externalTransId?: string
) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.paymentOrder.findUnique({ where: { id: orderId } });
    if (!order) {
      throw new AppError("Buyurtma topilmadi.", 404);
    }
    if (order.status === "PAID") {
      const u = await tx.user.findUnique({
        where: { id: order.userId },
        select: { premiumUntil: true },
      });
      return { order, premiumUntil: u?.premiumUntil ?? null, alreadyPaid: true };
    }

    const user = await tx.user.findUnique({
      where: { id: order.userId },
      select: { premiumUntil: true },
    });

    const baseDate =
      user?.premiumUntil && user.premiumUntil > new Date()
        ? user.premiumUntil
        : new Date();
    const nextPremiumUntil = new Date(
      baseDate.getTime() + order.durationDays * 24 * 60 * 60 * 1000
    );

    const updatedOrder = await tx.paymentOrder.update({
      where: { id: order.id },
      data: {
        status: "PAID",
        paidAt: new Date(),
        ...(externalTransId ? { externalTransId } : {}),
      },
    });

    await tx.user.update({
      where: { id: order.userId },
      data: { premiumUntil: nextPremiumUntil },
    });

    return { order: updatedOrder, premiumUntil: nextPremiumUntil, alreadyPaid: false };
  });
}

async function getSettings() {
  return prisma.paymentSettings.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1 },
  });
}

paymentsRouter.get("/plans", optionalAuth, async (req, res, next) => {
  try {
    const settings = await getSettings();
    let userPremiumUntil: Date | null = null;
    if (req.user) {
      const u = await prisma.user.findUnique({
        where: { id: req.user.id },
        select: { premiumUntil: true },
      });
      userPremiumUntil = u?.premiumUntil ?? null;
    }

    res.json({
      settings: {
        cardNumber: settings.cardNumber,
        cardHolder: settings.cardHolder,
        paymeConfigured: Boolean(env.paymeMerchantId && env.paymeSecretKey),
        clickConfigured: Boolean(env.clickServiceId && env.clickSecretKey),
        paymeEnabled: settings.paymeEnabled,
        clickEnabled: settings.clickEnabled,
      },
      plans: [
        {
          key: "WEEKLY",
          name: "Haftalik PRO",
          durationDays: 7,
          price: settings.weeklyPrice,
          marketPrice: 15000,
        },
        {
          key: "MONTHLY",
          name: "Oylik PRO",
          durationDays: 30,
          price: settings.monthlyPrice,
          marketPrice: 35000,
          popular: true,
        },
        {
          key: "QUARTERLY",
          name: "3 Oylik PRO",
          durationDays: 90,
          price: settings.quarterlyPrice,
          marketPrice: 83000,
        },
      ],
      premiumUntil: userPremiumUntil,
      isPremium: Boolean(userPremiumUntil && userPremiumUntil > new Date()),
    });
  } catch (err) {
    next(err);
  }
});

const createOrderSchema = z.object({
  planKey: z.enum(["WEEKLY", "MONTHLY", "QUARTERLY"]),
  provider: z.enum(["PAYME", "CLICK", "P2P_CARD"]),
  receiptNote: z.string().trim().max(200).optional(),
});

paymentsRouter.post("/orders", requireAuth, async (req, res, next) => {
  try {
    const { planKey, provider, receiptNote } = createOrderSchema.parse(req.body);
    const settings = await getSettings();

    const planMap = {
      WEEKLY: { durationDays: 7, baseAmount: settings.weeklyPrice },
      MONTHLY: { durationDays: 30, baseAmount: settings.monthlyPrice },
      QUARTERLY: { durationDays: 90, baseAmount: settings.quarterlyPrice },
    }[planKey];

    // Assign a unique exact amount (+1..99 so'm) for P2P_CARD so SMS/Bank webhook can match the exact order automatically
    let uniqueAmount = planMap.baseAmount;
    if (provider === "P2P_CARD") {
      for (let attempt = 0; attempt < 15; attempt++) {
        const candidate = planMap.baseAmount + crypto.randomInt(1, 100);
        const conflict = await prisma.paymentOrder.findFirst({
          where: { uniqueAmount: candidate, status: "PENDING" },
        });
        if (!conflict) {
          uniqueAmount = candidate;
          break;
        }
      }
    }

    const order = await prisma.paymentOrder.create({
      data: {
        userId: req.user!.id,
        planKey,
        durationDays: planMap.durationDays,
        baseAmount: planMap.baseAmount,
        uniqueAmount,
        provider,
        status: "PENDING",
        receiptNote: receiptNote ?? null,
      },
    });

    let checkoutUrl: string | null = null;
    if (provider === "PAYME" && env.paymeMerchantId) {
      const amountTiyin = uniqueAmount * 100;
      const encoded = Buffer.from(
        `m=${env.paymeMerchantId};ac.order_id=${order.id};a=${amountTiyin}`
      ).toString("base64");
      checkoutUrl = `https://checkout.paycom.uz/${encoded}`;
    } else if (
      provider === "CLICK" &&
      env.clickMerchantId &&
      env.clickServiceId
    ) {
      checkoutUrl = `https://my.click.uz/services/pay?service_id=${encodeURIComponent(
        env.clickServiceId
      )}&merchant_id=${encodeURIComponent(
        env.clickMerchantId
      )}&amount=${uniqueAmount}&transaction_param=${encodeURIComponent(order.id)}`;
    }

    res.status(201).json({
      order,
      checkoutUrl,
      cardNumber: settings.cardNumber,
      cardHolder: settings.cardHolder,
    });
  } catch (err) {
    next(err);
  }
});

paymentsRouter.get("/orders/my", requireAuth, async (req, res, next) => {
  try {
    const orders = await prisma.paymentOrder.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: "desc" },
      take: 20,
    });
    res.json({ orders });
  } catch (err) {
    next(err);
  }
});

paymentsRouter.get("/orders/:id/status", requireAuth, async (req, res, next) => {
  try {
    const order = await prisma.paymentOrder.findUnique({
      where: { id: String(req.params.id) },
    });
    if (!order || order.userId !== req.user!.id) {
      throw new AppError("Buyurtma topilmadi.", 404);
    }
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: { premiumUntil: true },
    });
    res.json({
      id: order.id,
      status: order.status,
      paidAt: order.paidAt,
      premiumUntil: user?.premiumUntil ?? null,
    });
  } catch (err) {
    next(err);
  }
});

const submitReceiptSchema = z.object({
  receiptNote: z.string().trim().min(3).max(200),
});

paymentsRouter.post("/orders/:id/receipt", requireAuth, async (req, res, next) => {
  try {
    const { receiptNote } = submitReceiptSchema.parse(req.body);
    const order = await prisma.paymentOrder.findUnique({
      where: { id: String(req.params.id) },
    });
    if (!order || order.userId !== req.user!.id) {
      throw new AppError("Buyurtma topilmadi.", 404);
    }
    const updated = await prisma.paymentOrder.update({
      where: { id: order.id },
      data: { receiptNote },
    });
    res.json({ order: updated });
  } catch (err) {
    next(err);
  }
});

// =====================================================================
// PAYME JSON-RPC 2.0 WEBHOOK (Automatic Uzcard/Humo Merchant Activation)
// =====================================================================
paymentsRouter.post("/payme", async (req, res) => {
  const id = req.body?.id ?? null;
  try {
    if (!env.paymeSecretKey) {
      res.status(503).json({
        error: { code: -32504, message: "Payme sozlanmagan" },
        id,
      });
      return;
    }

    const authHeader = req.headers.authorization || "";
    if (!authHeader.startsWith("Basic ")) {
      res.json({ error: { code: -32504, message: "Unauthorized" }, id });
      return;
    }

    const decoded = Buffer.from(authHeader.slice(6), "base64").toString("utf-8");
    const [, password] = decoded.split(":");
    if (password !== env.paymeSecretKey) {
      res.json({ error: { code: -32504, message: "Invalid credentials" }, id });
      return;
    }

    const { method, params } = req.body;
    const orderId = params?.account?.order_id as string | undefined;

    if (method === "CheckPerformTransaction") {
      if (!orderId) {
        res.json({ error: { code: -31050, message: "Order not found" }, id });
        return;
      }
      const order = await prisma.paymentOrder.findUnique({ where: { id: orderId } });
      if (!order || order.status === "REJECTED") {
        res.json({ error: { code: -31050, message: "Order not found" }, id });
        return;
      }
      if (order.uniqueAmount * 100 !== Number(params?.amount)) {
        res.json({ error: { code: -31001, message: "Incorrect amount" }, id });
        return;
      }
      res.json({ result: { allow: true }, id });
      return;
    }

    if (method === "CreateTransaction") {
      const order = orderId
        ? await prisma.paymentOrder.findUnique({ where: { id: orderId } })
        : null;
      if (!order) {
        res.json({ error: { code: -31050, message: "Order not found" }, id });
        return;
      }
      const paymeTransId = String(params?.id || "");
      await prisma.paymentOrder.update({
        where: { id: order.id },
        data: { externalTransId: paymeTransId },
      });
      res.json({
        result: {
          create_time: Date.now(),
          transaction: order.id,
          state: 1,
        },
        id,
      });
      return;
    }

    if (method === "PerformTransaction") {
      const paymeTransId = String(params?.id || "");
      const order = await prisma.paymentOrder.findFirst({
        where: { externalTransId: paymeTransId },
      });
      if (!order) {
        res.json({ error: { code: -31003, message: "Transaction not found" }, id });
        return;
      }
      await activateOrderPremium(order.id, paymeTransId);
      res.json({
        result: {
          transaction: order.id,
          perform_time: Date.now(),
          state: 2,
        },
        id,
      });
      return;
    }

    if (method === "CancelTransaction") {
      const paymeTransId = String(params?.id || "");
      const order = await prisma.paymentOrder.findFirst({
        where: { externalTransId: paymeTransId },
      });
      if (order && order.status === "PENDING") {
        await prisma.paymentOrder.update({
          where: { id: order.id },
          data: { status: "REJECTED" },
        });
      }
      res.json({
        result: {
          transaction: order?.id || paymeTransId,
          cancel_time: Date.now(),
          state: -1,
        },
        id,
      });
      return;
    }

    res.json({ error: { code: -32601, message: "Method not found" }, id });
  } catch (err) {
    res.json({
      error: {
        code: -31008,
        message: err instanceof Error ? err.message : "Server error",
      },
      id,
    });
  }
});

// =====================================================================
// CLICK WEBHOOKS (Prepare / Complete with MD5 signature verification)
// =====================================================================
paymentsRouter.post("/click/prepare", async (req, res) => {
  if (!env.clickSecretKey) {
    res.status(503).json({ error: -9, error_note: "Click not configured" });
    return;
  }
  const {
    click_trans_id,
    service_id,
    merchant_trans_id,
    amount,
    action,
    sign_time,
    sign_string,
  } = req.body;

  const expected = crypto
    .createHash("md5")
    .update(
      `${click_trans_id}${service_id}${env.clickSecretKey}${merchant_trans_id}${amount}${action}${sign_time}`
    )
    .digest("hex");

  if (expected !== sign_string) {
    res.json({ error: -1, error_note: "Invalid signature" });
    return;
  }

  const order = await prisma.paymentOrder.findUnique({
    where: { id: String(merchant_trans_id) },
  });
  if (!order) {
    res.json({ error: -5, error_note: "Order does not exist" });
    return;
  }
  if (Number(amount) !== order.uniqueAmount) {
    res.json({ error: -2, error_note: "Incorrect parameter amount" });
    return;
  }

  res.json({
    click_trans_id,
    merchant_trans_id,
    merchant_prepare_id: order.id,
    error: 0,
    error_note: "Success",
  });
});

paymentsRouter.post("/click/complete", async (req, res) => {
  if (!env.clickSecretKey) {
    res.status(503).json({ error: -9, error_note: "Click not configured" });
    return;
  }
  const {
    click_trans_id,
    service_id,
    merchant_trans_id,
    merchant_prepare_id,
    amount,
    action,
    error,
    sign_time,
    sign_string,
  } = req.body;

  const expected = crypto
    .createHash("md5")
    .update(
      `${click_trans_id}${service_id}${env.clickSecretKey}${merchant_trans_id}${merchant_prepare_id}${amount}${action}${sign_time}`
    )
    .digest("hex");

  if (expected !== sign_string) {
    res.json({ error: -1, error_note: "Invalid signature" });
    return;
  }

  const order = await prisma.paymentOrder.findUnique({
    where: { id: String(merchant_trans_id) },
  });
  if (!order) {
    res.json({ error: -5, error_note: "Order does not exist" });
    return;
  }
  if (Number(error) < 0) {
    await prisma.paymentOrder.update({
      where: { id: order.id },
      data: { status: "REJECTED" },
    });
    res.json({ error: -6, error_note: "Transaction failed" });
    return;
  }

  await activateOrderPremium(order.id, `click_${click_trans_id}`);

  res.json({
    click_trans_id,
    merchant_trans_id,
    merchant_confirm_id: order.id,
    error: 0,
    error_note: "Success",
  });
});

// =====================================================================
// BANK SMS FORWARDER WEBHOOK (Automatic P2P Unique-Amount Matcher)
// =====================================================================
const smsWebhookSchema = z.object({
  text: z.string().min(3).max(500).optional(),
  amount: z.number().int().positive().optional(),
  transId: z.string().trim().max(100).optional(),
});

paymentsRouter.post("/sms-webhook", async (req, res, next) => {
  try {
    const secret = req.headers["x-webhook-secret"];
    if (!env.smsWebhookSecret || secret !== env.smsWebhookSecret) {
      throw new AppError("Webhook maxfiy kaliti noto‘g‘ri.", 401);
    }

    const body = smsWebhookSchema.parse(req.body);
    let detectedAmount = body.amount ?? 0;

    if (!detectedAmount && body.text) {
      // Extract numeric amount like "24 917" or "24917" or "24,917" followed by UZS/so'm/sum
      const normalized = body.text.replace(/[\s,]/g, "");
      const match = normalized.match(/(\d{4,7})(?:uzs|so['’`]?m|sum)/i) || normalized.match(/\+(\d{4,7})/);
      if (match) {
        detectedAmount = Number(match[1]);
      }
    }

    if (!detectedAmount) {
      throw new AppError("To‘lov summasi aniqlanmadi.", 400);
    }

    const pendingOrder = await prisma.paymentOrder.findFirst({
      where: {
        provider: "P2P_CARD",
        status: "PENDING",
        uniqueAmount: detectedAmount,
      },
      orderBy: { createdAt: "desc" },
    });

    if (!pendingOrder) {
      res.status(404).json({
        matched: false,
        message: "Ushbu aniq summaga mos kutilayotgan buyurtma topilmadi.",
      });
      return;
    }

    const result = await activateOrderPremium(
      pendingOrder.id,
      body.transId || `sms_${Date.now()}`
    );

    res.json({
      matched: true,
      orderId: result.order.id,
      userId: result.order.userId,
      premiumUntil: result.premiumUntil,
    });
  } catch (err) {
    next(err);
  }
});
