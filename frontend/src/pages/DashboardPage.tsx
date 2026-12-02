import {
  AlertTriangle,
  Award,
  BarChart3,
  Bookmark,
  BookOpen,
  Calendar,
  ClipboardCheck,
  Coins,
  ExternalLink,
  Flame,
  Gamepad2,
  Gift,
  GraduationCap,
  Loader2,
  Play,
  Sparkles,
  Swords,
  Target,
  Trash2,
  TrendingUp,
  User as UserIcon,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { api, getApiErrorMessage } from "../lib/api";
import type { TestHistoryItem, UserStatistics } from "../types/api";

interface BookmarkItem {
  id: string;
  questionId: number;
  createdAt: string;
  question: {
    id: number;
    question: string;
    category: { id: number; name: string };
  };
}

export function DashboardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [statsData, setStatsData] = useState<UserStatistics | null>(null);
  const [history, setHistory] = useState<TestHistoryItem[]>([]);
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.title = "Shaxsiy kabinet — AvtoIQ";
    Promise.all([
      api.get<UserStatistics>("/user/statistics"),
      api.get<{ history: TestHistoryItem[] }>("/tests/history"),
      api.get<{ bookmarks: BookmarkItem[] }>("/bookmarks"),
    ])
      .then(([sRes, hRes, bRes]) => {
        setStatsData(sRes.data);
        setHistory(hRes.data.history);
        setBookmarks(bRes.data.bookmarks);
      })
      .catch((err) =>
        setError(getApiErrorMessage(err, "Statistikani yuklab bo‘lmadi."))
      )
      .finally(() => setLoading(false));
  }, []);

  const removeBookmark = async (questionId: number) => {
    try {
      await api.delete(`/bookmarks/${questionId}`);
      setBookmarks((prev) => prev.filter((b) => b.questionId !== questionId));
      showToast("Xatcho‘pdan o‘chirildi.", "info");
    } catch {
      showToast("O‘chirishda xatolik.", "error");
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[65vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-brand-600" />
      </div>
    );
  }

  const recentScores = statsData?.recentScores ?? [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
            Xush kelibsiz, {user?.name}!
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Maqsadli toifa: <strong>{statsData?.statistics.targetCategory ?? "B"}</strong> • Kunlik maqsad:{" "}
            <strong>{statsData?.statistics.dailyGoal ?? 20} savol</strong> •{" "}
            <span className="inline-flex items-center gap-1 font-mono font-bold text-brand-600">
              <Sparkles className="h-3.5 w-3.5" /> {user?.xp ?? 0} XP
            </span>{" "}
            •{" "}
            <span className="inline-flex items-center gap-1 font-mono font-bold text-amber-500">
              <Coins className="h-3.5 w-3.5" /> {user?.coins ?? 0} tanga
            </span>
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/profile"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <UserIcon className="h-4 w-4" />
            Profil sozlamalari
          </Link>
          <Link
            to="/tests"
            className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
          >
            <Play className="h-4 w-4" />
            Yangi test boshlash
          </Link>
        </div>
      </div>

      {/* V3.0 Ecosystem Quick Shortcuts */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {[
          { to: "/duels", label: "1v1 Duellar", desc: "Jonli bellashuv", icon: Swords, cls: "text-rose-600 bg-rose-50 dark:bg-rose-950/50" },
          { to: "/study-plan", label: "SRS O‘quv Reja", desc: "Xotira takrorlash", icon: Calendar, cls: "text-brand-600 bg-brand-50 dark:bg-brand-950/50" },
          { to: "/missions", label: "Missiyalar & Do‘kon", desc: "XP va Ramkalar", icon: Gift, cls: "text-amber-600 bg-amber-50 dark:bg-amber-950/50" },
          { to: "/groups", label: "O‘quv Guruhlari", desc: "Avto-maktab", icon: GraduationCap, cls: "text-sky-600 bg-sky-50 dark:bg-sky-950/50" },
          { to: "/arena", label: "Bilim Arena", desc: "O‘yin & Simulyator", icon: Gamepad2, cls: "text-violet-600 bg-violet-50 dark:bg-violet-950/50" },
        ].map((q) => {
          const Icon = q.icon;
          return (
            <Link
              key={q.to}
              to={q.to}
              className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm transition hover:border-brand-400 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${q.cls}`}>
                <Icon className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-slate-900 dark:text-white">{q.label}</p>
                <p className="truncate text-[11px] text-slate-500">{q.desc}</p>
              </div>
            </Link>
          );
        })}
      </div>

      {error && (
        <div className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-200">
          {error}
        </div>
      )}

      {/* Overview Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-6">
        {[
          {
            label: "Tayyorlik indeksi",
            value: `${statsData?.statistics.readinessIndex ?? 0}%`,
            icon: Target,
          },
          {
            label: "Kunlik seriya",
            value: `${statsData?.statistics.streakDays ?? 0} kun`,
            icon: Flame,
          },
          {
            label: "Ishlangan testlar",
            value: statsData?.statistics.testsCompleted ?? 0,
            icon: ClipboardCheck,
          },
          {
            label: "O‘rtacha natija",
            value: `${statsData?.statistics.averageScore ?? 0}%`,
            icon: TrendingUp,
          },
          {
            label: "Eng yaxshi natija",
            value: `${statsData?.statistics.bestScore ?? 0}%`,
            icon: Award,
          },
          {
            label: "Xato savollar",
            value: statsData?.statistics.unresolvedWrongCount ?? 0,
            icon: AlertTriangle,
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {card.label}
                </span>
                <Icon className="h-4 w-4 text-brand-600" />
              </div>
              <p className="mt-2 text-xl font-bold text-slate-900 sm:text-2xl dark:text-white">
                {card.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* Recent 10 Tests Chart */}
      {recentScores.length > 0 && (
        <div className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Oxirgi {recentScores.length} ta test dinamikasi
          </h2>
          <div className="mt-5 flex h-36 items-end gap-2 sm:gap-4">
            {recentScores.map((rs, i) => (
              <div key={rs.id} className="flex flex-1 flex-col items-center gap-1.5">
                <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                  {rs.percentage}%
                </span>
                <div className="w-full max-w-[40px] overflow-hidden rounded-t-xl bg-slate-100 dark:bg-slate-800">
                  <div
                    className={`w-full rounded-t-xl transition-all ${
                      rs.percentage >= 90 ? "bg-emerald-500" : "bg-brand-600"
                    }`}
                    style={{ height: `${Math.max(8, rs.percentage)}px` }}
                  />
                </div>
                <span className="text-[10px] text-slate-400">#{i + 1}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Category Progress */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-1 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-brand-600" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Kategoriyalar bo‘yicha progress
            </h2>
          </div>
          <div className="mt-5 space-y-4">
            {statsData?.categoryProgress.map((cat) => (
              <div key={cat.categoryId}>
                <div className="flex justify-between text-xs font-medium">
                  <span className="truncate pr-2 text-slate-700 dark:text-slate-300">
                    {cat.name}
                  </span>
                  <span className="shrink-0 font-bold text-brand-600">
                    {cat.accuracy}%
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-brand-600"
                    style={{ width: `${cat.accuracy}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Test History & Bookmarks */}
        <div className="space-y-8 lg:col-span-2">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Test tarixi
              </h2>
              {statsData?.statistics.unresolvedWrongCount ? (
                <Link
                  to="/tests?mode=wrong"
                  className="text-xs font-semibold text-rose-600 hover:underline"
                >
                  Xato savollarni qayta ishlash
                </Link>
              ) : null}
            </div>

            {history.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 p-10 text-center dark:border-slate-800">
                <BookOpen className="mx-auto h-9 w-9 text-slate-400" />
                <p className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
                  Hali test ishlanmagan
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Birinchi testni ishlab, natijalaringizni bu yerda kuzating.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                      <th className="pb-3 font-semibold">Turi</th>
                      <th className="pb-3 font-semibold">Sana</th>
                      <th className="pb-3 font-semibold">Natija</th>
                      <th className="pb-3 font-semibold">Holat</th>
                      <th className="pb-3 text-right font-semibold">Tahlil</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {history.map((item) => (
                      <tr key={item.id}>
                        <td className="py-3 font-medium text-slate-900 dark:text-white">
                          {item.type}
                        </td>
                        <td className="py-3 text-xs text-slate-500 dark:text-slate-400">
                          {new Date(item.finishedAt).toLocaleDateString("uz-UZ")}
                        </td>
                        <td className="py-3 font-semibold text-slate-800 dark:text-slate-200">
                          {item.correctAnswers}/{item.totalQuestions} ({item.percentage}%)
                        </td>
                        <td className="py-3">
                          {item.passed === null ? (
                            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                              Mashq
                            </span>
                          ) : item.passed ? (
                            <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                              O‘TDI
                            </span>
                          ) : (
                            <span className="rounded-md bg-rose-100 px-2 py-0.5 text-xs font-bold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                              O‘TMADI
                            </span>
                          )}
                        </td>
                        <td className="py-3 text-right">
                          <Link
                            to={`/results/${item.id}`}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400"
                          >
                            Ko‘rish
                            <ExternalLink className="h-3 w-3" />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Bookmarked Questions */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex items-center gap-2">
              <Bookmark className="h-5 w-5 text-amber-500" />
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Saqlangan savollar ({bookmarks.length})
              </h2>
            </div>
            {bookmarks.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Test ishlash jarayonida «Saqlash» tugmasini bosib, muhim savollarni bu yerga yig‘ishingiz mumkin.
              </p>
            ) : (
              <div className="space-y-2.5">
                {bookmarks.map((b) => (
                  <div
                    key={b.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-slate-100 p-3.5 text-sm dark:border-slate-800"
                  >
                    <div>
                      <span className="text-[11px] font-semibold text-brand-600">
                        #{b.questionId} • {b.question.category.name}
                      </span>
                      <p className="mt-0.5 font-medium text-slate-800 dark:text-slate-200">
                        {b.question.question}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void removeBookmark(b.questionId)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
                      title="O‘chirish"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
