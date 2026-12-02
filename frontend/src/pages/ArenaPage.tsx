import {
  Dices,
  Flame,
  Gamepad2,
  Gauge,
  Heart,
  Loader2,
  Play,
  RotateCcw,
  Sparkles,
  Timer,
  Trophy,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ExamContentGuard } from "../components/ExamContentGuard";
import { RoadSignGraphic } from "../components/RoadSignGraphic";
import { useToast } from "../context/ToastContext";
import { api, getApiErrorMessage } from "../lib/api";
import type { RoadSign, TestSession } from "../types/api";

export function ArenaPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [tab, setTab] = useState<"sign_blitz" | "braking" | "lucky_ticket">("sign_blitz");
  const [signs, setSigns] = useState<RoadSign[]>([]);
  const [loadingSigns, setLoadingSigns] = useState(true);

  // 1. Sign Blitz Arcade Game State
  const [playing, setPlaying] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [timeLeft, setTimeLeft] = useState(60);
  const [lives, setLives] = useState(3);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [bestScore, setBestScore] = useState<number>(() =>
    Number(localStorage.getItem("yhq_arena_sign_best") || 0)
  );
  const [round, setRound] = useState<{ target: RoadSign; options: RoadSign[] } | null>(null);
  const [feedbackId, setFeedbackId] = useState<number | null>(null);

  // 2. Speed & Braking Distance Physics Simulator State
  const [speedKmh, setSpeedKmh] = useState(60);
  const [surface, setSurface] = useState<"dry" | "wet" | "ice">("dry");

  // 3. Lucky Ticket Spinner State
  const [luckyNumber, setLuckyNumber] = useState<number>(1);
  const [spinning, setSpinning] = useState(false);
  const [launchingTicket, setLaunchingTicket] = useState(false);

  useEffect(() => {
    document.title = "Bilim Arena — AvtoIQ";
    api
      .get<{ signs: RoadSign[] }>("/road-signs")
      .then((res) => setSigns(res.data.signs))
      .catch(() => {})
      .finally(() => setLoadingSigns(false));
  }, []);

  const buildNextRound = (pool: RoadSign[]) => {
    if (pool.length < 4) return null;
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    const target = shuffled[0];
    const distractors = shuffled.slice(1, 4);
    const options = [target, ...distractors].sort(() => Math.random() - 0.5);
    return { target, options };
  };

  const startArcade = () => {
    const next = buildNextRound(signs);
    if (!next) return;
    setScore(0);
    setCombo(0);
    setLives(3);
    setTimeLeft(60);
    setGameOver(false);
    setFeedbackId(null);
    setRound(next);
    setPlaying(true);
  };

  useEffect(() => {
    if (!playing || gameOver) return;
    const timer = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          setPlaying(false);
          setGameOver(true);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [playing, gameOver]);

  const handleArcadeChoice = (optId: number) => {
    if (!round || feedbackId !== null || gameOver) return;
    setFeedbackId(optId);
    const isHit = optId === round.target.id;

    let nextLives = lives;
    let nextScore = score;
    if (isHit) {
      const nextCombo = combo + 1;
      const mult = nextCombo >= 6 ? 3 : nextCombo >= 3 ? 2 : 1;
      nextScore = score + 10 * mult;
      setScore(nextScore);
      setCombo(nextCombo);
      if (nextScore > bestScore) {
        setBestScore(nextScore);
        localStorage.setItem("yhq_arena_sign_best", String(nextScore));
      }
    } else {
      nextLives = lives - 1;
      setLives(nextLives);
      setCombo(0);
    }

    setTimeout(() => {
      if (nextLives <= 0) {
        setPlaying(false);
        setGameOver(true);
      } else {
        setRound(buildNextRound(signs));
        setFeedbackId(null);
      }
    }, 450);
  };

  // Physics calculations for Braking Distance
  const speedMs = speedKmh / 3.6;
  const friction = surface === "dry" ? 0.75 : surface === "wet" ? 0.45 : 0.15;
  const reactionMeters = Math.round(speedMs * 1.0); // ~1 second driver reaction time
  const brakingMeters = Math.round((speedMs * speedMs) / (2 * friction * 9.81));
  const totalStopMeters = reactionMeters + brakingMeters;

  const spinLuckyTicket = () => {
    if (spinning) return;
    setSpinning(true);
    let ticks = 0;
    const interval = setInterval(() => {
      ticks += 1;
      setLuckyNumber(Math.floor(Math.random() * 60) + 1);
      if (ticks >= 14) {
        clearInterval(interval);
        setSpinning(false);
      }
    }, 70);
  };

  const startLuckyTicketTest = async () => {
    setLaunchingTicket(true);
    try {
      const res = await api.post<TestSession>("/tests/practice/start", {
        type: "TICKET",
        ticketNumber: luckyNumber,
      });
      navigate(`/test/${res.data.id}`);
    } catch (err) {
      showToast(getApiErrorMessage(err, "Biletni boshlab bo‘lmadi."), "error");
    } finally {
      setLaunchingTicket(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-lg shadow-brand-600/25">
            <Gamepad2 className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
              Bilim Arena — O‘yin va Simulyatorlar
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Yo‘l belgilarini tezkor toping, tormoz masofasini hisoblang va omadli biletni aylantiring.
            </p>
          </div>
        </div>
      </div>

      {/* Arena Tabs */}
      <div className="mb-6 flex flex-wrap gap-2">
        {[
          { key: "sign_blitz", label: "Belgini Top! (60s Arcade)", icon: Sparkles },
          { key: "braking", label: "Tezlik va Tormoz Simulyatori", icon: Gauge },
          { key: "lucky_ticket", label: "Omadli Bilet Barabani", icon: Dices },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key as typeof tab)}
              className={`inline-flex items-center gap-2 rounded-2xl border px-4 py-2.5 text-xs font-bold transition ${
                active
                  ? "border-brand-600 bg-brand-600 text-white shadow-sm"
                  : "border-slate-200 bg-white text-slate-700 hover:border-brand-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: Sign Blitz */}
      {tab === "sign_blitz" && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
          {loadingSigns ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-7 w-7 animate-spin text-brand-600" />
            </div>
          ) : !playing && !gameOver ? (
            <div className="mx-auto max-w-lg py-8 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50 text-amber-500 dark:bg-amber-950/50">
                <Trophy className="h-8 w-8" />
              </div>
              <h2 className="mt-4 text-2xl font-bold text-slate-900 dark:text-white">
                Belgini Top! — 60 soniyalik poyga
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                {signs.length} ta haqiqiy yo‘l belgisi orasidan tezkor javob bering. Ketma-ket 3+ to‘g‘ri javob uchun Combo x2 va x3 ball beriladi!
              </p>
              <p className="mt-3 font-mono text-sm font-bold text-brand-600">
                Shaxsiy rekordingiz: {bestScore} ball
              </p>
              <button
                type="button"
                onClick={startArcade}
                className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-brand-600 px-7 py-3.5 text-sm font-bold text-white shadow-md hover:bg-brand-700"
              >
                <Play className="h-4 w-4" />
                O‘yinni boshlash
              </button>
            </div>
          ) : gameOver ? (
            <div className="mx-auto max-w-lg py-8 text-center">
              <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                O‘yin yakunlandi!
              </h2>
              <p className="mt-3 font-mono text-4xl font-black text-brand-600">
                {score} ball
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Rekord: {bestScore} ball
              </p>
              <button
                type="button"
                onClick={startArcade}
                className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-brand-600 px-6 py-3 text-sm font-bold text-white hover:bg-brand-700"
              >
                <RotateCcw className="h-4 w-4" />
                Yana o‘ynash
              </button>
            </div>
          ) : (
            round && (
              <ExamContentGuard label="Arena savollari himoyalangan">
                {/* HUD */}
                <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-50 p-4 dark:bg-slate-950">
                  <div className="flex items-center gap-4">
                    <span className="inline-flex items-center gap-1.5 font-mono text-sm font-bold text-slate-900 dark:text-slate-100">
                      <Timer className="h-4 w-4 text-brand-600" />
                      {timeLeft}s
                    </span>
                    <span className="font-mono text-sm font-bold text-brand-600 dark:text-brand-400">
                      Ball: {score}
                    </span>
                    {combo >= 2 && (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2.5 py-0.5 text-xs font-extrabold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                        <Flame className="h-3.5 w-3.5" />
                        Combo x{combo >= 6 ? 3 : combo >= 3 ? 2 : 1}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: 3 }).map((_, idx) => (
                      <Heart
                        key={idx}
                        className={`h-5 w-5 ${
                          idx < lives
                            ? "fill-rose-500 text-rose-500"
                            : "text-slate-300 dark:text-slate-700"
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex flex-col items-center">
                  <div className="rounded-3xl border border-slate-200 bg-slate-50 p-6 dark:border-slate-800 dark:bg-slate-950">
                    <RoadSignGraphic
                      code={round.target.code}
                      groupKey={round.target.groupKey}
                      size={120}
                    />
                  </div>
                  <p className="mt-3 font-mono text-xs font-semibold text-slate-400">
                    Kod: {round.target.code}
                  </p>

                  <div className="mt-6 grid w-full max-w-2xl grid-cols-1 gap-3 sm:grid-cols-2">
                    {round.options.map((opt) => {
                      const picked = feedbackId === opt.id;
                      const isRight = opt.id === round.target.id;
                      let cls =
                        "border-slate-200 bg-slate-50/80 text-slate-900 hover:border-brand-400 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100";
                      if (feedbackId !== null) {
                        if (isRight) {
                          cls =
                            "border-emerald-500 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200";
                        } else if (picked) {
                          cls =
                            "border-rose-500 bg-rose-50 text-rose-900 dark:bg-rose-950/60 dark:text-rose-200";
                        }
                      }
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleArcadeChoice(opt.id)}
                          className={`rounded-2xl border p-4 text-left text-sm font-bold transition ${cls}`}
                        >
                          {opt.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </ExamContentGuard>
            )
          )}
        </div>
      )}

      {/* TAB 2: Speed & Braking Distance Physics Simulator */}
      {tab === "braking" && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Tezlik va To‘xtash Masofasi Simulyatori
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Tezlik oshgani sayin tormoz masofasi kvadratik ravishda ortishini amalda ko‘ring (1 soniya reaksiya + tormoz yo‘li).
          </p>

          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="space-y-5">
              <div>
                <div className="mb-2 flex justify-between text-xs font-bold">
                  <span>Avtomobil tezligi</span>
                  <span className="font-mono text-lg text-brand-600">
                    {speedKmh} km/soat
                  </span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={130}
                  step={5}
                  value={speedKmh}
                  onChange={(e) => setSpeedKmh(Number(e.target.value))}
                  className="w-full accent-brand-600"
                />
                <div className="mt-2 flex flex-wrap gap-1.5 text-[11px]">
                  {[20, 30, 60, 80, 100, 110].map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setSpeedKmh(v)}
                      className={`rounded-lg px-2.5 py-1 font-mono font-bold ${
                        speedKmh === v
                          ? "bg-brand-600 text-white"
                          : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                      }`}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-bold">Yo‘l qoplamasi holati</p>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ["dry", "Quruq asfalt"],
                      ["wet", "Ho‘l (yomg‘ir)"],
                      ["ice", "Muzlagan yo‘l"],
                    ] as const
                  ).map(([k, label]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setSurface(k)}
                      className={`rounded-xl border py-2.5 text-xs font-bold ${
                        surface === k
                          ? "border-brand-600 bg-brand-600 text-white"
                          : "border-slate-200 dark:border-slate-800"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-950">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-white p-3 dark:bg-slate-900">
                  <p className="text-[11px] text-slate-500">Reaksiya (1s)</p>
                  <p className="mt-1 font-mono text-xl font-extrabold text-amber-600">
                    {reactionMeters} m
                  </p>
                </div>
                <div className="rounded-xl bg-white p-3 dark:bg-slate-900">
                  <p className="text-[11px] text-slate-500">Tormoz yo‘li</p>
                  <p className="mt-1 font-mono text-xl font-extrabold text-rose-600">
                    {brakingMeters} m
                  </p>
                </div>
                <div className="rounded-xl bg-white p-3 dark:bg-slate-900">
                  <p className="text-[11px] text-slate-500">Jami to‘xtash</p>
                  <p className="mt-1 font-mono text-xl font-extrabold text-brand-600">
                    {totalStopMeters} m
                  </p>
                </div>
              </div>

              <div className="mt-5">
                <div className="flex h-4 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    style={{
                      width: `${Math.min(100, (reactionMeters / Math.max(1, totalStopMeters)) * 100)}%`,
                    }}
                    className="bg-amber-500"
                    title="Reaksiya masofasi"
                  />
                  <div
                    style={{
                      width: `${Math.min(100, (brakingMeters / Math.max(1, totalStopMeters)) * 100)}%`,
                    }}
                    className="bg-rose-500"
                    title="Tormoz masofasi"
                  />
                </div>
                <p className="mt-2 text-[11px] text-slate-500">
                  O‘zbekiston YHQ tezlik me’yori:{" "}
                  <strong>
                    {speedKmh <= 20
                      ? "Turar joy dahalari (≤ 20 km/s)"
                      : speedKmh <= 30
                      ? "Maktab va bog‘cha atrofida 300m (≤ 30 km/s)"
                      : speedKmh <= 60
                      ? "Aholi punktlari umumiy chegarasi (≤ 60 km/s)"
                      : speedKmh <= 100
                      ? "Aholi punktlaridan tashqari yo‘llar (≤ 100 km/s)"
                      : speedKmh <= 110
                      ? "Avtomagistral chegarasi (≤ 110 km/s)"
                      : "Ruxsat etilgan maksimal chegaradan yuqori!"}
                  </strong>
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Lucky Ticket Spinner */}
      {tab === "lucky_ticket" && (
        <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-950">
            <Dices className="h-8 w-8" />
          </div>
          <h2 className="mt-4 text-2xl font-bold text-slate-900 dark:text-white">
            Omadli Bilet Barabani (1–60)
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Qaysi bilet tushishini tasodifiy tanlang va real 20 savollik bilet imtihonini boshlang!
          </p>

          <div className="mx-auto mt-6 flex h-28 w-44 items-center justify-center rounded-3xl border-2 border-brand-500/40 bg-brand-50/70 font-mono text-5xl font-black text-brand-600 dark:bg-brand-950/50">
            #{luckyNumber}
          </div>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              disabled={spinning}
              onClick={spinLuckyTicket}
              className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-6 py-3 text-sm font-bold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <Dices className="h-4 w-4 text-brand-600" />
              {spinning ? "Aylanmoqda..." : "Tasodifiy aylantirish"}
            </button>
            <button
              type="button"
              disabled={launchingTicket || spinning}
              onClick={() => void startLuckyTicketTest()}
              className="inline-flex items-center gap-2 rounded-2xl bg-brand-600 px-6 py-3 text-sm font-bold text-white shadow-md hover:bg-brand-700 disabled:opacity-60"
            >
              {launchingTicket ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Play className="h-4 w-4" />
              )}
              #{luckyNumber}-biletni boshlash
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
