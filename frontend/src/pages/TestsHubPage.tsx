import {
  AlertTriangle,
  Award,
  BookOpen,
  Clock,
  Compass,
  Gamepad2,
  Gauge,
  Grid,
  Layers,
  Loader2,
  Play,
  ShieldAlert,
  Shuffle,
  Trophy,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { CategorySelect } from "../components/CategorySelect";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { useToast } from "../context/ToastContext";
import { api, getApiErrorMessage } from "../lib/api";
import type { Category, TestSession } from "../types/api";

interface TicketItem {
  ticketNumber: number;
  questionCount: number;
  locked: boolean;
  attempt: {
    bestScore: number;
    totalQuestions: number;
    passed: boolean | null;
  } | null;
}

export function TestsHubPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { t } = useLanguage();
  const { showToast } = useToast();

  const [categories, setCategories] = useState<Category[]>([]);
  const [tickets, setTickets] = useState<TicketItem[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number>(
    Number(searchParams.get("categoryId")) || 1
  );
  const [categoryCount, setCategoryCount] = useState<number>(10);
  const [randomCount, setRandomCount] = useState<number>(20);
  const [allShuffle, setAllShuffle] = useState<boolean>(false);
  const [strictMode, setStrictMode] = useState<boolean>(false);
  const [startingMode, setStartingMode] = useState<string | null>(null);
  const [showAllTickets, setShowAllTickets] = useState(false);

  useEffect(() => {
    document.title = "Test ishlash — AvtoIQ";
    api
      .get<{ categories: Category[] }>("/categories")
      .then((res) => {
        setCategories(res.data.categories);
        if (!searchParams.get("categoryId") && res.data.categories.length > 0) {
          setSelectedCategoryId(res.data.categories[0].id);
        }
      })
      .catch(() => {});

    api
      .get<{ tickets: TicketItem[] }>("/tests/tickets")
      .then((res) => {
        setTickets(res.data.tickets);
      })
      .catch(() => {});
  }, [searchParams, user]);

  const startExam = async (mode: "EXAM" | "A1_EXAM") => {
    setStartingMode(mode);
    try {
      const res = await api.post<TestSession>("/tests/start", {
        mode,
        strictMode,
      });
      navigate(`/test/${res.data.id}`);
    } catch (err) {
      showToast(getApiErrorMessage(err, "Imtihonni boshlab bo‘lmadi."), "error");
    } finally {
      setStartingMode(null);
    }
  };

  const startPractice = async (payload: {
    type:
      | "TICKET"
      | "CATEGORY"
      | "RANDOM"
      | "ALL"
      | "WRONG_ANSWERS"
      | "BLITZ"
      | "MARATHON";
    ticketNumber?: number;
    categoryId?: number;
    count?: number;
    shuffle?: boolean;
  }) => {
    setStartingMode(
      payload.ticketNumber ? `TICKET_${payload.ticketNumber}` : payload.type
    );
    try {
      const res = await api.post<TestSession>("/tests/practice/start", payload);
      navigate(`/test/${res.data.id}`);
    } catch (err) {
      showToast(getApiErrorMessage(err, "Mashqni boshlab bo‘lmadi."), "error");
    } finally {
      setStartingMode(null);
    }
  };

  const visibleTickets = showAllTickets ? tickets : tickets.slice(0, 15);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t("testsHubTitle")}
          </h1>
          <p className="mt-2 text-sm text-slate-600 sm:text-base dark:text-slate-400">
            {t("testsHubDesc")}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            to="/simulator"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-brand-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
          >
            <Compass className="h-3.5 w-3.5 text-brand-600" />
            Chorraha simulyatori
          </Link>
          <Link
            to="/dashboard-lights"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-brand-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
          >
            <Gauge className="h-3.5 w-3.5 text-amber-500" />
            Tablo chiroqlari
          </Link>
          <Link
            to="/arena"
            className="inline-flex items-center gap-1.5 rounded-xl border border-brand-300 bg-brand-50/70 px-3.5 py-2 text-xs font-semibold text-brand-700 hover:bg-brand-100 dark:border-brand-800 dark:bg-brand-950/60 dark:text-brand-300"
          >
            <Gamepad2 className="h-3.5 w-3.5" />
            Bilim Arena
          </Link>
          <Link
            to="/leaderboard"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-brand-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
          >
            <Trophy className="h-3.5 w-3.5 text-amber-500" />
            Reyting
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Standard Mixed Exam Card */}
        <div className="flex flex-col justify-between rounded-3xl border-2 border-brand-500/40 bg-gradient-to-br from-brand-50/80 to-white p-7 shadow-sm dark:border-brand-700/60 dark:from-brand-950/40 dark:to-slate-900">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-md shadow-brand-600/25">
                <Award className="h-6 w-6" />
              </div>
              <span className="rounded-full bg-brand-600 px-3 py-1 text-xs font-semibold text-white">
                Aralash Imtihon
              </span>
            </div>
            <h2 className="mt-5 text-2xl font-bold text-slate-900 dark:text-white">
              Nazariy imtihon simulyatsiyasi
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Barcha 11 kategoriyadan mutanosib aralashtirilgan 20 ta savol, 25
              daqiqa taymer va 18/20 o‘tish chegarasi.
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5 text-xs font-medium text-slate-700 dark:text-slate-300">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/80 px-3 py-1.5 dark:bg-slate-800">
                <BookOpen className="h-3.5 w-3.5 text-brand-600" />
                20 ta aralash savol
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/80 px-3 py-1.5 dark:bg-slate-800">
                <Clock className="h-3.5 w-3.5 text-brand-600" />
                25:00 daqiqa
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/80 px-3 py-1.5 dark:bg-slate-800">
                <Award className="h-3.5 w-3.5 text-brand-600" />
                18/20 o‘tish
              </span>
            </div>

            <label className="mt-5 flex cursor-pointer items-center gap-2.5 rounded-2xl border border-amber-200/80 bg-amber-50/70 px-4 py-2.5 text-xs font-semibold text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
              <input
                type="checkbox"
                checked={strictMode}
                onChange={(e) => setStrictMode(e.target.checked)}
                className="h-4 w-4 rounded accent-brand-600"
              />
              <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600" />
              <span>
                Qat’iy rejim (3 ta xato = imtihon to‘xtaydi)
                <span className="ml-2 rounded-md bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                  OCHIQ • BEPUL
                </span>
              </span>
            </label>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              disabled={startingMode !== null}
              onClick={() => void startExam("EXAM")}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white shadow-md transition hover:bg-brand-700 disabled:opacity-60"
            >
              {startingMode === "EXAM" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Play className="h-4 w-4" />
              )}
              Imtihonni boshlash (18/20)
            </button>
            <button
              type="button"
              disabled={startingMode !== null}
              onClick={() => void startExam("A1_EXAM")}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {startingMode === "A1_EXAM" && (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              )}
              A1 toifa (16/20)
            </button>
          </div>
        </div>

        {/* Category Practice with Custom Styled Dropdown */}
        <div className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-7 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-950/60 dark:text-brand-400">
              <Layers className="h-6 w-6" />
            </div>
            <h2 className="mt-5 text-xl font-bold text-slate-900 dark:text-white">
              Kategoriya bo‘yicha test
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              Muayyan mavzuni tanlab, o‘sha bo‘lim savollarini ishlang.
            </p>

            <div className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Kategoriyani tanlang
                </label>
                <CategorySelect
                  categories={categories}
                  value={selectedCategoryId}
                  onChange={setSelectedCategoryId}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Savollar soni
                </label>
                <div className="flex gap-2">
                  {[
                    { label: "10 ta", value: 10 },
                    { label: "20 ta", value: 20 },
                    { label: "Barchasi", value: 0 },
                  ].map((opt) => (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => setCategoryCount(opt.value)}
                      className={`flex-1 rounded-xl py-2.5 text-xs font-semibold transition ${
                        categoryCount === opt.value
                          ? "bg-brand-600 text-white shadow-sm"
                          : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={startingMode !== null}
            onClick={() =>
              void startPractice({
                type: "CATEGORY",
                categoryId: selectedCategoryId,
                count: categoryCount > 0 ? categoryCount : undefined,
              })
            }
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60 dark:bg-brand-600 dark:hover:bg-brand-700"
          >
            {startingMode === "CATEGORY" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Play className="h-4 w-4" />
            )}
            Kategoriya testini boshlash
          </button>
        </div>
      </div>

      {/* 60 Tickets Section (PDD Biletlar #1..#60) */}
      <div className="mt-10 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-950/60 dark:text-brand-400">
              <Grid className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                Imtihon Biletlari (1–60)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Har bir biletda barcha mavzulardan aralashtirilgan 20 ta savol — barchasi bepul va ochiq!
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-100 px-3.5 py-1.5 text-xs font-bold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
            Barcha 60 ta bilet ochiq
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-10">
          {visibleTickets.map((tk) => (
            <button
              key={tk.ticketNumber}
              type="button"
              disabled={startingMode !== null}
              onClick={() =>
                void startPractice({
                  type: "TICKET",
                  ticketNumber: tk.ticketNumber,
                })
              }
              className={`group relative flex flex-col items-center justify-center rounded-2xl border p-3 text-center transition ${
                tk.attempt?.passed
                  ? "border-emerald-300 bg-emerald-50/70 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                  : "border-slate-200 bg-white text-slate-800 hover:border-brand-500 hover:bg-brand-50/40 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200"
              }`}
            >
              <span className="font-mono text-sm font-extrabold">
                #{tk.ticketNumber}
              </span>
              {tk.attempt ? (
                <span className="mt-1 text-[10px] font-bold">
                  {tk.attempt.bestScore}/20
                </span>
              ) : (
                <span className="mt-1 text-[10px] text-slate-400">20 savol</span>
              )}
            </button>
          ))}
        </div>

        {tickets.length > 15 && (
          <div className="mt-5 text-center">
            <button
              type="button"
              onClick={() => setShowAllTickets((p) => !p)}
              className="rounded-xl border border-slate-200 px-5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {showAllTickets
                ? "Kamroq ko‘rsatish"
                : `Barcha ${tickets.length} ta biletni ko‘rsatish`}
            </button>
          </div>
        )}
      </div>

      {/* Other Practice Modes */}
      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Random Practice */}
        <div className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-7 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-950/60 dark:text-brand-400">
              <Shuffle className="h-6 w-6" />
            </div>
            <h2 className="mt-5 text-xl font-bold text-slate-900 dark:text-white">
              Tasodifiy test
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              1200 ta savol bazasidan tasodifiy tanlangan savollar bilan tezkor
              mashq.
            </p>
            <div className="mt-5 flex gap-2">
              {[10, 20, 30].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRandomCount(n)}
                  className={`flex-1 rounded-xl py-2.5 text-xs font-semibold transition ${
                    randomCount === n
                      ? "bg-brand-600 text-white"
                      : "border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  }`}
                >
                  {n} ta savol
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            disabled={startingMode !== null}
            onClick={() =>
              void startPractice({ type: "RANDOM", count: randomCount })
            }
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60 dark:bg-brand-600 dark:hover:bg-brand-700"
          >
            {startingMode === "RANDOM" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Play className="h-4 w-4" />
            )}
            Tasodifiy testni boshlash
          </button>
        </div>

        {/* All Questions & Wrong Answers */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-950/60 dark:text-brand-400">
                <BookOpen className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
                Barcha savollar
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Bazadagi barcha 1200 ta savolni ketma-ket yoki aralashtirilgan
                tartibda ishlang.
              </p>
              <label className="mt-4 flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={allShuffle}
                  onChange={(e) => setAllShuffle(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-brand-600"
                />
                Tartibini aralashtirish
              </label>
            </div>
            <button
              type="button"
              disabled={startingMode !== null}
              onClick={() =>
                void startPractice({ type: "ALL", shuffle: allShuffle })
              }
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {startingMode === "ALL" && (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              )}
              Barcha savollarni boshlash
            </button>
          </div>

          <div className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
                Xato savollar
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Oldingi testlarda xato javob berilgan savollarni qayta ishlab
                o‘zlashtiring.
              </p>
            </div>
            {user ? (
              <button
                type="button"
                disabled={startingMode !== null}
                onClick={() => void startPractice({ type: "WRONG_ANSWERS" })}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {startingMode === "WRONG_ANSWERS" && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                )}
                Xatolarni ishlash
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigate("/login")}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                Kirish talab etiladi
              </button>
            )}
          </div>
        </div>

        {/* Blitz, Marathon & Flashcards */}
        <div className="flex flex-col justify-between rounded-3xl border border-amber-200 bg-gradient-to-br from-amber-50/70 to-white p-7 shadow-sm dark:border-amber-900/50 dark:from-amber-950/30 dark:to-slate-900">
          <div>
            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
              Tezkor mashq
            </span>
            <h2 className="mt-4 text-xl font-bold text-slate-900 dark:text-white">
              Blitz Test (3 daqiqa / 30 savol)
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              Qisqa vaqt ichida tezkor qaror qabul qilish qobiliyatini sinang.
            </p>
          </div>
          <button
            type="button"
            disabled={startingMode !== null}
            onClick={() => void startPractice({ type: "BLITZ" })}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-600 px-5 py-3 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
          >
            {startingMode === "BLITZ" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Play className="h-4 w-4" />
            )}
            Blitz testni boshlash
          </button>
        </div>

        <div className="flex flex-col justify-between rounded-3xl border border-emerald-200 bg-gradient-to-br from-emerald-50/70 to-white p-7 shadow-sm dark:border-emerald-900/50 dark:from-emerald-950/30 dark:to-slate-900">
          <div>
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
                To‘liq marafon
              </span>
              <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10px] font-bold text-white">
                BEPUL
              </span>
            </div>
            <h2 className="mt-4 text-xl font-bold text-slate-900 dark:text-white">
              1200 Savollik Marafon
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              Barcha 1200 ta savolni aralashtirilgan holda bosqichma-bosqich
              yeching.
            </p>
          </div>
          <button
            type="button"
            disabled={startingMode !== null}
            onClick={() => void startPractice({ type: "MARATHON", shuffle: true })}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
          >
            {startingMode === "MARATHON" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Play className="h-4 w-4" />
            )}
            Marafonni boshlash
          </button>
        </div>

        <div className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-7 shadow-sm lg:col-span-2 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700 dark:bg-brand-950/60 dark:text-brand-300">
                Tezkor yodlash
              </span>
              <h2 className="mt-3 text-xl font-bold text-slate-900 dark:text-white">
                Flashcard Rejimi
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Savollarni kartochka usulida ag‘darib, tezkor takrorlang.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate("/flashcards")}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white hover:bg-slate-800 dark:bg-brand-600 dark:hover:bg-brand-700"
            >
              <Layers className="h-4 w-4" />
              Flashcardlarni ochish
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
