import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Loader2,
  Maximize2,
  Minimize2,
  Save,
  Shield,
  StickyNote,
  Volume2,
  VolumeX,
  XCircle,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ExamContentGuard } from "../components/ExamContentGuard";
import { QuestionComments } from "../components/QuestionComments";
import { RoadSignGraphic } from "../components/RoadSignGraphic";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { useUISettings } from "../context/UISettingsContext";
import { api, getApiErrorMessage } from "../lib/api";
import type { TestSession } from "../types/api";

function formatTime(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

const KNOWN_SIGNS: Array<{ code: string; groupKey: string }> = [
  { code: "1.1", groupKey: "warning" },
  { code: "1.2", groupKey: "warning" },
  { code: "1.6", groupKey: "warning" },
  { code: "1.7", groupKey: "warning" },
  { code: "1.8", groupKey: "warning" },
  { code: "1.11.1", groupKey: "warning" },
  { code: "1.15", groupKey: "warning" },
  { code: "1.22", groupKey: "warning" },
  { code: "1.23", groupKey: "warning" },
  { code: "1.25", groupKey: "warning" },
  { code: "2.1", groupKey: "priority" },
  { code: "2.2", groupKey: "priority" },
  { code: "2.4", groupKey: "priority" },
  { code: "2.5", groupKey: "priority" },
  { code: "2.6", groupKey: "priority" },
  { code: "2.7", groupKey: "priority" },
  { code: "3.1", groupKey: "prohibitory" },
  { code: "3.2", groupKey: "prohibitory" },
  { code: "3.18.1", groupKey: "prohibitory" },
  { code: "3.18.2", groupKey: "prohibitory" },
  { code: "3.19", groupKey: "prohibitory" },
  { code: "3.20", groupKey: "prohibitory" },
  { code: "3.24", groupKey: "prohibitory" },
  { code: "3.27", groupKey: "prohibitory" },
  { code: "3.28", groupKey: "prohibitory" },
  { code: "3.31", groupKey: "prohibitory" },
  { code: "4.1.1", groupKey: "mandatory" },
  { code: "4.1.2", groupKey: "mandatory" },
  { code: "4.3", groupKey: "mandatory" },
  { code: "5.1", groupKey: "information" },
  { code: "5.5", groupKey: "information" },
  { code: "5.15", groupKey: "information" },
  { code: "5.16.1", groupKey: "information" },
  { code: "5.22", groupKey: "information" },
  { code: "5.31", groupKey: "information" },
  { code: "6.1", groupKey: "service" },
  { code: "7.13", groupKey: "additional" },
];

function detectSignInQuestion(text: string) {
  for (const s of KNOWN_SIGNS) {
    const escaped = s.code.replace(/\./g, "\\.");
    if (new RegExp(`(^|\\s)${escaped}(\\s|«|,|$)`).test(text)) {
      return s;
    }
  }
  return null;
}

export function TestRunnerPage() {
  const { testId } = useParams<{ testId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();
  const { examLayout } = useUISettings();

  const [session, setSession] = useState<TestSession | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [submittingAnswer, setSubmittingAnswer] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [showFinishModal, setShowFinishModal] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<number>>(new Set());
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteText, setNoteText] = useState("");
  const [savingNote, setSavingNote] = useState(false);

  const playBeep = useCallback(
    (freq = 520) => {
      if (!soundEnabled) return;
      try {
        const ctx = new AudioContext();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.frequency.value = freq;
        gain.gain.value = 0.05;
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.08);
      } catch {
        // ignore
      }
    },
    [soundEnabled]
  );

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      void document.documentElement
        .requestFullscreen()
        .then(() => setIsFullscreen(true))
        .catch(() => {});
    } else {
      void document
        .exitFullscreen()
        .then(() => setIsFullscreen(false))
        .catch(() => {});
    }
  };

  const toggleBookmark = async (questionId: number) => {
    if (!user) {
      showToast("Xatcho‘pga saqlash uchun tizimga kiring.", "info");
      return;
    }
    const isSaved = bookmarkedIds.has(questionId);
    try {
      if (isSaved) {
        await api.delete(`/bookmarks/${questionId}`);
        setBookmarkedIds((prev) => {
          const next = new Set(prev);
          next.delete(questionId);
          return next;
        });
        showToast("Xatcho‘pdan olib tashlandi.", "info");
      } else {
        await api.post(`/bookmarks/${questionId}`);
        setBookmarkedIds((prev) => new Set(prev).add(questionId));
        showToast("Savol xatcho‘pga saqlandi.", "success");
      }
    } catch {
      showToast("Xatcho‘pni yangilab bo‘lmadi.", "error");
    }
  };

  const fetchTest = useCallback(async () => {
    if (!testId) return;
    try {
      const res = await api.get<TestSession>(`/tests/${testId}`);
      if (res.data.status === "FINISHED") {
        navigate(`/results/${testId}`, { replace: true });
        return;
      }
      setSession(res.data);
      setRemainingSeconds(res.data.remainingSeconds);
    } catch (err) {
      setError(getApiErrorMessage(err, "Testni yuklab bo‘lmadi."));
    } finally {
      setLoading(false);
    }
  }, [testId, navigate]);

  useEffect(() => {
    document.title = "Test jarayoni — AvtoIQ";
    void fetchTest();
  }, [fetchTest]);

  // Load personal note when changing question
  useEffect(() => {
    if (!user || !session) return;
    const q = session.questions[currentIndex];
    if (!q) return;
    setNoteOpen(false);
    setNoteText("");
    api
      .get<{ note: string }>(`/notes/${q.id}`)
      .then((res) => {
        if (res.data.note) setNoteText(res.data.note);
      })
      .catch(() => {});
  }, [currentIndex, session, user]);

  const handleSaveNote = async () => {
    if (!user || !session || !noteText.trim()) return;
    const q = session.questions[currentIndex];
    setSavingNote(true);
    try {
      await api.put(`/notes/${q.id}`, { note: noteText.trim() });
      showToast("Shaxsiy eslatma saqlandi.", "success");
    } catch (err) {
      showToast(getApiErrorMessage(err, "Eslatmani saqlab bo‘lmadi."), "error");
    } finally {
      setSavingNote(false);
    }
  };

  const handleFinishTest = useCallback(
    async (auto = false) => {
      if (!testId || finishing) return;
      setFinishing(true);
      try {
        await api.post(`/tests/${testId}/finish`);
        if (auto) {
          showToast("Vaqt tugadi. Test avtomatik yakunlandi.", "info");
        }
        navigate(`/results/${testId}`, { replace: true });
      } catch (err) {
        showToast(
          getApiErrorMessage(err, "Testni yakunlashda xatolik."),
          "error"
        );
        setFinishing(false);
      }
    },
    [testId, finishing, navigate, showToast]
  );

  useEffect(() => {
    if (remainingSeconds === null) return;
    if (remainingSeconds <= 0) {
      void handleFinishTest(true);
      return;
    }
    const interval = setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          clearInterval(interval);
          void handleFinishTest(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [remainingSeconds, handleFinishTest]);

  const handleSelectOption = useCallback(
    async (optionId: "A" | "B" | "C" | "D") => {
      if (!session || !testId || submittingAnswer) return;
      const currentQuestion = session.questions[currentIndex];
      if (!currentQuestion) return;

      setSubmittingAnswer(true);
      try {
        const res = await api.post<{
          saved: boolean;
          questionId: number;
          selectedAnswer: "A" | "B" | "C" | "D";
          autoFinished?: boolean;
          isCorrect?: boolean;
          correctOption?: "A" | "B" | "C" | "D";
          explanation?: string;
        }>(`/tests/${testId}/answer`, {
          questionId: currentQuestion.id,
          selectedAnswer: optionId,
        });

        setSession((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            questions: prev.questions.map((q, idx) =>
              idx === currentIndex
                ? {
                    ...q,
                    selectedAnswer: res.data.selectedAnswer,
                    isCorrect: res.data.isCorrect,
                    correctOption: res.data.correctOption,
                    explanation: res.data.explanation,
                  }
                : q
            ),
          };
        });
        playBeep(res.data.isCorrect === false ? 260 : 620);

        if (res.data.autoFinished) {
          showToast(
            "Qat’iy rejim: 3 ta xato qilindi! Imtihon yakunlandi.",
            "error"
          );
          navigate(`/results/${testId}`, { replace: true });
        }
      } catch (err) {
        showToast(
          getApiErrorMessage(err, "Javobni saqlashda xatolik yuz berdi."),
          "error"
        );
      } finally {
        setSubmittingAnswer(false);
      }
    },
    [session, testId, submittingAnswer, currentIndex, showToast, playBeep, navigate]
  );

  useEffect(() => {
    if (!session || showFinishModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      )
        return;
      const key = e.key.toUpperCase();
      if (key === "1" || key === "A") void handleSelectOption("A");
      else if (key === "2" || key === "B") void handleSelectOption("B");
      else if (key === "3" || key === "C") void handleSelectOption("C");
      else if (key === "4" || key === "D") void handleSelectOption("D");
      else if (e.key === "ArrowLeft")
        setCurrentIndex((i) => Math.max(0, i - 1));
      else if (e.key === "ArrowRight")
        setCurrentIndex((i) => Math.min(session.questions.length - 1, i + 1));
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [session, showFinishModal, handleSelectOption]);

  if (loading) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-brand-600" />
        <p className="text-sm text-slate-500">Test yuklanmoqda...</p>
      </div>
    );
  }

  if (error || !session) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-rose-500" />
        <h2 className="mt-3 text-lg font-bold text-slate-900 dark:text-white">
          {error || "Test topilmadi"}
        </h2>
        <button
          type="button"
          onClick={() => navigate("/tests")}
          className="mt-5 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white"
        >
          Testlar sahifasiga qaytish
        </button>
      </div>
    );
  }

  const isExam =
    session.type === "EXAM" ||
    session.type === "A1_EXAM" ||
    session.type === "TICKET";
  const currentQ = session.questions[currentIndex];
  const detectedSign = detectSignInQuestion(currentQ.question);
  const answeredCount = session.questions.filter(
    (q) => q.selectedAnswer !== null
  ).length;
  const unansweredCount = session.totalQuestions - answeredCount;
  const progressPct = Math.round((answeredCount / session.totalQuestions) * 100);

  return (
    <div
      className={`mx-auto px-4 pb-24 pt-6 sm:px-6 sm:pb-10 lg:px-8 ${
        examLayout === "focused" ? "max-w-3xl" : "max-w-5xl"
      }`}
    >
      {/* Top Exam Bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white">
            <Shield className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900 dark:text-white">
              {session.type === "TICKET"
                ? `Bilet #${session.ticketNumber}`
                : session.type === "EXAM"
                ? "Nazariy imtihon (Standart)"
                : session.type === "A1_EXAM"
                ? "Nazariy imtihon (A1 toifa)"
                : "Mashq testi"}
              {session.strictMode && (
                <span className="ml-2 rounded-md bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                  QAT’IY
                </span>
              )}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Savol {currentIndex + 1} / {session.totalQuestions} • Javob
              berilgan: {answeredCount}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSoundEnabled((s) => !s)}
            title="Ovozli effektlar"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-300"
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4" />
            ) : (
              <VolumeX className="h-4 w-4" />
            )}
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            title="To‘liq ekran"
            className="hidden h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 sm:flex dark:border-slate-800 dark:bg-slate-800 dark:text-slate-300"
          >
            {isFullscreen ? (
              <Minimize2 className="h-4 w-4" />
            ) : (
              <Maximize2 className="h-4 w-4" />
            )}
          </button>
          {remainingSeconds !== null && (
            <div
              className={`flex items-center gap-2 rounded-xl px-4 py-2 font-mono text-sm font-bold tabular-nums ${
                remainingSeconds <= 180
                  ? "bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                  : "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100"
              }`}
            >
              <Clock className="h-4 w-4" />
              {formatTime(remainingSeconds)}
            </div>
          )}
          <button
            type="button"
            onClick={() => setShowFinishModal(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-700"
          >
            <Flag className="h-4 w-4" />
            <span className="hidden sm:inline">Testni yakunlash</span>
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="mb-6 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
        <motion.div
          className="h-full bg-brand-600"
          initial={{ width: 0 }}
          animate={{ width: `${progressPct}%` }}
          transition={{ duration: 0.25 }}
        />
      </div>

      <div
        className={`grid grid-cols-1 gap-6 ${
          examLayout === "split" || examLayout === "split-left"
            ? "lg:grid-cols-3"
            : ""
        }`}
      >
        {/* Main Question Area */}
        <div
          className={
            examLayout === "split" || examLayout === "split-left"
              ? "lg:col-span-2"
              : ""
          }
        >
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex items-center justify-between gap-2">
              <span className="rounded-lg bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 dark:bg-brand-950/60 dark:text-brand-300">
                {currentQ.category?.name || "YHQ"}
              </span>
              <div className="flex items-center gap-2">
                {user && (
                  <button
                    type="button"
                    onClick={() => setNoteOpen((p) => !p)}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                      noteText
                        ? "bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300"
                        : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    <StickyNote className="h-3.5 w-3.5" />
                    Eslatma
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void toggleBookmark(currentQ.id)}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                    bookmarkedIds.has(currentQ.id)
                      ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                  }`}
                >
                  <Bookmark className="h-3.5 w-3.5" />
                  {bookmarkedIds.has(currentQ.id) ? "Saqlangan" : "Saqlash"}
                </button>
                <span className="font-mono text-xs font-medium text-slate-400">
                  #{currentQ.id}
                </span>
              </div>
            </div>

            <ExamContentGuard label="Savol va javoblar himoyalangan">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                <h2 className="flex-1 text-lg font-bold leading-snug text-slate-900 sm:text-xl dark:text-white">
                  {currentIndex + 1}. {currentQ.question}
                </h2>
                {detectedSign && (
                  <div className="shrink-0 self-center rounded-2xl border border-slate-100 bg-slate-50 p-2.5 dark:border-slate-800 dark:bg-slate-950">
                    <RoadSignGraphic
                      code={detectedSign.code}
                      groupKey={detectedSign.groupKey}
                      size={72}
                    />
                  </div>
                )}
              </div>

              {currentQ.image && (
                <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800">
                  <img
                    src={currentQ.image}
                    alt="Savol rasmi"
                    className="max-h-64 w-full bg-slate-50 object-contain dark:bg-slate-950"
                  />
                </div>
              )}

              {/* Personal Question Note Box */}
              {noteOpen && user && (
                <div className="mt-4 rounded-2xl border border-brand-200 bg-brand-50/40 p-3.5 dark:border-brand-900/50 dark:bg-brand-950/20">
                  <textarea
                    rows={2}
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    placeholder="O‘zingiz uchun qisqa eslatma yozing..."
                    className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-xs text-slate-900 outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                  <div className="mt-2 flex justify-end">
                    <button
                      type="button"
                      disabled={savingNote}
                      onClick={() => void handleSaveNote()}
                      className="inline-flex items-center gap-1 rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700"
                    >
                      <Save className="h-3.5 w-3.5" />
                      Saqlash
                    </button>
                  </div>
                </div>
              )}

              <div className="mt-6 space-y-3">
                {currentQ.options.map((opt, oIdx) => {
                  const isSelected = currentQ.selectedAnswer === opt.id;
                  const hasFeedback =
                    !isExam && currentQ.correctOption !== undefined;
                  const isCorrectOpt =
                    hasFeedback && currentQ.correctOption === opt.id;
                  const isWrongSelected =
                    hasFeedback && isSelected && !currentQ.isCorrect;

                  let btnStyle =
                    "border-slate-200 bg-slate-50/70 text-slate-900 hover:border-brand-400 hover:bg-brand-50/40 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-100 dark:hover:border-brand-700";

                  if (isCorrectOpt) {
                    btnStyle =
                      "border-emerald-500 bg-emerald-50 text-emerald-950 dark:border-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-100";
                  } else if (isWrongSelected) {
                    btnStyle =
                      "border-rose-500 bg-rose-50 text-rose-950 dark:border-rose-600 dark:bg-rose-950/50 dark:text-rose-100";
                  } else if (isSelected) {
                    btnStyle =
                      "border-brand-600 bg-brand-50 text-brand-950 ring-2 ring-brand-500/20 dark:border-brand-500 dark:bg-brand-950/60 dark:text-white";
                  }

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={submittingAnswer}
                      onClick={() => void handleSelectOption(opt.id)}
                      className={`flex w-full items-center gap-3.5 rounded-2xl border p-4 text-left transition ${btnStyle}`}
                    >
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-mono text-sm font-bold ${
                          isSelected
                            ? "bg-brand-600 text-white"
                            : "bg-white text-slate-700 shadow-sm dark:bg-slate-800 dark:text-slate-200"
                        }`}
                      >
                        {opt.id}
                      </span>
                      <span className="flex-1 text-sm font-medium leading-relaxed sm:text-base">
                        {opt.text}
                      </span>
                      <span className="hidden rounded-md bg-slate-200/70 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-500 sm:inline dark:bg-slate-800 dark:text-slate-400">
                        {oIdx + 1}
                      </span>
                      {isCorrectOpt && (
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                      )}
                      {isWrongSelected && (
                        <XCircle className="h-5 w-5 shrink-0 text-rose-600" />
                      )}
                    </button>
                  );
                })}
              </div>

              {!isExam && currentQ.explanation && (
                <>
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`mt-6 rounded-2xl border p-4 text-sm ${
                      currentQ.isCorrect
                        ? "border-emerald-200 bg-emerald-50/70 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"
                        : "border-amber-200 bg-amber-50/70 text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200"
                    }`}
                  >
                    <p className="font-bold">
                      {currentQ.isCorrect
                        ? "To‘g‘ri javob!"
                        : `Noto‘g‘ri. To‘g‘ri javob: ${currentQ.correctOption}`}
                    </p>
                    <p className="mt-1 leading-relaxed">{currentQ.explanation}</p>
                  </motion.div>
                  <QuestionComments questionId={currentQ.id} />
                </>
              )}
            </ExamContentGuard>

            {/* Desktop Prev / Next Navigation */}
            <div className="mt-8 hidden items-center justify-between gap-3 border-t border-slate-100 pt-5 sm:flex dark:border-slate-800">
              <button
                type="button"
                disabled={currentIndex === 0}
                onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <ChevronLeft className="h-4 w-4" />
                Oldingi
              </button>

              <span className="text-xs text-slate-400">
                Tezkor tugmalar: 1–4 yoki A–D, ← / →
              </span>

              {currentIndex < session.questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() =>
                    setCurrentIndex((i) =>
                      Math.min(session.questions.length - 1, i + 1)
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 dark:bg-brand-600 dark:hover:bg-brand-700"
                >
                  Keyingi
                  <ChevronRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowFinishModal(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
                >
                  Yakunlash
                  <Flag className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Question Number Navigation Panel */}
        <div
          className={
            examLayout === "focused"
              ? "hidden"
              : examLayout === "split-left"
              ? "lg:order-first lg:col-span-1"
              : examLayout === "split"
              ? "lg:col-span-1"
              : ""
          }
        >
          <div className="sticky top-24 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Savollar navigatsiyasi
            </h3>
            <div
              className={`mt-4 grid gap-2 ${
                examLayout === "split" || examLayout === "split-left"
                  ? "grid-cols-5"
                  : "grid-cols-5 sm:grid-cols-10"
              }`}
            >
              {session.questions.slice(0, 100).map((q, idx) => {
                const isCurrent = idx === currentIndex;
                const isAnswered = q.selectedAnswer !== null;

                let cellStyle =
                  "border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300";
                if (!isExam && q.correctOption !== undefined) {
                  cellStyle = q.isCorrect
                    ? "border-emerald-500 bg-emerald-500 text-white"
                    : "border-rose-500 bg-rose-500 text-white";
                } else if (isAnswered) {
                  cellStyle = "border-brand-600 bg-brand-600 text-white";
                }

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    className={`flex h-10 items-center justify-center rounded-xl border font-mono text-xs font-bold transition ${cellStyle} ${
                      isCurrent
                        ? "ring-2 ring-slate-900 ring-offset-2 dark:ring-white dark:ring-offset-slate-900"
                        : ""
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded bg-brand-600" />
                <span>Javob belgilangan ({answeredCount})</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded border border-slate-300 bg-slate-100 dark:border-slate-700 dark:bg-slate-800" />
                <span>Javob berilmagan ({unansweredCount})</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Sticky Bottom Navigation */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur-md sm:hidden dark:border-slate-800 dark:bg-slate-950/95">
        <button
          type="button"
          disabled={currentIndex === 0}
          onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold disabled:opacity-40 dark:border-slate-700"
        >
          <ChevronLeft className="h-4 w-4" />
          Oldingi
        </button>
        <span className="font-mono text-xs font-bold">
          {currentIndex + 1} / {session.totalQuestions}
        </span>
        {currentIndex < session.questions.length - 1 ? (
          <button
            type="button"
            onClick={() =>
              setCurrentIndex((i) =>
                Math.min(session.questions.length - 1, i + 1)
              )
            }
            className="inline-flex items-center gap-1 rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white"
          >
            Keyingi
            <ChevronRight className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setShowFinishModal(true)}
            className="inline-flex items-center gap-1 rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white"
          >
            Yakunlash
            <Flag className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Finish Confirmation Modal */}
      <AnimatePresence>
        {showFinishModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
            >
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                Testni yakunlaysizmi?
              </h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                Yakunlangandan so‘ng javoblarni o‘zgartirib bo‘lmaydi.
              </p>

              <div className="mt-5 space-y-2.5 rounded-2xl bg-slate-50 p-4 text-sm dark:bg-slate-950/60">
                <div className="flex justify-between">
                  <span className="text-slate-600 dark:text-slate-400">
                    Javob berilgan:
                  </span>
                  <span className="font-bold text-emerald-600">
                    {answeredCount} ta
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600 dark:text-slate-400">
                    Javobsiz:
                  </span>
                  <span className="font-bold text-rose-600">
                    {unansweredCount} ta
                  </span>
                </div>
                {remainingSeconds !== null && (
                  <div className="flex justify-between">
                    <span className="text-slate-600 dark:text-slate-400">
                      Qolgan vaqt:
                    </span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                      {formatTime(remainingSeconds)}
                    </span>
                  </div>
                )}
              </div>

              <div className="mt-6 flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowFinishModal(false)}
                  className="flex-1 rounded-xl border border-slate-200 bg-white py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  Davom etish
                </button>
                <button
                  type="button"
                  disabled={finishing}
                  onClick={() => void handleFinishTest(false)}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand-600 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
                >
                  {finishing && <Loader2 className="h-4 w-4 animate-spin" />}
                  Yakunlash
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
