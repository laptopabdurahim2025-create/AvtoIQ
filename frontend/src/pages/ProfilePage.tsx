import { zodResolver } from "@hookform/resolvers/zod";
import {
  Bookmark,
  Calendar,
  Flame,
  Loader2,
  LogOut,
  Mail,
  MapPin,
  MessageSquare,
  Save,
  Send,
  Shield,
  Sparkles,
  StickyNote,
  Trash2,
  User as UserIcon,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { z } from "zod";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { api, getApiErrorMessage } from "../lib/api";

const profileSchema = z.object({
  name: z.string().trim().min(2, "Ism kamida 2 ta belgidan iborat bo‘lishi kerak").max(80),
  bio: z.string().trim().max(300, "Bio 300 ta belgidan oshmasin").optional(),
  city: z.string().trim().max(60, "Shahar nomi 60 ta belgidan oshmasin").optional(),
  targetCategory: z.enum(["B", "A1", "C"]),
  dailyGoal: z.number().int().min(5).max(100),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

interface BookmarkRow {
  id: string;
  questionId: number;
  question: {
    id: number;
    question: string;
    category: { id: number; name: string };
  };
}

interface NoteRow {
  id: string;
  questionId: number;
  note: string;
  updatedAt: string;
  question: {
    id: number;
    question: string;
    category: { id: number; name: string };
  };
}

function getRankTitle(xp: number): string {
  if (xp >= 1000) return "YHQ Eksperti";
  if (xp >= 500) return "Yo‘l Ustasi";
  if (xp >= 200) return "Bilimli Haydovchi";
  if (xp >= 50) return "Faol O‘quvchi";
  return "Yangi Boshlovchi";
}

export function ProfilePage() {
  const { user, refreshUser, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<"edit" | "saved">("edit");
  const [bookmarks, setBookmarks] = useState<BookmarkRow[]>([]);
  const [notes, setNotes] = useState<NoteRow[]>([]);
  const [loadingSaved, setLoadingSaved] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user?.name || "",
      bio: user?.bio || "",
      city: user?.city || "",
      targetCategory: user?.targetCategory || "B",
      dailyGoal: user?.dailyGoal || 20,
    },
  });

  const bioLength = (watch("bio") || "").length;

  useEffect(() => {
    document.title = "Profil — AvtoIQ";
  }, []);

  useEffect(() => {
    if (user) {
      reset({
        name: user.name || "",
        bio: user.bio || "",
        city: user.city || "",
        targetCategory: user.targetCategory || "B",
        dailyGoal: user.dailyGoal || 20,
      });
    }
  }, [user, reset]);

  useEffect(() => {
    if (activeTab !== "saved") return;
    setLoadingSaved(true);
    Promise.all([
      api.get<{ bookmarks: BookmarkRow[] }>("/bookmarks"),
      api.get<{ notes: NoteRow[] }>("/notes"),
    ])
      .then(([bRes, nRes]) => {
        setBookmarks(bRes.data.bookmarks);
        setNotes(nRes.data.notes);
      })
      .catch(() => {})
      .finally(() => setLoadingSaved(false));
  }, [activeTab]);

  const onSubmit = async (data: ProfileFormValues) => {
    try {
      await api.patch("/user/profile", {
        name: data.name,
        bio: data.bio?.trim() || null,
        city: data.city?.trim() || null,
        targetCategory: data.targetCategory,
        dailyGoal: data.dailyGoal,
      });
      await refreshUser();
      showToast("Profil va Bio muvaffaqiyatli yangilandi!", "success");
    } catch (err) {
      showToast(getApiErrorMessage(err, "Profilni yangilab bo‘lmadi."), "error");
    }
  };

  const removeBookmark = async (questionId: number) => {
    try {
      await api.delete(`/bookmarks/${questionId}`);
      setBookmarks((p) => p.filter((b) => b.questionId !== questionId));
      showToast("Xatcho‘p o‘chirildi.", "info");
    } catch {
      showToast("Xatolik yuz berdi.", "error");
    }
  };

  const removeNote = async (questionId: number) => {
    try {
      await api.delete(`/notes/${questionId}`);
      setNotes((p) => p.filter((n) => n.questionId !== questionId));
      showToast("Eslatma o‘chirildi.", "info");
    } catch {
      showToast("Xatolik yuz berdi.", "error");
    }
  };

  const handleLogout = async () => {
    await logout();
    showToast("Tizimdan chiqdingiz.", "info");
    navigate("/", { replace: true });
  };

  if (!user) return null;

  const xp = user.xp ?? 0;
  const level = Math.floor(xp / 100) + 1;
  const isTelegram = user.authProvider === "TELEGRAM";
  const frameClass =
    user.equippedFrame === "frame_gold"
      ? "ring-4 ring-amber-400 shadow-lg shadow-amber-400/40"
      : user.equippedFrame === "frame_neon"
      ? "ring-4 ring-sky-400 shadow-lg shadow-sky-500/40"
      : user.equippedFrame === "frame_emerald"
      ? "ring-4 ring-emerald-500 shadow-lg shadow-emerald-500/30"
      : "";

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        {/* Profile Header */}
        <div className="flex flex-col items-center gap-5 border-b border-slate-100 pb-6 sm:flex-row sm:items-start dark:border-slate-800">
          {user.avatar ? (
            <img
              src={user.avatar}
              alt={user.name}
              className={`h-22 w-22 rounded-2xl object-cover shadow-md ${frameClass}`}
            />
          ) : (
            <div className={`flex h-22 w-22 shrink-0 items-center justify-center rounded-2xl bg-brand-100 text-brand-700 dark:bg-brand-950 dark:text-brand-300 ${frameClass}`}>
              <UserIcon className="h-10 w-10" />
            </div>
          )}

          <div className="min-w-0 flex-1 text-center sm:text-left">
            <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                {user.name}
              </h1>
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-bold text-brand-700 dark:bg-brand-950/60 dark:text-brand-300">
                <Sparkles className="h-3 w-3" />
                {level}-daraja • {getRankTitle(xp)}
              </span>
              {user.equippedTitle && (
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                  {user.equippedTitle}
                </span>
              )}
            </div>

            <p className="mt-1 flex flex-wrap items-center justify-center gap-2 text-sm text-slate-500 sm:justify-start dark:text-slate-400">
              {isTelegram ? (
                <span className="inline-flex items-center gap-1 text-sky-600 dark:text-sky-400">
                  <Send className="h-3.5 w-3.5" />
                  {user.telegramUsername ? `@${user.telegramUsername}` : `Telegram #${user.telegramId}`}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1">
                  <Mail className="h-3.5 w-3.5" />
                  {user.email || "Google foydalanuvchi"}
                </span>
              )}
              {user.city && (
                <span className="inline-flex items-center gap-1 text-slate-500">
                  • <MapPin className="h-3.5 w-3.5" /> {user.city}
                </span>
              )}
            </p>

            {user.bio && (
              <p className="mt-2.5 rounded-2xl bg-slate-50 px-3.5 py-2 text-xs leading-relaxed text-slate-700 dark:bg-slate-950 dark:text-slate-300">
                {user.bio}
              </p>
            )}

            <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
              <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                <Shield className="h-3.5 w-3.5 text-brand-600" />
                {user.role}
              </span>
              <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                <Flame className="h-3.5 w-3.5" />
                {user.streakDays ?? 0} kun seriya
              </span>
              <span className="inline-flex items-center gap-1 rounded-lg bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700 dark:bg-brand-950/40 dark:text-brand-300">
                {xp} XP
              </span>
              <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                <Calendar className="h-3.5 w-3.5 text-brand-600" />
                {new Date(user.createdAt).toLocaleDateString("uz-UZ")}
              </span>
            </div>
          </div>
        </div>

        {/* Sub-Tabs */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("edit")}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                activeTab === "edit"
                  ? "bg-brand-600 text-white"
                  : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
              }`}
            >
              Profil & Bio tahrirlash
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("saved")}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                activeTab === "saved"
                  ? "bg-brand-600 text-white"
                  : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
              }`}
            >
              Xatcho‘plar & Eslatmalar
            </button>
          </div>

          <Link
            to="/support"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <MessageSquare className="h-3.5 w-3.5 text-brand-600" />
            Supportga yozish
          </Link>
        </div>

        {activeTab === "edit" ? (
          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Ism va familiya
                </label>
                <input
                  type="text"
                  {...register("name")}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                {errors.name && (
                  <p className="mt-1 text-xs text-rose-600">{errors.name.message}</p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Shahar / Viloyat
                </label>
                <input
                  type="text"
                  {...register("city")}
                  placeholder="Masalan: Toshkent"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                {errors.city && (
                  <p className="mt-1 text-xs text-rose-600">{errors.city.message}</p>
                )}
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Bio (O‘zingiz haqingizda qisqa ma’lumot)
                </label>
                <span className="text-[11px] text-slate-400">{bioLength}/300</span>
              </div>
              <textarea
                rows={3}
                {...register("bio")}
                placeholder="Masalan: B toifa guvohnoma uchun tayyorlanyapman..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              {errors.bio && (
                <p className="mt-1 text-xs text-rose-600">{errors.bio.message}</p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Maqsadli toifa
                </label>
                <select
                  {...register("targetCategory")}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value="B">B toifa (18/20)</option>
                  <option value="A1">A1 toifa (16/20)</option>
                  <option value="C">C toifa (18/20)</option>
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Kunlik savol maqsadi
                </label>
                <select
                  {...register("dailyGoal", { valueAsNumber: true })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value={10}>10 ta savol / kun</option>
                  <option value={20}>20 ta savol / kun</option>
                  <option value={50}>50 ta savol / kun</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
              >
                {isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Saqlash
              </button>

              <button
                type="button"
                onClick={() => void handleLogout()}
                className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300"
              >
                <LogOut className="h-4 w-4" />
                Tizimdan chiqish
              </button>
            </div>
          </form>
        ) : loadingSaved ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
          </div>
        ) : (
          <div className="mt-6 space-y-6">
            <div>
              <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                <Bookmark className="h-4 w-4 text-amber-500" />
                Saqlangan savollar ({bookmarks.length})
              </h2>
              {bookmarks.length === 0 ? (
                <p className="text-xs text-slate-500">Hali saqlangan savollar yo‘q.</p>
              ) : (
                <div className="space-y-2">
                  {bookmarks.map((b) => (
                    <div
                      key={b.id}
                      className="flex items-start justify-between gap-3 rounded-2xl border border-slate-200/80 p-3.5 text-xs dark:border-slate-800"
                    >
                      <div>
                        <span className="font-bold text-brand-600">
                          #{b.questionId} • {b.question.category.name}
                        </span>
                        <p className="mt-1 text-slate-700 dark:text-slate-300">
                          {b.question.question}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void removeBookmark(b.questionId)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                <StickyNote className="h-4 w-4 text-brand-600" />
                Shaxsiy eslatmalar ({notes.length})
              </h2>
              {notes.length === 0 ? (
                <p className="text-xs text-slate-500">Hali eslatma yozilmagan.</p>
              ) : (
                <div className="space-y-2">
                  {notes.map((n) => (
                    <div
                      key={n.id}
                      className="flex items-start justify-between gap-3 rounded-2xl border border-brand-200/70 bg-brand-50/40 p-3.5 text-xs dark:border-brand-900/50 dark:bg-brand-950/20"
                    >
                      <div>
                        <span className="font-bold text-slate-800 dark:text-slate-200">
                          Savol #{n.questionId}: {n.question.question}
                        </span>
                        <p className="mt-1.5 font-medium text-brand-700 dark:text-brand-300">
                          Eslatma: {n.note}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void removeNote(n.questionId)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
