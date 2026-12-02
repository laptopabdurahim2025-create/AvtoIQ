import {
  BookOpen,
  Calendar,
  CheckCircle2,
  Eye,
  Flame,
  Layers,
  Loader2,
  Play,
  Sparkles,
  Target,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ExamContentGuard } from "../components/ExamContentGuard";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { api, getApiErrorMessage } from "../lib/api";
import type { TestSession } from "../types/api";

interface RoadmapData {
  examDate: string | null;
  daysLeft: number | null;
  dailyGoal: number;
  dueCount: number;
  recommendedTicketsPerDay: number;
  weakestCategories: Array<{
    id: number;
    name: string;
    totalQuestions: number;
    answered: number;
    accuracy: number;
  }>;
  boxes: Array<{ box: number; count: number }>;
}

interface SrsCard {
  questionId: number;
  box: number;
  intervalDays: number;
  repetitions: number;
  lapses: number;
  source: "SRS" | "WRONG" | "NEW";
  question: {
    id: number;
    categoryId: number;
    category: { id: number; name: string };
    question: string;
    options: Array<{ id: string; text: string }>;
    image: string | null;
  };
}

export function StudyPlanPage() {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [roadmap, setRoadmap] = useState<RoadmapData | null>(null);
  const [cards, setCards] = useState<SrsCard[]>([]);
  const [totalInSrs, setTotalInSrs] = useState(0);
  const [totalMastered, setTotalMastered] = useState(0);
  const [loading, setLoading] = useState(true);

  const [examDateInput, setExamDateInput] = useState("");
  const [savingDate, setSavingDate] = useState(false);

  // Active SRS Session State
  const [cardIdx, setCardIdx] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<string | null>(null);
  const [revealed, setRevealed] = useState<{
    correctOption: string;
    explanation: string;
  } | null>(null);
  const [grading, setGrading] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [rRes, dRes] = await Promise.all([
        api.get<RoadmapData>("/srs/roadmap"),
        api.get<{
          dueCount: number;
          totalInSrs: number;
          totalMastered: number;
          cards: SrsCard[];
        }>("/srs/due"),
      ]);
      setRoadmap(rRes.data);
      setExamDateInput(rRes.data.examDate || "");
      setCards(dRes.data.cards);
      setTotalInSrs(dRes.data.totalInSrs);
      setTotalMastered(dRes.data.totalMastered);
      setCardIdx(0);
      setSelectedOpt(null);
      setRevealed(null);
    } catch (err) {
      showToast(getApiErrorMessage(err, "O‘quv rejasini yuklab bo‘lmadi."), "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    document.title = "Aqlli O‘quv Rejasi (SRS) — AvtoIQ";
    if (user) void loadData();
  }, [user, loadData]);

  const handleSaveExamDate = async () => {
    setSavingDate(true);
    try {
      await api.put("/srs/exam-date", {
        examDate: examDateInput.trim() || null,
      });
      await refreshUser();
      await loadData();
      showToast("Imtihon sanasi va kunlik reja yangilandi!", "success");
    } catch (err) {
      showToast(getApiErrorMessage(err, "Sanani saqlab bo‘lmadi."), "error");
    } finally {
      setSavingDate(false);
    }
  };

  const handleReveal = async (pickedOpt?: string) => {
    const cur = cards[cardIdx];
    if (!cur) return;
    if (pickedOpt) setSelectedOpt(pickedOpt);
    if (revealed) return;
    try {
      const res = await api.post<{ correctOption: string; explanation: string }>(
        `/srs/reveal/${cur.questionId}`
      );
      setRevealed(res.data);
    } catch (err) {
      showToast(getApiErrorMessage(err, "Javobni ochib bo‘lmadi."), "error");
    }
  };

  const handleGrade = async (quality: 0 | 1 | 2 | 3) => {
    const cur = cards[cardIdx];
    if (!cur) return;
    setGrading(true);
    try {
      const res = await api.post<{
        review: { box: number; intervalDays: number };
      }>("/srs/review", {
        questionId: cur.questionId,
        quality,
      });
      showToast(
        `Quti #${res.data.review.box} • Keyingi takrorlash: ${res.data.review.intervalDays} kundan so‘ng (+5 XP)`,
        "success"
      );
      await refreshUser();
      if (cardIdx + 1 >= cards.length) {
        await loadData();
      } else {
        setCardIdx((i) => i + 1);
        setSelectedOpt(null);
        setRevealed(null);
      }
    } catch (err) {
      showToast(getApiErrorMessage(err, "Bahoni saqlab bo‘lmadi."), "error");
    } finally {
      setGrading(false);
    }
  };

  const startWeakCategoryPractice = async (categoryId: number) => {
    try {
      const res = await api.post<TestSession>("/tests/practice/start", {
        type: "CATEGORY",
        categoryId,
        count: 15,
      });
      navigate(`/test/${res.data.id}`);
    } catch (err) {
      showToast(getApiErrorMessage(err, "Testni boshlab bo‘lmadi."), "error");
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[65vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-brand-600" />
      </div>
    );
  }

  const currentCard = cards[cardIdx];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-lg shadow-brand-600/25">
            <Calendar className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
              Aqlli O‘quv Rejasi & SRS Takrorlash
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Unutilishi mumkin bo‘lgan savollarni intervalli takrorlash (Leitner qutilari) bilan mustahkamlang.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <input
            type="date"
            value={examDateInput}
            onChange={(e) => setExamDateInput(e.target.value)}
            className="rounded-xl bg-slate-50 px-3 py-1.5 text-xs font-semibold outline-none dark:bg-slate-800"
          />
          <button
            type="button"
            disabled={savingDate}
            onClick={() => void handleSaveExamDate()}
            className="rounded-xl bg-brand-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-brand-700"
          >
            {savingDate ? "..." : "Imtihon sanam"}
          </button>
        </div>
      </div>

      {/* Top Roadmap Cards */}
      <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold text-slate-500">Imtihongacha qoldi</p>
          <p className="mt-2 font-mono text-2xl font-black text-brand-600">
            {roadmap?.daysLeft !== null && roadmap?.daysLeft !== undefined
              ? `${roadmap.daysLeft} kun`
              : "Belgilanmagan"}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            Tavsiya: kuniga {roadmap?.recommendedTicketsPerDay ?? 2} ta bilet
          </p>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold text-slate-500">Bugungi navbat</p>
          <p className="mt-2 font-mono text-2xl font-black text-amber-600">
            {cards.length} savol
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            Jami SRS bazada: {totalInSrs} ta
          </p>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold text-slate-500">To‘liq o‘zlashtirilgan</p>
          <p className="mt-2 font-mono text-2xl font-black text-emerald-600">
            {totalMastered} ta
          </p>
          <p className="mt-1 text-[11px] text-slate-400">4–5-qutilardagi mustahkam bilim</p>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold text-slate-500">Leitner qutilari (1–5)</p>
          <div className="mt-3 flex items-end gap-1.5">
            {(roadmap?.boxes ?? []).map((b) => (
              <div key={b.box} className="flex flex-1 flex-col items-center">
                <div className="w-full rounded-t-md bg-brand-100 dark:bg-brand-950">
                  <div
                    style={{ height: `${Math.max(6, Math.min(36, b.count * 3))}px` }}
                    className="w-full rounded-t-md bg-brand-600"
                  />
                </div>
                <span className="mt-1 font-mono text-[10px] font-bold">B{b.box}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Main SRS Card Session */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 lg:col-span-8 dark:border-slate-800 dark:bg-slate-900">
          {!currentCard ? (
            <div className="py-12 text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
              <h2 className="mt-3 text-xl font-bold">Bugungi SRS takrorlash tugadi!</h2>
              <button
                type="button"
                onClick={() => void loadData()}
                className="mt-4 rounded-xl bg-brand-600 px-5 py-2.5 text-xs font-bold text-white"
              >
                Yangi kartochkalarni yuklash
              </button>
            </div>
          ) : (
            <ExamContentGuard label="O‘quv reja savollari himoyalangan">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded-lg bg-brand-50 px-2.5 py-1 text-xs font-bold text-brand-700 dark:bg-brand-950 dark:text-brand-300">
                    {currentCard.question.category.name}
                  </span>
                  <span className="rounded-lg bg-amber-50 px-2.5 py-1 font-mono text-xs font-bold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                    Quti #{currentCard.box}
                  </span>
                  <span className="rounded-lg bg-slate-100 px-2 py-1 text-[10px] font-bold uppercase text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    {currentCard.source === "WRONG"
                      ? "Xato qilingan"
                      : currentCard.source === "NEW"
                      ? "Yangi savol"
                      : "Takrorlash"}
                  </span>
                </div>
                <span className="font-mono text-xs font-bold text-slate-400">
                  {cardIdx + 1} / {cards.length}
                </span>
              </div>

              <h2 className="text-lg font-bold leading-snug text-slate-900 sm:text-xl dark:text-white">
                #{currentCard.question.id}. {currentCard.question.question}
              </h2>

              {currentCard.question.image && (
                <img
                  src={currentCard.question.image}
                  alt="Savol rasmi"
                  className="mt-4 max-h-56 w-full rounded-2xl border border-slate-200 bg-slate-50 object-contain dark:border-slate-800 dark:bg-slate-950"
                />
              )}

              <div className="mt-5 space-y-2.5">
                {currentCard.question.options.map((opt) => {
                  const isSelected = selectedOpt === opt.id;
                  const isCorrect = revealed?.correctOption === opt.id;
                  const isWrong = revealed && isSelected && !isCorrect;
                  let cls =
                    "border-slate-200 bg-slate-50 text-slate-900 hover:border-brand-400 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100";
                  if (revealed) {
                    if (isCorrect) cls = "border-emerald-500 bg-emerald-50 text-emerald-950 dark:bg-emerald-950/60 dark:text-emerald-200";
                    else if (isWrong) cls = "border-rose-500 bg-rose-50 text-rose-950 dark:bg-rose-950/60 dark:text-rose-200";
                  }
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => void handleReveal(opt.id)}
                      className={`flex w-full items-center gap-3 rounded-2xl border p-3.5 text-left text-xs font-semibold transition sm:text-sm ${cls}`}
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white font-mono font-bold text-slate-700 shadow-sm dark:bg-slate-800 dark:text-slate-200">
                        {opt.id}
                      </span>
                      <span>{opt.text}</span>
                    </button>
                  );
                })}
              </div>

              {!revealed ? (
                <button
                  type="button"
                  onClick={() => void handleReveal()}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl border border-brand-300 bg-brand-50 px-5 py-2.5 text-xs font-bold text-brand-700 hover:bg-brand-100 dark:border-brand-700 dark:bg-brand-950/50 dark:text-brand-300 dark:hover:bg-brand-900/60"
                >
                  <Eye className="h-4 w-4" />
                  To‘g‘ri javob va izohni ko‘rish
                </button>
              ) : (
                <div className="mt-5 space-y-4">
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs leading-relaxed text-emerald-950 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-100">
                    <p className="font-bold">To‘g‘ri javob: {revealed.correctOption}</p>
                    <p className="mt-1">{revealed.explanation}</p>
                  </div>

                  <div>
                    <p className="mb-2 text-xs font-bold text-slate-500">
                      Qanchalik oson esladingiz? (Takrorlash oralig‘ini tanlang)
                    </p>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {[
                        { q: 0 as const, label: "Qayta (1 kun)", cls: "bg-rose-600 text-white" },
                        { q: 1 as const, label: "Qiyin", cls: "bg-amber-500 text-white" },
                        { q: 2 as const, label: "Yaxshi (+XP)", cls: "bg-brand-600 text-white" },
                        { q: 3 as const, label: "Juda oson", cls: "bg-emerald-600 text-white" },
                      ].map((btn) => (
                        <button
                          key={btn.q}
                          type="button"
                          disabled={grading}
                          onClick={() => void handleGrade(btn.q)}
                          className={`rounded-xl py-2.5 text-xs font-bold shadow-sm transition hover:opacity-90 disabled:opacity-60 ${btn.cls}`}
                        >
                          {btn.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </ExamContentGuard>
          )}
        </div>

        {/* Weakest Categories Sidebar */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-4 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
            <Target className="h-4 w-4 text-rose-500" />
            Eng zaif mavzularingiz
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Imtihongacha shu bo‘limlarni ko‘proq mashq qilish tavsiya etiladi.
          </p>

          <div className="mt-4 space-y-3">
            {(roadmap?.weakestCategories ?? []).map((cat) => (
              <div
                key={cat.id}
                className="rounded-2xl border border-slate-100 bg-slate-50/80 p-3.5 dark:border-slate-800 dark:bg-slate-950/60"
              >
                <div className="flex items-start justify-between gap-2 text-xs">
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    {cat.name}
                  </span>
                  <span className="font-mono font-bold text-rose-600">
                    {cat.accuracy}%
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-slate-400">
                  {cat.answered} ta javob • {cat.totalQuestions} ta jami savol
                </p>
                <button
                  type="button"
                  onClick={() => void startWeakCategoryPractice(cat.id)}
                  className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-white py-2 text-xs font-bold text-brand-700 shadow-sm hover:bg-brand-50 dark:bg-slate-900 dark:text-brand-300"
                >
                  <Play className="h-3.5 w-3.5" />
                  15 ta savol mashq qilish
                </button>
              </div>
            ))}
          </div>

          <div className="mt-5 rounded-2xl border border-brand-200 bg-brand-50/60 p-4 text-xs dark:border-brand-900 dark:bg-brand-950/30">
            <p className="flex items-center gap-1.5 font-bold text-brand-800 dark:text-brand-200">
              <Sparkles className="h-4 w-4" />
              Leitner siri
            </p>
            <p className="mt-1 leading-relaxed text-brand-700 dark:text-brand-300">
              <Flame className="mr-1 inline h-3.5 w-3.5" />
              Har kuni kamida 10–15 daqiqa SRS takrorlash qilsangiz, 1200 savol uzoq muddatli xotiraga o‘tadi.
            </p>
            <button
              type="button"
              onClick={() => navigate("/tests")}
              className="mt-3 inline-flex items-center gap-1 font-bold underline"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <Layers className="h-3.5 w-3.5" />
              Barcha biletlarga o‘tish
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
