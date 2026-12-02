import { AnimatePresence, motion } from "framer-motion";
import {
  Award,
  BookOpen,
  Check,
  ChevronRight,
  ClipboardCheck,
  Flame,
  Lock,
  Play,
  Sparkles,
  Trophy,
  X,
  Zap,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { LessonPlayer } from "../components/LessonPlayer";
import { useAuth } from "../context/AuthContext";
import { AVTOIQ_COURSE_UNITS, type LearnLesson, type LearnUnit } from "../data/educationCourse";
import { api } from "../lib/api";

interface LearnProgressState {
  completedLessonIds: string[];
  localXp: number;
  dailyXp: number;
  lastDate: string;
}

const STORAGE_KEY = "avtoiq_learn_progress_v1";

function loadProgress(): LearnProgressState {
  const today = new Date().toISOString().slice(0, 10);
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as LearnProgressState;
      return {
        completedLessonIds: Array.isArray(parsed.completedLessonIds)
          ? parsed.completedLessonIds
          : [],
        localXp: Number(parsed.localXp) || 0,
        dailyXp: parsed.lastDate === today ? Number(parsed.dailyXp) || 0 : 0,
        lastDate: today,
      };
    }
  } catch {
    // ignore
  }
  return { completedLessonIds: [], localXp: 0, dailyXp: 0, lastDate: today };
}

export function LearnPage() {
  const { user, refreshUser } = useAuth();
  const [progress, setProgress] = useState<LearnProgressState>(() => loadProgress());
  const [activeLesson, setActiveLesson] = useState<{
    unit: LearnUnit;
    lesson: LearnLesson;
  } | null>(null);
  const [guideUnit, setGuideUnit] = useState<LearnUnit | null>(null);

  useEffect(() => {
    document.title = "AvtoIQ Ta’lim — Interaktiv YHQ Kursi";
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  }, [progress]);

  const flatLessonIds = AVTOIQ_COURSE_UNITS.flatMap((u) => u.lessons.map((l) => l.id));
  const totalLessons = flatLessonIds.length;
  const completedCount = progress.completedLessonIds.filter((id) =>
    flatLessonIds.includes(id)
  ).length;
  const nextActiveLessonId =
    flatLessonIds.find((id) => !progress.completedLessonIds.includes(id)) ??
    flatLessonIds[flatLessonIds.length - 1];

  const handleLessonComplete = async (res: {
    lessonId: string;
    earnedXp: number;
  }) => {
    const today = new Date().toISOString().slice(0, 10);
    setProgress((prev) => {
      const alreadyDone = prev.completedLessonIds.includes(res.lessonId);
      const nextIds = alreadyDone
        ? prev.completedLessonIds
        : [...prev.completedLessonIds, res.lessonId];
      return {
        completedLessonIds: nextIds,
        localXp: prev.localXp + res.earnedXp,
        dailyXp: (prev.lastDate === today ? prev.dailyXp : 0) + res.earnedXp,
        lastDate: today,
      };
    });

    if (user) {
      try {
        await api.post("/user/learn-complete", {
          lessonId: res.lessonId,
          earnedXp: res.earnedXp,
          earnedCoins: 10,
        });
        await refreshUser();
      } catch {
        // local state remains saved
      }
    }
  };

  if (activeLesson) {
    return (
      <div className="min-h-[85vh] bg-mesh-light px-4 py-8 sm:px-6 dark:bg-mesh-dark">
        <LessonPlayer
          lesson={activeLesson.lesson}
          unitColorFrom={activeLesson.unit.colorFrom}
          unitColorTo={activeLesson.unit.colorTo}
          onExit={() => setActiveLesson(null)}
          onComplete={(r) => void handleLessonComplete(r)}
        />
      </div>
    );
  }

  const dailyTarget = 60;
  const dailyPct = Math.min(100, Math.round((progress.dailyXp / dailyTarget) * 100));

  return (
    <div className="min-h-screen bg-mesh-light py-10 dark:bg-mesh-dark">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Top Editorial Banner */}
        <div className="mb-10 flex flex-col justify-between gap-6 rounded-3xl border border-slate-200/90 bg-white/95 p-6 shadow-xl sm:flex-row sm:items-center sm:p-8 dark:border-slate-800 dark:bg-[#101B35]/90">
          <div className="max-w-2xl space-y-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#2563EB]/15 to-[#22D3EE]/15 px-3.5 py-1 text-xs font-bold text-[#2563EB] dark:text-[#22D3EE]">
              <Sparkles className="h-3.5 w-3.5" />
              AvtoIQ Interaktiv Ta’lim Yo‘li
            </span>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
              YHQ qoidalarini{" "}
              <span className="font-editorial bg-gradient-to-r from-[#2563EB] via-[#0EA5E9] to-[#10B981] bg-clip-text px-1 text-3xl font-normal italic text-transparent sm:text-5xl dark:from-[#60A5FA] dark:via-[#22D3EE] dark:to-[#34D399]">
                o‘yin kabi oson
              </span>{" "}
              o‘zlashtiring
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Har bir dars atigi 2 daqiqa: nazariya kartasi, vizual belgilar, juftlashtirish va tezkor nazorat savollari.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-3">
            <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-center dark:border-amber-900/40 dark:bg-amber-950/30">
              <div className="flex items-center justify-center gap-1 text-amber-600 dark:text-amber-400">
                <Flame className="h-4 w-4 fill-current" />
                <span className="font-mono text-lg font-extrabold">
                  {user?.streakDays ?? 1}
                </span>
              </div>
              <p className="text-[11px] font-bold text-amber-800 dark:text-amber-300">
                Kun seriyasi
              </p>
            </div>
            <div className="rounded-2xl border border-cyan-200 bg-cyan-50 px-4 py-3 text-center dark:border-cyan-900/40 dark:bg-cyan-950/30">
              <div className="flex items-center justify-center gap-1 text-[#0284C7] dark:text-[#22D3EE]">
                <Zap className="h-4 w-4 fill-current" />
                <span className="font-mono text-lg font-extrabold">
                  {user?.xp ?? progress.localXp}
                </span>
              </div>
              <p className="text-[11px] font-bold text-cyan-800 dark:text-cyan-300">
                Umumiy XP
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left 8 cols: S-Curve Units Path */}
          <div className="space-y-8 lg:col-span-8">
            {AVTOIQ_COURSE_UNITS.map((unit) => {
              const unitDoneCount = unit.lessons.filter((l) =>
                progress.completedLessonIds.includes(l.id)
              ).length;
              return (
                <section
                  key={unit.id}
                  className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-sm dark:border-slate-800 dark:bg-[#101B35]/90"
                >
                  {/* Sticky-style Unit Header */}
                  <div
                    style={{
                      backgroundImage: `linear-gradient(120deg, ${unit.colorFrom}, ${unit.colorTo})`,
                    }}
                    className="flex flex-col justify-between gap-4 p-6 text-white sm:flex-row sm:items-center"
                  >
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-white/80">
                        {unitDoneCount} / {unit.lessons.length} dars tugallandi
                      </span>
                      <h2 className="mt-1 text-lg font-extrabold sm:text-xl">
                        {unit.title}
                      </h2>
                      <p className="mt-0.5 text-xs text-white/85">{unit.subtitle}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setGuideUnit(unit)}
                      className="inline-flex shrink-0 items-center gap-2 rounded-2xl border border-white/30 bg-white/15 px-4 py-2.5 text-xs font-extrabold text-white backdrop-blur-sm transition hover:bg-white/25"
                    >
                      <BookOpen className="h-4 w-4" />
                      Qo‘llanma
                    </button>
                  </div>

                  {/* Winding S-Curve Stepping Path */}
                  <div className="relative flex flex-col items-center gap-6 px-6 py-9">
                    {unit.lessons.map((lesson, idx) => {
                      const isDone = progress.completedLessonIds.includes(lesson.id);
                      const isCurrent = lesson.id === nextActiveLessonId;
                      // Gentle left/center/right S-curve offsets
                      const offsets = [0, -52, 52];
                      const xShift = offsets[idx % offsets.length];

                      return (
                        <div
                          key={lesson.id}
                          style={{ transform: `translateX(${xShift}px)` }}
                          className="relative flex flex-col items-center transition-transform"
                        >
                          {isCurrent && (
                            <motion.div
                              animate={{ y: [0, -4, 0] }}
                              transition={{ repeat: Infinity, duration: 1.6 }}
                              className="mb-2 rounded-xl bg-slate-900 px-3 py-1 text-[11px] font-extrabold text-white shadow-md dark:bg-[#22D3EE] dark:text-[#101B35]"
                            >
                              BOSHLASH
                            </motion.div>
                          )}

                          <motion.button
                            type="button"
                            whileHover={{ scale: 1.07 }}
                            whileTap={{ scale: 0.94 }}
                            onClick={() => setActiveLesson({ unit, lesson })}
                            style={
                              isDone || isCurrent
                                ? {
                                    backgroundImage: `linear-gradient(135deg, ${unit.colorFrom}, ${unit.colorTo})`,
                                  }
                                : undefined
                            }
                            className={`relative flex h-20 w-20 items-center justify-center rounded-full border-4 shadow-lg transition ${
                              isDone
                                ? "border-emerald-300 text-white shadow-emerald-500/25"
                                : isCurrent
                                  ? "border-white text-white ring-4 ring-blue-500/25 dark:border-[#101B35] dark:ring-cyan-400/30"
                                  : "border-slate-200 bg-slate-100 text-slate-500 hover:border-[#2563EB] hover:text-[#2563EB] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                            }`}
                          >
                            {isDone ? (
                              <Check className="h-8 w-8 stroke-[3]" />
                            ) : isCurrent ? (
                              <Play className="ml-0.5 h-8 w-8 fill-current" />
                            ) : (
                              <span className="font-mono text-lg font-extrabold">
                                {unit.order}.{idx + 1}
                              </span>
                            )}
                          </motion.button>

                          <div className="mt-2.5 max-w-[200px] text-center">
                            <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                              {lesson.title}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              {lesson.durationMin} daqiqa • +{lesson.xpReward} XP
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>

          {/* Right 4 cols: Sticky Learning HUD */}
          <aside className="space-y-5 lg:col-span-4">
            <div className="sticky top-22 space-y-5">
              {/* Daily Goal Card */}
              <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#101B35]">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    Kunlik ta’lim maqsadi
                  </h3>
                  <span className="font-mono text-xs font-extrabold text-[#2563EB] dark:text-[#22D3EE]">
                    {progress.dailyXp} / {dailyTarget} XP
                  </span>
                </div>
                <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    style={{ width: `${dailyPct}%` }}
                    className="h-full rounded-full bg-gradient-to-r from-[#2563EB] via-[#22D3EE] to-[#10B981] transition-all"
                  />
                </div>
                <p className="mt-2.5 text-xs text-slate-500 dark:text-slate-400">
                  Kuniga kamida 2 ta kichik dars o‘ting — YHQ qoidalari uzoq xotirada qoladi.
                </p>
              </div>

              {/* Overall Mastery Progress */}
              <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#101B35]">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                    <Trophy className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                      Kurs o‘zlashtirish
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {completedCount} / {totalLessons} ta modul bajarildi
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between rounded-2xl bg-slate-50 p-3.5 text-xs dark:bg-[#0B1224]">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">
                    Barchasi bepul ochiq
                  </span>
                  <span className="inline-flex items-center gap-1 font-bold text-[#10B981]">
                    <Lock className="h-3.5 w-3.5 hidden" />
                    <Award className="h-3.5 w-3.5" />
                    Cheklovsiz
                  </span>
                </div>

                <Link
                  to="/tests?mode=exam"
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#2563EB] to-[#0284C7] px-4 py-3 text-xs font-extrabold text-white shadow-md hover:opacity-95"
                >
                  <ClipboardCheck className="h-4 w-4" />
                  Real 20/25 Imtihonni sinash
                  <ChevronRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* Unit Guidebook Modal */}
      <AnimatePresence>
        {guideUnit && (
          <div
            onClick={() => setGuideUnit(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-[#101B35]"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-[#2563EB] dark:text-[#22D3EE]">
                    Bo‘lim qo‘llanmasi
                  </span>
                  <h3 className="mt-1 text-lg font-extrabold text-slate-900 dark:text-white">
                    {guideUnit.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setGuideUnit(null)}
                  className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <ul className="mt-5 space-y-2.5">
                {guideUnit.guideSummary.map((pt) => (
                  <li
                    key={pt}
                    className="flex items-start gap-2.5 rounded-2xl border border-slate-100 bg-slate-50 p-3 text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-[#0B1224] dark:text-slate-200"
                  >
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                onClick={() => {
                  const target = guideUnit;
                  setGuideUnit(null);
                  setActiveLesson({ unit: target, lesson: target.lessons[0] });
                }}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#2563EB] to-[#0284C7] px-5 py-3 text-sm font-extrabold text-white"
              >
                <Play className="h-4 w-4 fill-current" />
                1-darsni boshlash
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
