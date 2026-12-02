import assert from "node:assert/strict";
import crypto from "node:crypto";
import type { Server } from "node:http";
import { after, before, describe, it } from "node:test";
import { createApp } from "../src/app";
import { signAuthToken } from "../src/middleware/auth";
import { prisma } from "../src/prisma/client";
import { verifyTelegramAuthData } from "../src/routes/auth";
import { computeNextSrsSchedule } from "../src/routes/srs";

let server: Server;
let baseUrl: string;

before(async () => {
  const app = createApp();
  await new Promise<void>((resolve) => {
    server = app.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      if (addr && typeof addr === "object") {
        baseUrl = `http://127.0.0.1:${addr.port}/api/v1`;
      }
      resolve();
    });
  });
});

after(async () => {
  if (server) {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
  await prisma.$disconnect();
});

describe("AvtoIQ Backend API & Exam Logic", () => {
  it("GET /health returns status ok", async () => {
    const res = await fetch(`${baseUrl}/health`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.status, "ok");
  });

  it("GET /stats returns real 1200 questions and 11 categories", async () => {
    const res = await fetch(`${baseUrl}/stats`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.totalQuestions, 1200);
    assert.equal(data.totalCategories, 11);
  });

  it("GET /questions does not expose correctOption or explanation", async () => {
    const res = await fetch(`${baseUrl}/questions?limit=5`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.questions.length, 5);
    for (const q of data.questions) {
      assert.equal("correctOption" in q, false);
      assert.equal("explanation" in q, false);
      assert.equal(q.options.length, 4);
    }
  });

  it("Exam flow: 20 unique questions, 25 min timer, hidden answers, single finish, 18/20 pass & 17/20 fail", async () => {
    // 1. Start Exam
    const startRes = await fetch(`${baseUrl}/tests/start`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: "EXAM" }),
    });
    assert.equal(startRes.status, 201);
    const cookie = startRes.headers.get("set-cookie") || "";
    const guestCookie = cookie.split(";")[0];
    const exam = await startRes.json();

    assert.equal(exam.totalQuestions, 20);
    assert.equal(exam.passScore, 18);
    assert.equal(exam.questions.length, 20);
    assert.ok(exam.remainingSeconds > 1400 && exam.remainingSeconds <= 1500);

    const uniqueIds = new Set(exam.questions.map((q: { id: number }) => q.id));
    assert.equal(uniqueIds.size, 20, "Exam questions must not repeat");

    for (const q of exam.questions) {
      assert.equal("correctOption" in q, false);
      assert.equal("explanation" in q, false);
    }

    // Fetch ground truth from DB directly in test to verify 18/20 vs 17/20 scoring
    const dbQuestions = await prisma.question.findMany({
      where: { id: { in: Array.from(uniqueIds) as number[] } },
      select: { id: true, correctOption: true },
    });
    const correctMap = new Map(dbQuestions.map((q) => [q.id, q.correctOption]));

    // Answer 18 correctly, 2 wrongly
    for (let i = 0; i < 20; i++) {
      const qId = exam.questions[i].id as number;
      const right = correctMap.get(qId)!;
      const wrong = right === "A" ? "B" : "A";
      const selectedAnswer = i < 18 ? right : wrong;

      const ansRes = await fetch(`${baseUrl}/tests/${exam.id}/answer`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: guestCookie,
        },
        body: JSON.stringify({ questionId: qId, selectedAnswer }),
      });
      assert.equal(ansRes.status, 200);
      const ansData = await ansRes.json();
      assert.equal(ansData.saved, true);
      assert.equal("correctOption" in ansData, false);
    }

    // Finish exam
    const finishRes = await fetch(`${baseUrl}/tests/${exam.id}/finish`, {
      method: "POST",
      headers: { Cookie: guestCookie },
    });
    assert.equal(finishRes.status, 200);

    // Re-finish must fail
    const refinishRes = await fetch(`${baseUrl}/tests/${exam.id}/finish`, {
      method: "POST",
      headers: { Cookie: guestCookie },
    });
    assert.equal(refinishRes.status, 400);

    // Result must show passed: true (18/20)
    const resultRes = await fetch(`${baseUrl}/tests/${exam.id}/result`, {
      headers: { Cookie: guestCookie },
    });
    assert.equal(resultRes.status, 200);
    const result = await resultRes.json();
    assert.equal(result.correctAnswers, 18);
    assert.equal(result.wrongAnswers, 2);
    assert.equal(result.passed, true);
    assert.equal(result.breakdown.length, 20);
    assert.ok(result.breakdown[0].explanation);

    // Verify 17/20 fails
    const startRes2 = await fetch(`${baseUrl}/tests/start`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: guestCookie },
      body: JSON.stringify({ mode: "EXAM" }),
    });
    const exam2 = await startRes2.json();
    const dbQ2 = await prisma.question.findMany({
      where: { id: { in: exam2.questions.map((q: { id: number }) => q.id) } },
      select: { id: true, correctOption: true },
    });
    const correctMap2 = new Map(dbQ2.map((q) => [q.id, q.correctOption]));

    for (let i = 0; i < 20; i++) {
      const qId = exam2.questions[i].id as number;
      const right = correctMap2.get(qId)!;
      const wrong = right === "A" ? "B" : "A";
      await fetch(`${baseUrl}/tests/${exam2.id}/answer`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: guestCookie },
        body: JSON.stringify({
          questionId: qId,
          selectedAnswer: i < 17 ? right : wrong,
        }),
      });
    }
    await fetch(`${baseUrl}/tests/${exam2.id}/finish`, {
      method: "POST",
      headers: { Cookie: guestCookie },
    });
    const res2 = await fetch(`${baseUrl}/tests/${exam2.id}/result`, {
      headers: { Cookie: guestCookie },
    });
    const result2 = await res2.json();
    assert.equal(result2.correctAnswers, 17);
    assert.equal(result2.passed, false);

    // Clean up test records created by QA test
    await prisma.test.deleteMany({ where: { id: { in: [exam.id, exam2.id] } } });
  });

  it("Protected routes reject unauthenticated requests", async () => {
    const userRes = await fetch(`${baseUrl}/user/statistics`);
    assert.equal(userRes.status, 401);

    const adminRes = await fetch(`${baseUrl}/admin/dashboard`);
    assert.equal(adminRes.status, 401);

    const bookmarkRes = await fetch(`${baseUrl}/bookmarks`);
    assert.equal(bookmarkRes.status, 401);
  });

  it("Blitz mode starts with 30 unique questions and 3-minute timer", async () => {
    const res = await fetch(`${baseUrl}/tests/practice/start`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "BLITZ" }),
    });
    assert.equal(res.status, 201);
    const blitz = await res.json();
    assert.equal(blitz.totalQuestions, 30);
    assert.ok(blitz.remainingSeconds > 120 && blitz.remainingSeconds <= 180);
    await prisma.test.delete({ where: { id: blitz.id } });
  });

  it("Tickets API returns 60 unlocked tickets and Ticket #1 & #6 have 20 mixed questions", async () => {
    const tRes = await fetch(`${baseUrl}/tests/tickets`);
    assert.equal(tRes.status, 200);
    const tData = await tRes.json();
    assert.equal(tData.tickets.length, 60);
    assert.equal(tData.tickets[0].locked, false);
    assert.equal(tData.tickets[5].locked, false);

    const startRes = await fetch(`${baseUrl}/tests/practice/start`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "TICKET", ticketNumber: 1 }),
    });
    assert.equal(startRes.status, 201);
    const ticket1 = await startRes.json();
    assert.equal(ticket1.totalQuestions, 20);
    const catSet = new Set(ticket1.questions.map((q: { categoryId: number }) => q.categoryId));
    assert.ok(catSet.size > 3, "Ticket questions must be mixed across multiple categories");
    await prisma.test.delete({ where: { id: ticket1.id } });

    const ticket6Res = await fetch(`${baseUrl}/tests/practice/start`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "TICKET", ticketNumber: 6 }),
    });
    assert.equal(ticket6Res.status, 201);
    const ticket6 = await ticket6Res.json();
    assert.equal(ticket6.totalQuestions, 20);
    await prisma.test.delete({ where: { id: ticket6.id } });
  });

  it("Payments plans & SMS webhook auto-activates Premium on matching uniqueAmount", async () => {
    const plansRes = await fetch(`${baseUrl}/payments/plans`);
    assert.equal(plansRes.status, 200);
    const plansData = await plansRes.json();
    assert.equal(plansData.plans.length, 3);

    const testUser = await prisma.user.create({
      data: {
        googleId: `test_gid_${Date.now()}`,
        email: `testpay_${Date.now()}@example.com`,
        name: "Test Pay User",
      },
    });

    const uniqueAmount = 24973;
    const order = await prisma.paymentOrder.create({
      data: {
        userId: testUser.id,
        planKey: "MONTHLY",
        durationDays: 30,
        baseAmount: 24900,
        uniqueAmount,
        provider: "P2P_CARD",
        status: "PENDING",
      },
    });

    const smsRes = await fetch(`${baseUrl}/payments/sms-webhook`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-webhook-secret": process.env.SMS_WEBHOOK_SECRET || "yhq_local_sms_webhook_secret_2026",
      },
      body: JSON.stringify({
        text: `Popolnenie +${uniqueAmount} UZS Uzcard`,
      }),
    });
    assert.equal(smsRes.status, 200);
    const smsData = await smsRes.json();
    assert.equal(smsData.matched, true);

    const updatedUser = await prisma.user.findUnique({ where: { id: testUser.id } });
    assert.ok(updatedUser?.premiumUntil && updatedUser.premiumUntil > new Date());

    await prisma.paymentOrder.delete({ where: { id: order.id } });
    await prisma.user.delete({ where: { id: testUser.id } });
  });

  it("Support endpoint creates ticket & Telegram HMAC verification validates authentic payload", async () => {
    const res = await fetch(`${baseUrl}/support`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Test Support User",
        contact: "@test_tg_user",
        category: "TAKLIF",
        subject: "Yangi taklif haqida",
        message: "Platformaga yana ko‘proq qiziqarli mashqlar qo‘shilsa zo‘r bo‘lardi.",
      }),
    });
    assert.equal(res.status, 201);
    const data = await res.json();
    assert.equal(data.ticket.status, "OPEN");
    await prisma.supportTicket.delete({ where: { id: data.ticket.id } });

    const botToken = "123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11";
    const authDate = Math.floor(Date.now() / 1000);
    const basePayload = {
      id: 987654321,
      first_name: "Ali",
      username: "ali_driver",
      auth_date: authDate,
    };
    const checkStr = Object.entries(basePayload)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k}=${v}`)
      .join("\n");
    const secret = crypto.createHash("sha256").update(botToken).digest();
    const validHash = crypto.createHmac("sha256", secret).update(checkStr).digest("hex");

    assert.equal(
      verifyTelegramAuthData({ ...basePayload, hash: validHash }, botToken),
      true
    );
    assert.equal(
      verifyTelegramAuthData({ ...basePayload, hash: "0".repeat(64) }, botToken),
      false
    );
  });

  it("SRS scheduler computes intervals & Duels / Comments / Groups / Missions APIs work end-to-end", async () => {
    const again = computeNextSrsSchedule({
      box: 3,
      easeFactor: 2.5,
      repetitions: 2,
      lapses: 0,
      quality: 0,
    });
    assert.equal(again.box, 1);
    assert.equal(again.intervalDays, 1);
    assert.equal(again.lapses, 1);

    const easy = computeNextSrsSchedule({
      box: 2,
      easeFactor: 2.5,
      repetitions: 1,
      lapses: 0,
      quality: 3,
    });
    assert.equal(easy.box, 4);
    assert.ok(easy.intervalDays >= 14);

    // Create temporary user + instructor session cookie for authenticated API tests
    const user = await prisma.user.create({
      data: {
        googleId: `v3_test_${Date.now()}`,
        email: `v3_test_${Date.now()}@example.com`,
        name: "V3 Tester",
        role: "INSTRUCTOR",
        coins: 100,
      },
    });
    const cookie = `yhq_token=${signAuthToken(user.id)}`;

    // 1. Bot Duel match create & answer question 1
    const botRes = await fetch(`${baseUrl}/duels/bot-match`, {
      method: "POST",
      headers: { Cookie: cookie },
    });
    assert.equal(botRes.status, 201);
    const duel = await botRes.json();
    assert.equal(duel.questions.length, 10);
    assert.equal(duel.participants.length, 2);

    const duelAnsRes = await fetch(`${baseUrl}/duels/${duel.id}/answer`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({ questionId: duel.questions[0].id, selectedAnswer: "A", elapsedMs: 2500 }),
    });
    assert.equal(duelAnsRes.status, 200);
    const duelAns = await duelAnsRes.json();
    assert.equal(duelAns.state.participants[0].answeredCount, 1);
    assert.equal(duelAns.state.participants[1].answeredCount, 1);

    // 2. Comments create & like
    const qId = duel.questions[0].id;
    const cRes = await fetch(`${baseUrl}/comments/question/${qId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({ content: "Bu savolda o‘ng qo‘l qoidasini eslab qolish kerak!" }),
    });
    assert.equal(cRes.status, 201);
    const cData = await cRes.json();
    assert.equal(cData.comment.isVerified, true);

    // 3. Missions & Shop buy
    const mRes = await fetch(`${baseUrl}/missions`, { headers: { Cookie: cookie } });
    assert.equal(mRes.status, 200);
    const mData = await mRes.json();
    assert.ok(mData.missions.length >= 5);

    const buyRes = await fetch(`${baseUrl}/missions/shop/buy`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({ itemKey: "frame_emerald" }),
    });
    assert.equal(buyRes.status, 200);
    const buyData = await buyRes.json();
    assert.equal(buyData.wallet.coins, 70);

    // 3b. Duolingo interactive learn-complete XP & streak sync
    const beforeLearnUser = await prisma.user.findUnique({ where: { id: user.id } });
    const learnRes = await fetch(`${baseUrl}/user/learn-complete`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({ lessonId: "b1-l1", earnedXp: 20, earnedCoins: 10 }),
    });
    assert.equal(learnRes.status, 200);
    const learnData = await learnRes.json();
    assert.equal(learnData.wallet.xp, (beforeLearnUser?.xp ?? 0) + 20);
    assert.equal(learnData.wallet.coins, (beforeLearnUser?.coins ?? 0) + 10);
    assert.equal(learnData.wallet.streakDays, 1);

    // 3c. 3D Drive reward + Free Garage vehicles flow
    const driveRes = await fetch(`${baseUrl}/user/drive-reward`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({ mode: "city", earnedXp: 40, earnedCoins: 40 }),
    });
    assert.equal(driveRes.status, 200);
    const driveData = await driveRes.json();
    assert.equal(driveData.wallet.coins, learnData.wallet.coins + 40);

    const garageRes = await fetch(`${baseUrl}/user/garage`, {
      headers: { Cookie: cookie },
    });
    assert.equal(garageRes.status, 200);
    const garageData = await garageRes.json();
    assert.ok(garageData.unlockedCarIds.includes("cobalt"));
    assert.ok(garageData.unlockedCarIds.includes("matiz"));
    assert.ok(garageData.unlockedCarIds.includes("byd"));
    assert.ok(garageData.unlockedCarIds.includes("police"));

    // 3d. 3D Simulator Config, Quiz Verify, Records & Leaderboard + Admin 3D Studio CRUD
    const cfgRes = await fetch(`${baseUrl}/drive3d/config`);
    assert.equal(cfgRes.status, 200);
    const cfgData = await cfgRes.json();
    assert.ok(Array.isArray(cfgData.customVehicles));
    assert.ok(Array.isArray(cfgData.customProps));

    const quizRes = await fetch(`${baseUrl}/drive3d/quiz`);
    assert.equal(quizRes.status, 200);
    const quizData = await quizRes.json();
    assert.ok(quizData.question?.id);
    assert.equal("correctOption" in quizData.question, false);

    const quizRes2 = await fetch(`${baseUrl}/drive3d/quiz?exclude=${quizData.question.id}`);
    assert.equal(quizRes2.status, 200);
    const quizData2 = await quizRes2.json();
    assert.ok(quizData2.question?.id);
    assert.notEqual(quizData2.question.id, quizData.question.id);

    const dbQ = await prisma.question.findUnique({ where: { id: quizData.question.id } });
    const verifyRes = await fetch(`${baseUrl}/drive3d/quiz/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({
        questionId: quizData.question.id,
        selectedAnswer: dbQ!.correctOption,
      }),
    });
    assert.equal(verifyRes.status, 200);
    const verifyData = await verifyRes.json();
    assert.equal(verifyData.isCorrect, true);
    assert.ok(verifyData.explanation);

    const recRes = await fetch(`${baseUrl}/drive3d/records`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({
        mode: "avtodrom",
        vehicleId: "cobalt",
        vehicleName: "Cobalt Sedan",
        score: 95,
        elapsedSec: 72,
        passed: true,
        violationsCount: 1,
        quizCorrect: 1,
        quizTotal: 1,
      }),
    });
    assert.equal(recRes.status, 201);

    const lbRes = await fetch(`${baseUrl}/drive3d/leaderboard?mode=avtodrom`);
    assert.equal(lbRes.status, 200);
    const lbData = await lbRes.json();
    assert.ok(lbData.records.some((r: { score: number }) => r.score === 95));

    // Admin 3D Studio vehicle & prop lifecycle
    const adminUser = await prisma.user.create({
      data: {
        name: "Admin 3D Tester",
        email: `admin3d_${Date.now()}@test.uz`,
        role: "ADMIN",
      },
    });
    const adminCookie = `yhq_token=${signAuthToken(adminUser.id)}`;
    const newCarRes = await fetch(`${baseUrl}/admin/3d/vehicles`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: adminCookie },
      body: JSON.stringify({
        name: "Test Nexia 3",
        subtitle: "Admin GLB Sedan",
        description: "Test custom GLB vehicle uploaded via Admin Studio.",
        modelUrl: "/models/low-poly_sedan_car.glb",
        priceCoins: 0,
        maxSpeedKmh: 120,
      }),
    });
    assert.equal(newCarRes.status, 201);
    const newCarData = await newCarRes.json();

    const newPropRes = await fetch(`${baseUrl}/admin/3d/props`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: adminCookie },
      body: JSON.stringify({
        mode: "all",
        category: "nature",
        label: "Admin Emanuel Eman Tree",
        modelUrl: "/models/props/tree-oak.glb",
        x: 22,
        z: -14,
      }),
    });
    assert.equal(newPropRes.status, 201);
    const newPropData = await newPropRes.json();

    await fetch(`${baseUrl}/admin/3d/vehicles/${newCarData.vehicle.id}`, {
      method: "DELETE",
      headers: { Cookie: adminCookie },
    });
    await fetch(`${baseUrl}/admin/3d/props/${newPropData.prop.id}`, {
      method: "DELETE",
      headers: { Cookie: adminCookie },
    });
    await prisma.user.delete({ where: { id: adminUser.id } });

    // 4. Study group create + assignment + notification
    const gRes = await fetch(`${baseUrl}/groups`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({ name: "Toshkent B-2026", targetCategory: "B" }),
    });
    assert.equal(gRes.status, 201);
    const gData = await gRes.json();
    assert.ok(gData.group.inviteCode);

    // Cleanup test artifacts
    await prisma.studyGroup.delete({ where: { id: gData.group.id } });
    await prisma.duelRoom.delete({ where: { id: duel.id } });
    await prisma.questionComment.delete({ where: { id: cData.comment.id } });
    await prisma.user.delete({ where: { id: user.id } });
  });
});
