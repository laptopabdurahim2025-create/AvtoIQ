import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Flame,
  Heart,
  Lightbulb,
  RotateCcw,
  Sparkles,
  X,
  XCircle,
} from "lucide-react";
import { useMemo, useState } from "react";
import type { LearnExercise, LearnLesson } from "../data/educationCourse";
import { RoadSignGraphic } from "./RoadSignGraphic";

interface LessonPlayerProps {
  lesson: LearnLesson;
  unitColorFrom: string;
  unitColorTo: string;
  onExit: () => void;
  onComplete: (result: { lessonId: string; earnedXp: number; accuracy: number }) => void;
}

export function LessonPlayer({
  lesson,
  unitColorFrom,
  unitColorTo,
  onExit,
  onComplete,
}: LessonPlayerProps) {
  const [queue, setQueue] = useState<LearnExercise[]>(() => [...lesson.exercises]);
  const [stepIdx, setStepIdx] = useState(0);
  const [hearts, setHearts] = useState(5);
  const [combo, setCombo] = useState(0);
  const [firstTryTotal] = useState(
    lesson.exercises.filter((e) => e.kind !== "teach").length || 1
  );
  const [wrongCount, setWrongCount] = useState(0);

  // Per-step interaction state
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [selectedBool, setSelectedBool] = useState<boolean | null>(null);
  const [selectedFill, setSelectedFill] = useState<string | null>(null);

  // Match exercise state
  const [selectedLeftId, setSelectedLeftId] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [matchErrorId, setMatchErrorId] = useState<string | null>(null);

  // Checked feedback state
  const [checkedStatus, setCheckedStatus] = useState<"idle" | "correct" | "wrong">("idle");
  const [finished, setFinished] = useState(false);

  const currentEx = queue[stepIdx];

  // Deterministically rotate right column of match items so pairs aren't aligned 1-to-1
  const shuffledRightPairs = useMemo(() => {
    if (!currentEx || currentEx.kind !== "match") return [];
    const pairs = [...currentEx.pairs];
    if (pairs.length >= 2) {
      return [pairs[1], pairs[pairs.length - 1], pairs[0], ...pairs.slice(2, pairs.length - 1)];
    }
    return pairs;
  }, [currentEx]);

  const progressPct = finished
    ? 100
    : Math.min(98, Math.round((stepIdx / Math.max(1, queue.length)) * 100));

  const resetInputs = () => {
    setSelectedChoice(null);
    setSelectedBool(null);
    setSelectedFill(null);
    setSelectedLeftId(null);
    setMatchedIds([]);
    setMatchErrorId(null);
    setCheckedStatus("idle");
  };

  const canCheck = (() => {
    if (!currentEx) return false;
    if (currentEx.kind === "teach") return true;
    if (currentEx.kind === "choice") return selectedChoice !== null;
    if (currentEx.kind === "truefalse") return selectedBool !== null;
    if (currentEx.kind === "fillnumber") return selectedFill !== null;
    if (currentEx.kind === "match") return matchedIds.length === currentEx.pairs.length;
    return false;
  })();

  const handleRightCardClick = (rightPairId: string) => {
    if (!currentEx || currentEx.kind !== "match" || checkedStatus !== "idle") return;
    if (matchedIds.includes(rightPairId) || !selectedLeftId) return;

    if (selectedLeftId === rightPairId) {
      const next = [...matchedIds, rightPairId];
      setMatchedIds(next);
      setSelectedLeftId(null);
      if (next.length === currentEx.pairs.length) {
        setCheckedStatus("correct");
        setCombo((c) => c + 1);
      }
    } else {
      setMatchErrorId(rightPairId);
      setHearts((h) => Math.max(0, h - 1));
      setCombo(0);
      setWrongCount((w) => w + 1);
      setTimeout(() => {
        setMatchErrorId(null);
        setSelectedLeftId(null);
      }, 450);
    }
  };

  const handleCheck = () => {
    if (!currentEx) return;

    if (currentEx.kind === "teach") {
      advanceNext();
      return;
    }

    if (currentEx.kind === "match") {
      if (matchedIds.length === currentEx.pairs.length) {
        advanceNext();
      }
      return;
    }

    let isCorrect = false;
    if (currentEx.kind === "choice") {
      isCorrect = selectedChoice === currentEx.correctIndex;
    } else if (currentEx.kind === "truefalse") {
      isCorrect = selectedBool === currentEx.isTrue;
    } else if (currentEx.kind === "fillnumber") {
      isCorrect = selectedFill === currentEx.correctChoice;
    }

    if (isCorrect) {
      setCheckedStatus("correct");
      setCombo((c) => c + 1);
    } else {
      setCheckedStatus("wrong");
      setCombo(0);
      setHearts((h) => Math.max(0, h - 1));
      setWrongCount((w) => w + 1);
      // Queue failed exercise again at the end (Duolingo mastery loop)
      setQueue((prev) => [...prev, { ...currentEx, id: `${currentEx.id}-retry-${prev.length}` }]);
    }
  };

  const advanceNext = () => {
    if (stepIdx + 1 >= queue.length) {
      const acc = Math.max(50, Math.round(((firstTryTotal - wrongCount) / firstTryTotal) * 100));
      setFinished(true);
      onComplete({
        lessonId: lesson.id,
        earnedXp: lesson.xpReward,
        accuracy: Math.min(100, acc),
      });
      return;
    }
    setStepIdx((i) => i + 1);
    resetInputs();
  };

  if (hearts === 0) {
    return (
      <div className="mx-auto max-w-xl py-10">
        <div className="rounded-3xl border border-rose-200 bg-white p-8 text-center shadow-xl dark:border-rose-900/50 dark:bg-[#101B35]">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400">
            <Heart className="h-8 w-8" />
          </div>
          <h2 className="mt-5 text-2xl font-extrabold text-slate-900 dark:text-white">
            Jonlar tugadi!
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            Xato qilish o‘rganishning bir qismi. Qoidalarni qisqa takrorlab, jonlaringizni tiklashingiz mumkin.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setHearts(5);
                resetInputs();
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#2563EB] to-[#0284C7] px-5 py-3 text-sm font-bold text-white shadow-md hover:opacity-95"
            >
              <RotateCcw className="h-4 w-4" />
              Jonlarni tiklab davom etish
            </button>
            <button
              type="button"
              onClick={onExit}
              className="rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Kurs xaritasiga qaytish
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (finished) {
    const accuracy = Math.min(
      100,
      Math.max(55, Math.round(((firstTryTotal - wrongCount) / firstTryTotal) * 100))
    );
    return (
      <div className="mx-auto max-w-xl py-8">
        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          className="overflow-hidden rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-2xl dark:border-slate-800 dark:bg-[#101B35]"
        >
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-[#10B981] to-[#22D3EE] text-white shadow-xl shadow-emerald-500/25">
            <Award className="h-10 w-10" />
          </div>
          <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
            <Sparkles className="h-3.5 w-3.5" />
            Dars muvaffaqiyatli yakunlandi!
          </span>
          <h2 className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl dark:text-white">
            {lesson.title}
          </h2>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            Ajoyib natija! Navbatdagi bosqich ochildi.
          </p>

          <div className="mt-6 grid grid-cols-3 gap-3">
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900/40 dark:bg-amber-950/30">
              <p className="text-[11px] font-bold uppercase text-amber-700 dark:text-amber-300">
                Olingan XP
              </p>
              <p className="mt-1 font-mono text-2xl font-extrabold text-amber-600 dark:text-amber-400">
                +{lesson.xpReward}
              </p>
            </div>
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900/40 dark:bg-emerald-950/30">
              <p className="text-[11px] font-bold uppercase text-emerald-700 dark:text-emerald-300">
                Aniqlik
              </p>
              <p className="mt-1 font-mono text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
                {accuracy}%
              </p>
            </div>
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 dark:border-rose-900/40 dark:bg-rose-950/30">
              <p className="text-[11px] font-bold uppercase text-rose-700 dark:text-rose-300">
                Qolgan jon
              </p>
              <p className="mt-1 font-mono text-2xl font-extrabold text-rose-600 dark:text-rose-400">
                {hearts} / 5
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onExit}
            className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#2563EB] to-[#0EA5E9] px-6 py-4 text-sm font-extrabold text-white shadow-lg shadow-blue-600/25 hover:opacity-95"
          >
            Kurs xaritasiga qaytish
            <ArrowRight className="h-4 w-4" />
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      {/* Top Lesson HUD */}
      <div className="mb-6 flex items-center gap-3 sm:gap-4">
        <button
          type="button"
          onClick={onExit}
          aria-label="Darsdan chiqish"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 hover:text-slate-900 dark:border-slate-800 dark:bg-[#101B35] dark:text-slate-400 dark:hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Progress Bar */}
        <div className="relative h-3.5 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          <motion.div
            animate={{ width: `${progressPct}%` }}
            transition={{ type: "spring", stiffness: 160, damping: 22 }}
            style={{
              backgroundImage: `linear-gradient(90deg, ${unitColorFrom}, ${unitColorTo})`,
            }}
            className="h-full rounded-full"
          />
        </div>

        {/* Combo */}
        {combo >= 2 && (
          <div className="hidden items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-extrabold text-amber-700 sm:inline-flex dark:bg-amber-950/60 dark:text-amber-300">
            <Flame className="h-3.5 w-3.5 fill-current" />
            {combo}x
          </div>
        )}

        {/* Hearts */}
        <div className="flex shrink-0 items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-sm font-extrabold text-rose-600 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-400">
          <Heart className="h-4 w-4 fill-current" />
          <span>{hearts}</span>
        </div>
      </div>

      {/* Main Exercise Card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentEx.id}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.18 }}
          className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xl sm:p-8 dark:border-slate-800 dark:bg-[#101B35]"
        >
          {/* TEACH CARD */}
          {currentEx.kind === "teach" && (
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-[#2563EB] dark:bg-blue-950/60 dark:text-[#22D3EE]">
                  <Lightbulb className="h-3.5 w-3.5" />
                  {currentEx.tag}
                </span>
                <span className="text-xs font-semibold text-slate-400">Bilim kartasi</span>
              </div>

              <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
                {currentEx.signPreview && (
                  <div className="flex h-28 w-28 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900">
                    <RoadSignGraphic
                      code={currentEx.signPreview.code}
                      groupKey={currentEx.signPreview.groupKey}
                      size={88}
                    />
                  </div>
                )}
                <div className="space-y-3">
                  <h2 className="text-xl font-extrabold text-slate-900 sm:text-2xl dark:text-white">
                    {currentEx.title}
                  </h2>
                  <p className="text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
                    {currentEx.body}
                  </p>
                </div>
              </div>

              {currentEx.highlightLabel && currentEx.highlightValue && (
                <div className="rounded-2xl border border-cyan-200 bg-gradient-to-r from-blue-50 to-cyan-50 p-4 dark:border-cyan-900/40 dark:from-[#16274D] dark:to-[#0F2A3E]">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#2563EB] dark:text-[#22D3EE]">
                    {currentEx.highlightLabel}
                  </p>
                  <p className="mt-1 text-base font-extrabold text-slate-900 dark:text-white">
                    {currentEx.highlightValue}
                  </p>
                </div>
              )}

              {currentEx.tip && (
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Eslatma: {currentEx.tip}
                </p>
              )}
            </div>
          )}

          {/* CHOICE EXERCISE */}
          {currentEx.kind === "choice" && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  To‘g‘ri javobni tanlang
                </span>
              </div>

              <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
                {currentEx.signPreview && (
                  <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 p-2 dark:border-slate-800 dark:bg-slate-900">
                    <RoadSignGraphic
                      code={currentEx.signPreview.code}
                      groupKey={currentEx.signPreview.groupKey}
                      size={78}
                    />
                  </div>
                )}
                <h2 className="text-lg font-extrabold text-slate-900 sm:text-xl dark:text-white">
                  {currentEx.prompt}
                </h2>
              </div>

              <div className="space-y-2.5">
                {currentEx.options.map((opt, idx) => {
                  const chosen = selectedChoice === idx;
                  const isCorrectOpt = idx === currentEx.correctIndex;
                  let cls =
                    "border-slate-200 bg-slate-50/70 hover:border-[#2563EB] dark:border-slate-800 dark:bg-[#0B1224]";
                  if (checkedStatus !== "idle") {
                    if (isCorrectOpt) {
                      cls =
                        "border-emerald-500 bg-emerald-50 text-emerald-950 dark:bg-emerald-950/50 dark:text-emerald-200";
                    } else if (chosen) {
                      cls =
                        "border-rose-500 bg-rose-50 text-rose-950 dark:bg-rose-950/50 dark:text-rose-200";
                    }
                  } else if (chosen) {
                    cls =
                      "border-[#2563EB] bg-blue-50 text-blue-950 ring-2 ring-[#2563EB]/20 dark:border-[#22D3EE] dark:bg-[#17284E] dark:text-white";
                  }
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={checkedStatus !== "idle"}
                      onClick={() => setSelectedChoice(idx)}
                      className={`flex w-full items-center gap-3.5 rounded-2xl border-2 p-4 text-left text-sm font-semibold transition ${cls}`}
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-current/25 text-xs font-bold">
                        {idx + 1}
                      </span>
                      <span className="flex-1">{opt}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* TRUE / FALSE */}
          {currentEx.kind === "truefalse" && (
            <div className="space-y-6">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                To‘g‘ri yoki Noto‘g‘ri?
              </span>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 text-base font-bold leading-relaxed text-slate-900 dark:border-slate-800 dark:bg-[#0B1224] dark:text-white">
                «{currentEx.statement}»
              </div>
              <div className="grid grid-cols-2 gap-3.5">
                {[
                  { val: true, label: "Ha, to‘g‘ri", icon: CheckCircle2 },
                  { val: false, label: "Yo‘q, noto‘g‘ri", icon: XCircle },
                ].map((btn) => {
                  const Icon = btn.icon;
                  const chosen = selectedBool === btn.val;
                  const right = btn.val === currentEx.isTrue;
                  let cls =
                    "border-slate-200 bg-white hover:border-[#2563EB] dark:border-slate-800 dark:bg-[#0B1224]";
                  if (checkedStatus !== "idle") {
                    if (right)
                      cls = "border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200";
                    else if (chosen)
                      cls = "border-rose-500 bg-rose-50 text-rose-800 dark:bg-rose-950/50 dark:text-rose-200";
                  } else if (chosen) {
                    cls =
                      "border-[#2563EB] bg-blue-50 text-blue-900 ring-2 ring-[#2563EB]/20 dark:border-[#22D3EE] dark:bg-[#17284E] dark:text-white";
                  }
                  return (
                    <button
                      key={String(btn.val)}
                      type="button"
                      disabled={checkedStatus !== "idle"}
                      onClick={() => setSelectedBool(btn.val)}
                      className={`flex flex-col items-center justify-center gap-2 rounded-2xl border-2 p-5 text-sm font-extrabold transition ${cls}`}
                    >
                      <Icon className="h-6 w-6" />
                      {btn.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* FILL NUMBER */}
          {currentEx.kind === "fillnumber" && (
            <div className="space-y-6">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Bo‘sh joyga mos sonni joylang
              </span>
              <p className="rounded-2xl border border-slate-200 bg-slate-50 p-5 text-base font-bold leading-loose text-slate-900 sm:text-lg dark:border-slate-800 dark:bg-[#0B1224] dark:text-white">
                {currentEx.before}{" "}
                <span className="mx-1 inline-flex min-w-[68px] items-center justify-center rounded-xl border-2 border-dashed border-[#2563EB] bg-white px-3 py-0.5 font-mono text-base font-extrabold text-[#2563EB] dark:border-[#22D3EE] dark:bg-[#101B35] dark:text-[#22D3EE]">
                  {selectedFill ?? "___"}
                </span>{" "}
                {currentEx.after}
              </p>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {currentEx.choices.map((ch) => {
                  const chosen = selectedFill === ch;
                  const right = ch === currentEx.correctChoice;
                  let cls =
                    "border-slate-200 bg-white hover:border-[#2563EB] dark:border-slate-800 dark:bg-[#0B1224]";
                  if (checkedStatus !== "idle") {
                    if (right) cls = "border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200";
                    else if (chosen) cls = "border-rose-500 bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-200";
                  } else if (chosen) {
                    cls =
                      "border-[#2563EB] bg-blue-50 text-[#2563EB] ring-2 ring-[#2563EB]/20 dark:border-[#22D3EE] dark:bg-[#17284E] dark:text-[#22D3EE]";
                  }
                  return (
                    <button
                      key={ch}
                      type="button"
                      disabled={checkedStatus !== "idle"}
                      onClick={() => setSelectedFill(ch)}
                      className={`rounded-2xl border-2 py-3.5 font-mono text-lg font-extrabold transition ${cls}`}
                    >
                      {ch}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* MATCH PAIRS */}
          {currentEx.kind === "match" && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Juftliklarni moslang ({matchedIds.length}/{currentEx.pairs.length})
                </span>
              </div>
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                {currentEx.prompt}
              </h2>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-2.5">
                  {currentEx.pairs.map((p) => {
                    const isMatched = matchedIds.includes(p.id);
                    const isSelected = selectedLeftId === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        disabled={isMatched || checkedStatus !== "idle"}
                        onClick={() => setSelectedLeftId(p.id)}
                        className={`w-full rounded-2xl border-2 px-4 py-3.5 text-left text-xs font-bold transition sm:text-sm ${
                          isMatched
                            ? "border-emerald-400/50 bg-emerald-50/70 text-emerald-700 opacity-70 dark:bg-emerald-950/40 dark:text-emerald-300"
                            : isSelected
                              ? "border-[#2563EB] bg-blue-50 text-[#2563EB] ring-2 ring-[#2563EB]/20 dark:border-[#22D3EE] dark:bg-[#17284E] dark:text-[#22D3EE]"
                              : "border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-[#0B1224] dark:text-white"
                        }`}
                      >
                        {p.left}
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-2.5">
                  {shuffledRightPairs.map((p) => {
                    const isMatched = matchedIds.includes(p.id);
                    const isErr = matchErrorId === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        disabled={isMatched || !selectedLeftId || checkedStatus !== "idle"}
                        onClick={() => handleRightCardClick(p.id)}
                        className={`w-full rounded-2xl border-2 px-4 py-3.5 text-left text-xs font-semibold transition sm:text-sm ${
                          isMatched
                            ? "border-emerald-400/50 bg-emerald-50/70 text-emerald-700 opacity-70 dark:bg-emerald-950/40 dark:text-emerald-300"
                            : isErr
                              ? "border-rose-500 bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-200"
                              : selectedLeftId
                                ? "border-cyan-300 bg-cyan-50/40 hover:border-[#2563EB] dark:border-cyan-900/50 dark:bg-[#132242] dark:text-slate-100"
                                : "border-slate-200 bg-slate-50/60 text-slate-600 dark:border-slate-800 dark:bg-[#0B1224] dark:text-slate-300"
                        }`}
                      >
                        {p.right}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Feedback Banner + Action Button */}
          <div className="mt-7 border-t border-slate-100 pt-5 dark:border-slate-800">
            {checkedStatus !== "idle" && currentEx.kind !== "teach" && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className={`mb-4 rounded-2xl border p-4 text-sm ${
                  checkedStatus === "correct"
                    ? "border-emerald-300 bg-emerald-50 text-emerald-950 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-200"
                    : "border-rose-300 bg-rose-50 text-rose-950 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-200"
                }`}
              >
                <p className="flex items-center gap-2 font-extrabold">
                  {checkedStatus === "correct" ? (
                    <>
                      <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                      Barakalla! To‘g‘ri javob
                    </>
                  ) : (
                    <>
                      <XCircle className="h-5 w-5 text-rose-600 dark:text-rose-400" />
                      Diqqat! Dars oxirida qayta mashq qilamiz
                    </>
                  )}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed opacity-90">
                  {currentEx.explanation}
                </p>
              </motion.div>
            )}

            <div className="flex justify-end">
              {currentEx.kind === "teach" || checkedStatus !== "idle" ? (
                <button
                  type="button"
                  onClick={advanceNext}
                  className={`inline-flex w-full items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-extrabold text-white shadow-md sm:w-auto ${
                    checkedStatus === "wrong"
                      ? "bg-rose-600 hover:bg-rose-700"
                      : "bg-gradient-to-r from-[#10B981] to-[#059669] hover:opacity-95"
                  }`}
                >
                  {currentEx.kind === "teach" ? "Tushundim, davom etish" : "Keyingisi"}
                  <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!canCheck}
                  onClick={handleCheck}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#2563EB] to-[#0284C7] px-7 py-3.5 text-sm font-extrabold text-white shadow-md transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
                >
                  Tekshirish
                </button>
              )}
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
