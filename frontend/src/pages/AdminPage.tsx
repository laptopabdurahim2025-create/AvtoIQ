import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  BarChart3,
  BookOpen,
  Box,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Compass,
  CreditCard,
  Download,
  Edit3,
  Eye,
  Flame,
  History,
  LayoutDashboard,
  Loader2,
  Mail,
  Megaphone,
  MessageSquare,
  PieChart,
  Plus,
  Receipt,
  Save,
  Search,
  Send,
  Shield,
  Signpost,
  Sparkles,
  Trash2,
  TrendingUp,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Admin3DStudioTab } from "../components/Admin3DStudioTab";
import { CategorySelect } from "../components/CategorySelect";
import { useToast } from "../context/ToastContext";
import { api, getApiErrorMessage } from "../lib/api";
import type { Category, RoadSign } from "../types/api";

interface AdminDashboardData {
  counts: {
    users: number;
    tests: number;
    questions: number;
    categories: number;
    roadSigns: number;
    examPassRate: number;
  };
  recentTests: Array<{
    id: string;
    type: string;
    correctAnswers: number;
    totalQuestions: number;
    passed: boolean | null;
    finishedAt: string;
    user: { id: string; name: string; email: string } | null;
  }>;
  hardestQuestions: Array<{
    questionId: number;
    question: string;
    category: string;
    wrongCount: number;
  }>;
}

interface AdminUser {
  id: string;
  name: string;
  email: string | null;
  telegramId?: string | null;
  telegramUsername?: string | null;
  authProvider?: string;
  avatar?: string | null;
  bio?: string | null;
  city?: string | null;
  xp?: number;
  role: "USER" | "INSTRUCTOR" | "ADMIN";
  targetCategory: string;
  dailyGoal: number;
  streakDays: number;
  createdAt: string;
  lastLoginAt?: string;
  _count: { tests: number };
}

interface AdminSupportTicket {
  id: string;
  name: string;
  contact: string;
  category: string;
  subject: string;
  message: string;
  status: "OPEN" | "IN_PROGRESS" | "RESOLVED";
  adminReply: string | null;
  repliedAt: string | null;
  createdAt: string;
  user: {
    id: string;
    name: string;
    email: string | null;
    telegramUsername: string | null;
    authProvider: string;
  } | null;
}

interface AdminAnalyticsData {
  dailyActivity: Array<{ date: string; tests: number; users: number }>;
  userStatus: {
    total: number;
    active24h: number;
    active7d: number;
    inactive: number;
  };
  examResults: {
    passed: number;
    failed: number;
  };
  testTypes: Array<{ type: string; count: number }>;
  categoryAccuracy: Array<{
    id: number;
    name: string;
    totalAnswers: number;
    accuracy: number;
  }>;
}

interface AdminUserDetail extends AdminUser {
  statistics: {
    testsCompleted: number;
    totalCorrect: number;
    totalWrong: number;
    averageScore: number;
    bestScore: number;
  } | null;
  tests: Array<{
    id: string;
    type: string;
    ticketNumber: number | null;
    correctAnswers: number;
    totalQuestions: number;
    passed: boolean | null;
    finishedAt: string | null;
  }>;
  badges: Array<{ id: string; badgeKey: string; unlockedAt: string }>;
}

function getUserActivityStatus(lastLoginAt?: string) {
  if (!lastLoginAt) {
    return {
      key: "INACTIVE" as const,
      label: "Nofaol",
      badgeClass: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400",
      dotClass: "bg-slate-400",
    };
  }
  const diff = Date.now() - new Date(lastLoginAt).getTime();
  if (diff <= 86400000) {
    return {
      key: "ACTIVE_24H" as const,
      label: "Bugun faol",
      badgeClass:
        "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
      dotClass: "bg-emerald-500 animate-pulse",
    };
  }
  if (diff <= 7 * 86400000) {
    return {
      key: "ACTIVE_7D" as const,
      label: "7 kunda faol",
      badgeClass: "bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300",
      dotClass: "bg-sky-500",
    };
  }
  return {
    key: "INACTIVE" as const,
    label: "Nofaol",
    badgeClass: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400",
    dotClass: "bg-slate-400",
  };
}

interface AdminQuestion {
  id: number;
  categoryId: number;
  category: { id: number; name: string };
  question: string;
  options: Array<{ id: "A" | "B" | "C" | "D"; text: string }>;
  correctOption: "A" | "B" | "C" | "D";
  explanation: string;
}

interface PaymentSettings {
  cardNumber: string;
  cardHolder: string;
  weeklyPrice: number;
  monthlyPrice: number;
  quarterlyPrice: number;
  paymeEnabled: boolean;
  clickEnabled: boolean;
}

interface PaymentOrder {
  id: string;
  planKey: string;
  durationDays: number;
  uniqueAmount: number;
  provider: string;
  status: "PENDING" | "PAID" | "REJECTED";
  receiptNote: string | null;
  createdAt: string;
  user: { id: string; name: string; email: string | null; premiumUntil: string | null };
}

export function AdminPage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState<
    "overview" | "questions" | "users" | "support" | "tools" | "payments" | "orders" | "signs" | "categories" | "studio3d"
  >("overview");
  const [announcements, setAnnouncements] = useState<
    Array<{ id: string; title: string; message: string; tone: string; createdAt: string }>
  >([]);
  const [auditLogs, setAuditLogs] = useState<
    Array<{ id: string; adminName: string; action: string; details: string | null; createdAt: string }>
  >([]);
  const [annTitle, setAnnTitle] = useState("");
  const [annMsg, setAnnMsg] = useState("");
  const [annTone, setAnnTone] = useState<"INFO" | "SUCCESS" | "WARNING">("INFO");
  const [dashboard, setDashboard] = useState<AdminDashboardData | null>(null);
  const [analytics, setAnalytics] = useState<AdminAnalyticsData | null>(null);
  const [hoveredDay, setHoveredDay] = useState<{ date: string; tests: number; users: number } | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [userSearch, setUserSearch] = useState("");
  const [userStatusFilter, setUserStatusFilter] = useState<
    "ALL" | "ACTIVE_24H" | "ACTIVE_7D" | "INACTIVE"
  >("ALL");
  const [userProviderFilter, setUserProviderFilter] = useState<
    "ALL" | "GOOGLE" | "TELEGRAM"
  >("ALL");
  const [selectedUserDetail, setSelectedUserDetail] = useState<AdminUserDetail | null>(null);
  const [loadingUserDetail, setLoadingUserDetail] = useState(false);
  const [supportTickets, setSupportTickets] = useState<AdminSupportTicket[]>([]);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [savingReplyId, setSavingReplyId] = useState<string | null>(null);
  const [questions, setQuestions] = useState<AdminQuestion[]>([]);
  const [questionsTotal, setQuestionsTotal] = useState(0);
  const [qPage, setQPage] = useState(1);
  const [qSearch, setQSearch] = useState("");
  const [qCategory, setQCategory] = useState<number>(0);
  const [categories, setCategories] = useState<Category[]>([]);
  const [signs, setSigns] = useState<RoadSign[]>([]);
  const [paySettings, setPaySettings] = useState<PaymentSettings>({
    cardNumber: "",
    cardHolder: "",
    weeklyPrice: 9900,
    monthlyPrice: 24900,
    quarterlyPrice: 59900,
    paymeEnabled: false,
    clickEnabled: false,
  });
  const [orders, setOrders] = useState<PaymentOrder[]>([]);
  const [savingPay, setSavingPay] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Question Modal State
  const [qModalOpen, setQModalOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<AdminQuestion | null>(null);
  const [formCatId, setFormCatId] = useState(1);
  const [formQuestion, setFormQuestion] = useState("");
  const [formOptA, setFormOptA] = useState("");
  const [formOptB, setFormOptB] = useState("");
  const [formOptC, setFormOptC] = useState("");
  const [formOptD, setFormOptD] = useState("");
  const [formCorrect, setFormCorrect] = useState<"A" | "B" | "C" | "D">("A");
  const [formExplanation, setFormExplanation] = useState("");
  const [savingQ, setSavingQ] = useState(false);

  const loadQuestions = useCallback(async () => {
    const res = await api.get<{ questions: AdminQuestion[]; total: number }>(
      "/admin/questions",
      {
        params: {
          page: qPage,
          limit: 20,
          categoryId: qCategory > 0 ? qCategory : undefined,
          search: qSearch.trim() || undefined,
        },
      }
    );
    setQuestions(res.data.questions);
    setQuestionsTotal(res.data.total);
  }, [qPage, qCategory, qSearch]);

  const loadInitial = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [dRes, aRes, uRes, cRes, sRes, psRes, poRes, supRes, annRes, logRes] = await Promise.all([
        api.get<AdminDashboardData>("/admin/dashboard"),
        api.get<AdminAnalyticsData>("/admin/analytics"),
        api.get<{ users: AdminUser[] }>("/admin/users"),
        api.get<{ categories: Category[] }>("/categories"),
        api.get<{ signs: RoadSign[] }>("/road-signs"),
        api.get<{ settings: PaymentSettings }>("/admin/payment-settings"),
        api.get<{ orders: PaymentOrder[] }>("/admin/payment-orders"),
        api.get<{ tickets: AdminSupportTicket[] }>("/admin/support"),
        api.get<{ announcements: typeof announcements }>("/admin/announcements"),
        api.get<{ logs: typeof auditLogs }>("/admin/audit-logs"),
      ]);
      setDashboard(dRes.data);
      setAnalytics(aRes.data);
      setUsers(uRes.data.users);
      setCategories(cRes.data.categories);
      setSigns(sRes.data.signs);
      setPaySettings(psRes.data.settings);
      setOrders(poRes.data.orders);
      setSupportTickets(supRes.data.tickets);
      setAnnouncements(annRes.data.announcements);
      setAuditLogs(logRes.data.logs);
      await loadQuestions();
    } catch (err) {
      setError(getApiErrorMessage(err, "Admin ma’lumotlarini yuklab bo‘lmadi."));
    } finally {
      setLoading(false);
    }
  }, [loadQuestions]);

  useEffect(() => {
    document.title = "Admin panel — AvtoIQ";
    void loadInitial();
  }, [loadInitial]);

  useEffect(() => {
    if (!loading) void loadQuestions();
  }, [qPage, qCategory, qSearch, loading, loadQuestions]);

  const openCreateQuestion = () => {
    setEditingQuestion(null);
    setFormCatId(categories[0]?.id || 1);
    setFormQuestion("");
    setFormOptA("");
    setFormOptB("");
    setFormOptC("");
    setFormOptD("");
    setFormCorrect("A");
    setFormExplanation("");
    setQModalOpen(true);
  };

  const openEditQuestion = (q: AdminQuestion) => {
    setEditingQuestion(q);
    setFormCatId(q.categoryId);
    setFormQuestion(q.question);
    setFormOptA(q.options.find((o) => o.id === "A")?.text || "");
    setFormOptB(q.options.find((o) => o.id === "B")?.text || "");
    setFormOptC(q.options.find((o) => o.id === "C")?.text || "");
    setFormOptD(q.options.find((o) => o.id === "D")?.text || "");
    setFormCorrect(q.correctOption);
    setFormExplanation(q.explanation);
    setQModalOpen(true);
  };

  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingQ(true);
    try {
      const payload = {
        categoryId: formCatId,
        question: formQuestion,
        options: [
          { id: "A", text: formOptA },
          { id: "B", text: formOptB },
          { id: "C", text: formOptC },
          { id: "D", text: formOptD },
        ],
        correctOption: formCorrect,
        explanation: formExplanation,
      };
      if (editingQuestion) {
        await api.patch(`/admin/questions/${editingQuestion.id}`, payload);
        showToast("Savol yangilandi.", "success");
      } else {
        await api.post("/admin/questions", payload);
        showToast("Yangi savol qo‘shildi.", "success");
      }
      setQModalOpen(false);
      await loadQuestions();
    } catch (err) {
      showToast(getApiErrorMessage(err, "Savolni saqlab bo‘lmadi."), "error");
    } finally {
      setSavingQ(false);
    }
  };

  const handleDeleteQuestion = async (id: number) => {
    if (!window.confirm(`#${id} savolni o‘chirishni tasdiqlaysizmi?`)) return;
    try {
      await api.delete(`/admin/questions/${id}`);
      showToast("Savol o‘chirildi.", "info");
      await loadQuestions();
    } catch (err) {
      showToast(getApiErrorMessage(err, "O‘chirishda xatolik."), "error");
    }
  };

  const openUserDetail = async (userId: string) => {
    setLoadingUserDetail(true);
    try {
      const res = await api.get<{ user: AdminUserDetail }>(`/admin/users/${userId}`);
      setSelectedUserDetail(res.data.user);
    } catch (err) {
      showToast(getApiErrorMessage(err, "Foydalanuvchi ma’lumotlarini yuklab bo‘lmadi."), "error");
    } finally {
      setLoadingUserDetail(false);
    }
  };

  const handleChangeUserRole = async (
    u: AdminUser,
    nextRole: "USER" | "INSTRUCTOR" | "ADMIN"
  ) => {
    try {
      await api.patch(`/admin/users/${u.id}/role`, { role: nextRole });
      setUsers((prev) =>
        prev.map((item) => (item.id === u.id ? { ...item, role: nextRole } : item))
      );
      showToast(`${u.name} roli ${nextRole} ga o‘zgartirildi.`, "success");
    } catch (err) {
      showToast(getApiErrorMessage(err, "Rolni o‘zgartirib bo‘lmadi."), "error");
    }
  };

  const handleExportQuestionsJson = async () => {
    try {
      const res = await api.get("/admin/questions/export");
      const blob = new Blob([JSON.stringify(res.data, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `yhq-questions-export-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast("Barcha savollar JSON ko‘rinishida yuklab olindi!", "success");
    } catch (err) {
      showToast(getApiErrorMessage(err, "Eksport qilib bo‘lmadi."), "error");
    }
  };

  const handlePublishAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post<{
        announcement: { id: string; title: string; message: string; tone: string; createdAt: string };
      }>("/admin/announcements", {
        title: annTitle,
        message: annMsg,
        tone: annTone,
      });
      setAnnouncements((prev) => [res.data.announcement, ...prev]);
      setAnnTitle("");
      setAnnMsg("");
      showToast("Platforma e’loni barcha foydalanuvchilarga yuborildi!", "success");
    } catch (err) {
      showToast(getApiErrorMessage(err, "E’lonni saqlab bo‘lmadi."), "error");
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    try {
      await api.delete(`/admin/announcements/${id}`);
      setAnnouncements((prev) => prev.filter((a) => a.id !== id));
    } catch {
      showToast("O‘chirib bo‘lmadi.", "error");
    }
  };

  const handleSavePaymentSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPay(true);
    try {
      await api.patch("/admin/payment-settings", paySettings);
      showToast("Karta raqami va tarif narxlari saqlandi!", "success");
    } catch (err) {
      showToast(getApiErrorMessage(err, "Sozlamalarni saqlab bo‘lmadi."), "error");
    } finally {
      setSavingPay(false);
    }
  };

  const handleOrderAction = async (orderId: string, action: "approve" | "reject") => {
    try {
      await api.post(`/admin/payment-orders/${orderId}/${action}`);
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? { ...o, status: action === "approve" ? "PAID" : "REJECTED" }
            : o
        )
      );
      showToast(
        action === "approve" ? "To‘lov tasdiqlandi va Premium yoqildi!" : "Buyurtma rad etildi.",
        action === "approve" ? "success" : "info"
      );
    } catch (err) {
      showToast(getApiErrorMessage(err, "Amalni bajarib bo‘lmadi."), "error");
    }
  };

  const handleReplySupport = async (
    ticketId: string,
    status: "OPEN" | "IN_PROGRESS" | "RESOLVED"
  ) => {
    setSavingReplyId(ticketId);
    try {
      const adminReply = replyDrafts[ticketId];
      const res = await api.patch<{ ticket: AdminSupportTicket }>(
        `/admin/support/${ticketId}`,
        {
          status,
          ...(adminReply?.trim() ? { adminReply: adminReply.trim() } : {}),
        }
      );
      setSupportTickets((prev) =>
        prev.map((t) => (t.id === ticketId ? { ...t, ...res.data.ticket } : t))
      );
      showToast("Murojaat holati va javob saqlandi.", "success");
    } catch (err) {
      showToast(getApiErrorMessage(err, "Javobni saqlab bo‘lmadi."), "error");
    } finally {
      setSavingReplyId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[65vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-brand-600" />
      </div>
    );
  }

  const dailyActivity = analytics?.dailyActivity ?? [];
  const maxDaily = Math.max(
    1,
    ...dailyActivity.map((d) => Math.max(d.tests, d.users))
  );
  const examPassed = analytics?.examResults.passed ?? 0;
  const examFailed = analytics?.examResults.failed ?? 0;
  const totalExams = examPassed + examFailed;
  const donutPassPct =
    totalExams > 0 ? Math.round((examPassed / totalExams) * 100) : 0;
  const donutCircumference = 2 * Math.PI * 52;
  const donutPassLen =
    totalExams > 0 ? (examPassed / totalExams) * donutCircumference : 0;
  const totalStatusUsers = Math.max(1, analytics?.userStatus.total ?? users.length);
  const maxTestTypeCount = Math.max(
    1,
    ...(analytics?.testTypes.map((x) => x.count) ?? [1])
  );

  const filteredUsers = users.filter((u) => {
    const q = userSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      u.name.toLowerCase().includes(q) ||
      (u.email || "").toLowerCase().includes(q) ||
      (u.telegramUsername || "").toLowerCase().includes(q);
    if (!matchesSearch) return false;
    if (
      userProviderFilter !== "ALL" &&
      (u.authProvider || "GOOGLE") !== userProviderFilter
    ) {
      return false;
    }
    if (userStatusFilter === "ALL") return true;
    return getUserActivityStatus(u.lastLoginAt).key === userStatusFilter;
  });

  const openSupportCount = supportTickets.filter((t) => t.status === "OPEN").length;

  const sidebarItems = [
    { key: "overview", label: "Analitika", icon: LayoutDashboard },
    { key: "questions", label: `Savollar (${questionsTotal})`, icon: BookOpen },
    { key: "users", label: `Foydalanuvchilar (${users.length})`, icon: Users },
    {
      key: "support",
      label: `Murojaatlar (${openSupportCount})`,
      icon: MessageSquare,
    },
    { key: "tools", label: "E’lonlar & Audit", icon: Megaphone },
    { key: "payments", label: "Uzcard / Tariflar", icon: CreditCard },
    {
      key: "orders",
      label: `Buyurtmalar (${orders.filter((o) => o.status === "PENDING").length})`,
      icon: Receipt,
    },
    { key: "signs", label: `Yo‘l belgilari (${signs.length})`, icon: Signpost },
    { key: "categories", label: `Kategoriyalar (${categories.length})`, icon: Compass },
    { key: "studio3d", label: "3D Studio (GLB)", icon: Box },
  ] as const;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500 text-white shadow-lg shadow-amber-500/25">
            <Shield className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              Admin Boshqaruv Paneli
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Savollar CRUD, foydalanuvchilar, Uzcard karta sozlamalari va to‘lovlar.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={openCreateQuestion}
          className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-700"
        >
          <Plus className="h-4 w-4" />
          Yangi savol qo‘shish
        </button>
      </div>

      {error && (
        <div className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-200">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Sidebar */}
        <aside className="lg:col-span-3">
          <div className="sticky top-24 space-y-1 rounded-3xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            {sidebarItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTab(item.key)}
                  className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-xs font-bold transition ${
                    active
                      ? "bg-brand-600 text-white shadow-sm"
                      : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Main Panel Content */}
        <div className="lg:col-span-9">
          {tab === "overview" && (
            <div className="space-y-6">
              {/* Row 1: Enhanced KPI Cards */}
              <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
                {[
                  {
                    label: "Jami foydalanuvchilar",
                    value: analytics?.userStatus.total ?? dashboard?.counts.users ?? 0,
                    sub: `7 kunda faol: ${analytics?.userStatus.active7d ?? 0}`,
                    icon: Users,
                    color: "text-brand-600 bg-brand-50 dark:bg-brand-950/60",
                  },
                  {
                    label: "Bugun faol (24s)",
                    value: analytics?.userStatus.active24h ?? 0,
                    sub: `Nofaol (7+ kun): ${analytics?.userStatus.inactive ?? 0}`,
                    icon: Activity,
                    color: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60",
                  },
                  {
                    label: "Yakunlangan testlar",
                    value: dashboard?.counts.tests ?? 0,
                    sub: `${dashboard?.counts.questions ?? 1200} ta savol bazasi`,
                    icon: ClipboardCheck,
                    color: "text-sky-600 bg-sky-50 dark:bg-sky-950/60",
                  },
                  {
                    label: "Imtihon o‘tish %",
                    value: `${dashboard?.counts.examPassRate ?? 0}%`,
                    sub: `O‘tgan: ${examPassed} • Yiqilgan: ${examFailed}`,
                    icon: Clock,
                    color: "text-amber-600 bg-amber-50 dark:bg-amber-950/60",
                  },
                ].map((c) => {
                  const Icon = c.icon;
                  return (
                    <div
                      key={c.label}
                      className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-500">
                          {c.label}
                        </span>
                        <span
                          className={`flex h-9 w-9 items-center justify-center rounded-xl ${c.color}`}
                        >
                          <Icon className="h-4 w-4" />
                        </span>
                      </div>
                      <p className="mt-2 font-mono text-2xl font-extrabold text-slate-900 dark:text-white">
                        {c.value}
                      </p>
                      <p className="mt-1 text-[11px] font-medium text-slate-400">
                        {c.sub}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Row 2: 14-Day Activity Graph + Pass/Fail Donut */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-8 dark:border-slate-800 dark:bg-slate-900">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                        <Activity className="h-4 w-4 text-brand-600" />
                        14 kunlik faollik grafigi
                      </h2>
                      <p className="text-xs text-slate-500">
                        Kunlik ishlangan testlar va yangi ro‘yxatdan o‘tgan foydalanuvchilar
                      </p>
                    </div>
                    <div className="flex items-center gap-4 text-xs font-semibold">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-sm bg-brand-600" />
                        Testlar
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                        Yangi userlar
                      </span>
                    </div>
                  </div>

                  {hoveredDay && (
                    <div className="mb-3 inline-flex items-center gap-3 rounded-xl bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-800 dark:bg-brand-950/60 dark:text-brand-200">
                      <span>{hoveredDay.date}</span>
                      <span>Testlar: {hoveredDay.tests}</span>
                      <span>Yangi userlar: {hoveredDay.users}</span>
                    </div>
                  )}

                  {dailyActivity.length === 0 ? (
                    <p className="py-12 text-center text-xs text-slate-400">
                      Hali kunlik grafik ma’lumotlari yo‘q.
                    </p>
                  ) : (
                    <div className="w-full overflow-x-auto">
                      <svg
                        viewBox="0 0 640 205"
                        className="h-52 w-full min-w-[480px]"
                        role="img"
                        aria-label="14 kunlik faollik grafigi"
                      >
                        <defs>
                          <linearGradient id="adminBarGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="rgb(var(--brand-500))" stopOpacity="0.95" />
                            <stop offset="100%" stopColor="rgb(var(--brand-700))" stopOpacity="0.45" />
                          </linearGradient>
                        </defs>
                        {[0.25, 0.5, 0.75, 1].map((step) => {
                          const y = 165 - step * 135;
                          return (
                            <g key={step}>
                              <line
                                x1="28"
                                y1={y}
                                x2="628"
                                y2={y}
                                stroke="currentColor"
                                strokeOpacity="0.08"
                                strokeDasharray="4 4"
                              />
                              <text
                                x="4"
                                y={y + 4}
                                fontSize="10"
                                fill="currentColor"
                                fillOpacity="0.45"
                              >
                                {Math.round(maxDaily * step)}
                              </text>
                            </g>
                          );
                        })}

                        {dailyActivity.map((d, i) => {
                          const slotW = 600 / dailyActivity.length;
                          const cx = 28 + i * slotW + slotW / 2;
                          const barH = Math.max(4, (d.tests / maxDaily) * 135);
                          const userBarH = Math.max(
                            d.users > 0 ? 4 : 0,
                            (d.users / maxDaily) * 135
                          );
                          return (
                            <g
                              key={d.date}
                              onMouseEnter={() => setHoveredDay(d)}
                              onMouseLeave={() => setHoveredDay(null)}
                              className="cursor-pointer"
                            >
                              <rect
                                x={cx - 12}
                                y={165 - barH}
                                width="13"
                                height={barH}
                                rx="4"
                                fill="url(#adminBarGrad)"
                              />
                              {userBarH > 0 && (
                                <rect
                                  x={cx + 3}
                                  y={165 - userBarH}
                                  width="8"
                                  height={userBarH}
                                  rx="4"
                                  fill="#10b981"
                                />
                              )}
                              <text
                                x={cx}
                                y="188"
                                textAnchor="middle"
                                fontSize="9.5"
                                fill="currentColor"
                                fillOpacity="0.55"
                              >
                                {d.date.slice(5)}
                              </text>
                            </g>
                          );
                        })}

                        <polyline
                          fill="none"
                          stroke="#10b981"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          points={dailyActivity
                            .map((d, i) => {
                              const slotW = 600 / dailyActivity.length;
                              const cx = 28 + i * slotW + slotW / 2;
                              const y = 165 - (d.users / maxDaily) * 135;
                              return `${cx},${y}`;
                            })
                            .join(" ")}
                        />
                      </svg>
                    </div>
                  )}
                </div>

                {/* Exam Pass / Fail Donut Chart */}
                <div className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-4 dark:border-slate-800 dark:bg-slate-900">
                  <div>
                    <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                      <PieChart className="h-4 w-4 text-brand-600" />
                      Imtihon natijalari nisbati
                    </h2>
                    <p className="text-xs text-slate-500">
                      Muvaffaqiyatli o‘tgan va yiqilgan imtihonlar
                    </p>
                  </div>

                  <div className="my-4 flex items-center justify-center">
                    <div className="relative flex h-36 w-36 items-center justify-center">
                      <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
                        <circle
                          cx="70"
                          cy="70"
                          r="52"
                          fill="none"
                          stroke="#f43f5e"
                          strokeOpacity={totalExams > 0 ? "0.85" : "0.15"}
                          strokeWidth="16"
                        />
                        {donutPassLen > 0 && (
                          <circle
                            cx="70"
                            cy="70"
                            r="52"
                            fill="none"
                            stroke="#10b981"
                            strokeWidth="16"
                            strokeLinecap="round"
                            strokeDasharray={`${donutPassLen} ${donutCircumference}`}
                          />
                        )}
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="font-mono text-2xl font-extrabold text-slate-900 dark:text-white">
                          {donutPassPct}%
                        </span>
                        <span className="text-[10px] font-semibold text-slate-400">
                          O‘tish ko‘rsatkichi
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 rounded-2xl bg-slate-50 p-3 text-center text-xs dark:bg-slate-950">
                    <div>
                      <p className="font-mono font-bold text-emerald-600">{examPassed}</p>
                      <p className="text-[10px] text-slate-500">O‘tgan</p>
                    </div>
                    <div>
                      <p className="font-mono font-bold text-rose-600">{examFailed}</p>
                      <p className="text-[10px] text-slate-500">Yiqilgan</p>
                    </div>
                    <div>
                      <p className="font-mono font-bold text-slate-700 dark:text-slate-200">
                        {totalExams}
                      </p>
                      <p className="text-[10px] text-slate-500">Jami</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Row 3: User Activity Status & Test Modes + Category Accuracy Heatmap */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="space-y-6 lg:col-span-5">
                  {/* User Activity Status Breakdown */}
                  <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                      <Users className="h-4 w-4 text-brand-600" />
                      Foydalanuvchilar faollik holati
                    </h2>
                    <div className="mt-4 flex h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        style={{
                          width: `${((analytics?.userStatus.active24h ?? 0) / totalStatusUsers) * 100}%`,
                        }}
                        className="bg-emerald-500 transition-all"
                        title="Bugun faol"
                      />
                      <div
                        style={{
                          width: `${(Math.max(0, (analytics?.userStatus.active7d ?? 0) - (analytics?.userStatus.active24h ?? 0)) / totalStatusUsers) * 100}%`,
                        }}
                        className="bg-sky-500 transition-all"
                        title="7 kunda faol"
                      />
                      <div
                        style={{
                          width: `${((analytics?.userStatus.inactive ?? 0) / totalStatusUsers) * 100}%`,
                        }}
                        className="bg-slate-300 dark:bg-slate-600 transition-all"
                        title="Nofaol"
                      />
                    </div>

                    <div className="mt-4 grid grid-cols-3 gap-2.5 text-xs">
                      <div className="rounded-2xl border border-emerald-200/70 bg-emerald-50/60 p-3 dark:border-emerald-900/50 dark:bg-emerald-950/30">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-300">
                          <span className="h-2 w-2 rounded-full bg-emerald-500" />
                          Bugun
                        </span>
                        <p className="mt-1 font-mono text-lg font-extrabold text-emerald-900 dark:text-emerald-100">
                          {analytics?.userStatus.active24h ?? 0}
                        </p>
                      </div>
                      <div className="rounded-2xl border border-sky-200/70 bg-sky-50/60 p-3 dark:border-sky-900/50 dark:bg-sky-950/30">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-sky-700 dark:text-sky-300">
                          <span className="h-2 w-2 rounded-full bg-sky-500" />7 kunda
                        </span>
                        <p className="mt-1 font-mono text-lg font-extrabold text-sky-900 dark:text-sky-100">
                          {analytics?.userStatus.active7d ?? 0}
                        </p>
                      </div>
                      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-slate-600 dark:text-slate-400">
                          <span className="h-2 w-2 rounded-full bg-slate-400" />
                          Nofaol
                        </span>
                        <p className="mt-1 font-mono text-lg font-extrabold text-slate-800 dark:text-slate-200">
                          {analytics?.userStatus.inactive ?? 0}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Test Modes Bar Chart */}
                  <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                      <BarChart3 className="h-4 w-4 text-brand-600" />
                      Test rejimlari statistikasi
                    </h2>
                    {!analytics || analytics.testTypes.length === 0 ? (
                      <p className="mt-4 text-xs text-slate-400">
                        Hali yakunlangan testlar yo‘q.
                      </p>
                    ) : (
                      <div className="mt-4 space-y-3">
                        {[...analytics.testTypes]
                          .sort((a, b) => b.count - a.count)
                          .map((tt) => (
                            <div key={tt.type} className="space-y-1">
                              <div className="flex justify-between text-xs font-semibold">
                                <span className="text-slate-700 dark:text-slate-200">
                                  {tt.type}
                                </span>
                                <span className="font-mono text-brand-600">
                                  {tt.count} ta
                                </span>
                              </div>
                              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                                <div
                                  style={{
                                    width: `${Math.max(4, (tt.count / maxTestTypeCount) * 100)}%`,
                                  }}
                                  className="h-full rounded-full bg-brand-600"
                                />
                              </div>
                            </div>
                          ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Category Accuracy Heatmap */}
                <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
                  <div className="mb-4 flex items-center justify-between">
                    <div>
                      <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                        <TrendingUp className="h-4 w-4 text-brand-600" />
                        Kategoriyalar bo‘yicha o‘zlashtirish grafigi
                      </h2>
                      <p className="text-xs text-slate-500">
                        Har bir mavzudagi to‘g‘ri javoblar foizi (Heatmap)
                      </p>
                    </div>
                  </div>
                  <div className="space-y-3">
                    {(analytics?.categoryAccuracy ?? []).map((cat) => {
                      const barColor =
                        cat.totalAnswers === 0
                          ? "bg-slate-300 dark:bg-slate-700"
                          : cat.accuracy >= 75
                          ? "bg-emerald-500"
                          : cat.accuracy >= 50
                          ? "bg-amber-500"
                          : "bg-rose-500";
                      return (
                        <div key={cat.id} className="space-y-1">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="truncate font-semibold text-slate-700 dark:text-slate-200">
                              {cat.id}. {cat.name}
                            </span>
                            <span className="shrink-0 font-mono font-bold text-slate-600 dark:text-slate-300">
                              {cat.accuracy}%{" "}
                              <span className="text-[10px] font-normal text-slate-400">
                                ({cat.totalAnswers} javob)
                              </span>
                            </span>
                          </div>
                          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                            <div
                              style={{ width: `${Math.max(cat.totalAnswers > 0 ? 3 : 0, cat.accuracy)}%` }}
                              className={`h-full rounded-full transition-all ${barColor}`}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Row 4: Recent Tests & Hardest Questions */}
              <div className="grid grid-cols-1 gap-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm md:grid-cols-2 dark:border-slate-800 dark:bg-slate-900">
                <div>
                  <h2 className="mb-4 text-base font-bold">Oxirgi testlar</h2>
                  <div className="space-y-2.5">
                    {dashboard?.recentTests.map((t) => (
                      <div
                        key={t.id}
                        className="flex items-center justify-between rounded-xl border border-slate-100 p-3 text-xs dark:border-slate-800"
                      >
                        <div>
                          <p className="font-bold">{t.user ? t.user.name : "Mehmon"}</p>
                          <p className="text-slate-400">{t.type}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          {t.passed !== null && (
                            <span
                              className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                                t.passed
                                  ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                                  : "bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                              }`}
                            >
                              {t.passed ? "O‘tdi" : "Yiqildi"}
                            </span>
                          )}
                          <span className="font-mono font-bold text-brand-600">
                            {t.correctAnswers}/{t.totalQuestions}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h2 className="mb-4 text-base font-bold">Eng qiyin savollar (TOP-10)</h2>
                  {dashboard?.hardestQuestions.length === 0 ? (
                    <p className="text-xs text-slate-500">Hali xato statistikasi yo‘q.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {dashboard?.hardestQuestions.map((hq) => (
                        <div
                          key={hq.questionId}
                          className="flex items-start justify-between gap-2 rounded-xl border border-slate-100 p-3 text-xs dark:border-slate-800"
                        >
                          <p className="line-clamp-2">{hq.question}</p>
                          <span className="shrink-0 rounded bg-rose-100 px-2 py-0.5 font-bold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                            {hq.wrongCount}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === "payments" && (
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Uzcard / Humo Karta va Tarif Narxlari
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Ushbu karta raqami va narxlar foydalanuvchilarning «Premium» sahifasida ko‘rsatiladi.
              </p>

              <form onSubmit={handleSavePaymentSettings} className="mt-6 space-y-5 text-sm">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold">
                      Qabul qiluvchi Uzcard / Humo karta raqami
                    </label>
                    <input
                      required
                      value={paySettings.cardNumber}
                      onChange={(e) =>
                        setPaySettings((p) => ({ ...p, cardNumber: e.target.value }))
                      }
                      placeholder="8600 0000 0000 0000"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 font-mono dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold">
                      Karta egasi (F.I.Sh.)
                    </label>
                    <input
                      required
                      value={paySettings.cardHolder}
                      onChange={(e) =>
                        setPaySettings((p) => ({ ...p, cardHolder: e.target.value }))
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold">
                      Haftalik narxi (so‘m)
                    </label>
                    <input
                      type="number"
                      value={paySettings.weeklyPrice}
                      onChange={(e) =>
                        setPaySettings((p) => ({ ...p, weeklyPrice: Number(e.target.value) }))
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 font-mono dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold">
                      Oylik narxi (so‘m)
                    </label>
                    <input
                      type="number"
                      value={paySettings.monthlyPrice}
                      onChange={(e) =>
                        setPaySettings((p) => ({ ...p, monthlyPrice: Number(e.target.value) }))
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 font-mono dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold">
                      3 Oylik narxi (so‘m)
                    </label>
                    <input
                      type="number"
                      value={paySettings.quarterlyPrice}
                      onChange={(e) =>
                        setPaySettings((p) => ({ ...p, quarterlyPrice: Number(e.target.value) }))
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 font-mono dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={savingPay}
                  className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
                >
                  {savingPay ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  Sozlamalarni saqlash
                </button>
              </form>
            </div>
          )}

          {tab === "orders" && (
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <h2 className="mb-4 text-lg font-bold">To‘lov Buyurtmalari</h2>
              {orders.length === 0 ? (
                <p className="text-xs text-slate-500">Hali to‘lov buyurtmalari yo‘q.</p>
              ) : (
                <div className="space-y-3">
                  {orders.map((o) => (
                    <div
                      key={o.id}
                      className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-100 p-4 text-xs dark:border-slate-800"
                    >
                      <div>
                        <p className="font-bold text-slate-900 dark:text-white">
                          {o.user.name} ({o.user.email || "Telegram foydalanuvchi"})
                        </p>
                        <p className="mt-0.5 text-slate-500">
                          {o.planKey} • {o.provider} •{" "}
                          <strong className="font-mono text-brand-600">
                            {o.uniqueAmount.toLocaleString("ru-RU")} so‘m
                          </strong>
                        </p>
                        {o.receiptNote && (
                          <p className="mt-1 text-slate-600 dark:text-slate-300">
                            Izoh: {o.receiptNote}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {o.status === "PENDING" ? (
                          <>
                            <button
                              type="button"
                              onClick={() => void handleOrderAction(o.id, "approve")}
                              className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-700"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Tasdiqlash
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleOrderAction(o.id, "reject")}
                              className="inline-flex items-center gap-1 rounded-xl bg-rose-50 px-3 py-1.5 font-semibold text-rose-700 hover:bg-rose-100 dark:bg-rose-950/50 dark:text-rose-300 dark:hover:bg-rose-900/50"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              Rad etish
                            </button>
                          </>
                        ) : (
                          <span
                            className={`rounded-lg px-2.5 py-1 font-bold ${
                              o.status === "PAID"
                                ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                                : "bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                            }`}
                          >
                            {o.status}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === "questions" && (
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={qSearch}
                    onChange={(e) => {
                      setQSearch(e.target.value);
                      setQPage(1);
                    }}
                    placeholder="Savol matni bo‘yicha qidirish..."
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-9 pr-3 text-sm outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <CategorySelect
                  categories={categories}
                  value={qCategory}
                  onChange={(cid) => {
                    setQCategory(cid);
                    setQPage(1);
                  }}
                  includeAllOption
                />
              </div>

              <div className="space-y-3">
                {questions.map((q) => (
                  <div
                    key={q.id}
                    className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-100 p-4 text-sm sm:flex-row sm:items-center dark:border-slate-800"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono font-bold text-slate-700 dark:text-slate-300">
                          #{q.id}
                        </span>
                        <span>• {q.category.name}</span>
                        <span className="rounded bg-emerald-100 px-1.5 py-0.5 font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                          Javob: {q.correctOption}
                        </span>
                      </div>
                      <p className="mt-1 font-medium text-slate-900 dark:text-white">
                        {q.question}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditQuestion(q)}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Tahrirlash
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteQuestion(q.id)}
                        className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        O‘chirish
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6 flex items-center justify-between text-xs text-slate-500">
                <span>
                  Jami: {questionsTotal} ta savol • Sahifa {qPage}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={qPage <= 1}
                    onClick={() => setQPage((p) => p - 1)}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold disabled:opacity-40 dark:border-slate-700"
                  >
                    Oldingi
                  </button>
                  <button
                    type="button"
                    disabled={qPage * 20 >= questionsTotal}
                    onClick={() => setQPage((p) => p + 1)}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold disabled:opacity-40 dark:border-slate-700"
                  >
                    Keyingi
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === "users" && (
            <div className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      ["ALL", `Barchasi (${users.length})`],
                      ["ACTIVE_24H", `Bugun faol (${analytics?.userStatus.active24h ?? 0})`],
                      ["ACTIVE_7D", `7 kunda faol (${analytics?.userStatus.active7d ?? 0})`],
                      ["INACTIVE", `Nofaol (${analytics?.userStatus.inactive ?? 0})`],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setUserStatusFilter(key)}
                      className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                        userStatusFilter === key
                          ? "bg-brand-600 text-white"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      ["ALL", "Hamma tizim"],
                      ["GOOGLE", "Google"],
                      ["TELEGRAM", "Telegram"],
                    ] as const
                  ).map(([pKey, pLabel]) => (
                    <button
                      key={pKey}
                      type="button"
                      onClick={() => setUserProviderFilter(pKey)}
                      className={`rounded-xl border px-2.5 py-1.5 text-xs font-bold transition ${
                        userProviderFilter === pKey
                          ? "border-sky-500 bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300"
                          : "border-slate-200 text-slate-500 dark:border-slate-700"
                      }`}
                    >
                      {pLabel}
                    </button>
                  ))}

                  <div className="relative w-full sm:w-56">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      placeholder="Ism, gmail, @tg..."
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-xs text-slate-500 dark:border-slate-800">
                      <th className="pb-3">Foydalanuvchi</th>
                      <th className="pb-3">Kirish usuli (Gmail / TG)</th>
                      <th className="pb-3">Faollik statusi</th>
                      <th className="pb-3">Toifa / Streak / XP</th>
                      <th className="pb-3">Testlar</th>
                      <th className="pb-3">Rol</th>
                      <th className="pb-3 text-right">Boshqaruv</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredUsers.map((u) => {
                      const status = getUserActivityStatus(u.lastLoginAt);
                      const isTg = u.authProvider === "TELEGRAM";
                      return (
                        <tr key={u.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                          <td className="py-3">
                            <p className="font-semibold text-slate-900 dark:text-white">
                              {u.name}
                            </p>
                            {u.bio && (
                              <p className="mt-0.5 max-w-[180px] truncate text-[11px] text-slate-400">
                                {u.bio}
                              </p>
                            )}
                          </td>
                          <td className="py-3 text-xs">
                            {isTg ? (
                              <div className="flex flex-col items-start gap-1">
                                <span className="inline-flex items-center gap-1 rounded-md bg-sky-100 px-2 py-0.5 text-[10px] font-bold text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
                                  <Send className="h-3 w-3" />
                                  Telegram
                                </span>
                                {u.telegramUsername ? (
                                  <a
                                    href={`https://t.me/${u.telegramUsername}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="font-mono font-semibold text-sky-600 hover:underline dark:text-sky-400"
                                  >
                                    @{u.telegramUsername}
                                  </a>
                                ) : (
                                  <span className="font-mono text-slate-500">
                                    ID: {u.telegramId || "—"}
                                  </span>
                                )}
                              </div>
                            ) : (
                              <div className="flex flex-col items-start gap-1">
                                <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
                                  <Mail className="h-3 w-3" />
                                  Google
                                </span>
                                <span className="text-slate-600 dark:text-slate-300">
                                  {u.email || "—"}
                                </span>
                              </div>
                            )}
                          </td>
                          <td className="py-3">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-bold ${status.badgeClass}`}
                            >
                              <span className={`h-1.5 w-1.5 rounded-full ${status.dotClass}`} />
                              {status.label}
                            </span>
                            {u.lastLoginAt && (
                              <p className="mt-0.5 text-[10px] text-slate-400">
                                {new Date(u.lastLoginAt).toLocaleDateString("uz-UZ")}
                              </p>
                            )}
                          </td>
                          <td className="py-3 text-xs">
                            <span className="font-semibold">{u.targetCategory}</span> •{" "}
                            <span className="inline-flex items-center gap-0.5 font-semibold text-amber-600">
                              <Flame className="h-3.5 w-3.5" />
                              {u.streakDays}k
                            </span>
                            <div className="mt-0.5 inline-flex items-center gap-1 font-mono text-[10px] font-bold text-brand-600">
                              <Sparkles className="h-3 w-3" />
                              {u.xp ?? 0} XP
                            </div>
                          </td>
                          <td className="py-3 font-mono font-bold">{u._count.tests}</td>
                          <td className="py-3">
                            <span
                              className={`rounded-md px-2 py-0.5 text-xs font-bold ${
                                u.role === "ADMIN"
                                  ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                                  : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                              }`}
                            >
                              {u.role}
                            </span>
                          </td>
                          <td className="py-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={loadingUserDetail}
                                onClick={() => void openUserDetail(u.id)}
                                className="inline-flex items-center gap-1 rounded-lg bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700 hover:bg-brand-100 dark:bg-brand-950/60 dark:text-brand-300"
                              >
                                <Eye className="h-3.5 w-3.5" />
                                Batafsil
                              </button>
                              <select
                                value={u.role}
                                onChange={(e) =>
                                  void handleChangeUserRole(
                                    u,
                                    e.target.value as "USER" | "INSTRUCTOR" | "ADMIN"
                                  )
                                }
                                className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
                              >
                                <option value="USER">USER</option>
                                <option value="INSTRUCTOR">INSTRUCTOR</option>
                                <option value="ADMIN">ADMIN</option>
                              </select>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === "support" && (
            <div className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    Foydalanuvchilar Murojaatlari (Support)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Savol xatolari, texnik muammolar va takliflarga javob bering.
                  </p>
                </div>
                <span className="rounded-xl bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                  Ochiq: {openSupportCount} ta
                </span>
              </div>

              {supportTickets.length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-500">
                  Hozircha support murojaatlari kelib tushmagan.
                </p>
              ) : (
                <div className="space-y-4">
                  {supportTickets.map((t) => (
                    <div
                      key={t.id}
                      className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-950/50"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-md bg-brand-100 px-2 py-0.5 text-[10px] font-bold text-brand-800 dark:bg-brand-950 dark:text-brand-300">
                              {t.category}
                            </span>
                            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                              {t.subject}
                            </h3>
                          </div>
                          <p className="mt-1 text-xs text-slate-500">
                            <strong>{t.name}</strong> • Aloqa:{" "}
                            <span className="font-mono text-brand-600">{t.contact}</span>
                            {t.user?.authProvider === "TELEGRAM" && t.user.telegramUsername && (
                              <span className="ml-2 text-sky-600">
                                (TG: @{t.user.telegramUsername})
                              </span>
                            )}
                          </p>
                        </div>
                        <span
                          className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                            t.status === "RESOLVED"
                              ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                              : t.status === "IN_PROGRESS"
                              ? "bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300"
                              : "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
                          }`}
                        >
                          {t.status === "RESOLVED"
                            ? "Hal qilindi"
                            : t.status === "IN_PROGRESS"
                            ? "Jarayonda"
                            : "Yangi"}
                        </span>
                      </div>

                      <p className="mt-3 rounded-xl bg-white p-3 text-xs leading-relaxed text-slate-700 dark:bg-slate-900 dark:text-slate-300">
                        {t.message}
                      </p>

                      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                        <input
                          type="text"
                          value={replyDrafts[t.id] ?? t.adminReply ?? ""}
                          onChange={(e) =>
                            setReplyDrafts((prev) => ({
                              ...prev,
                              [t.id]: e.target.value,
                            }))
                          }
                          placeholder="Foydalanuvchiga javob yozing..."
                          className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-900"
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={savingReplyId === t.id}
                            onClick={() => void handleReplySupport(t.id, "IN_PROGRESS")}
                            className="rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-700 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/50 dark:text-sky-300 dark:hover:bg-sky-900/50"
                          >
                            Jarayonda
                          </button>
                          <button
                            type="button"
                            disabled={savingReplyId === t.id}
                            onClick={() => void handleReplySupport(t.id, "RESOLVED")}
                            className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Javob & Yopish
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === "tools" && (
            <div className="space-y-6">
              {/* Broadcast Announcement */}
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="flex items-center gap-2 text-lg font-bold">
                      <Megaphone className="h-5 w-5 text-brand-600" />
                      Platforma E’lonlari & Eksport
                    </h2>
                    <p className="text-xs text-slate-500">
                      Barcha foydalanuvchilar qo‘ng‘iroqchasida ko‘rinadigan e’lon yuboring yoki savollar bazasini eksport qiling.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleExportQuestionsJson()}
                    className="inline-flex items-center gap-2 rounded-xl border border-brand-200 bg-brand-50 px-4 py-2 text-xs font-bold text-brand-700 hover:bg-brand-100 dark:border-brand-800 dark:bg-brand-950/50 dark:text-brand-300 dark:hover:bg-brand-900/50"
                  >
                    <Download className="h-4 w-4" />
                    Savollarni JSON eksport qilish
                  </button>
                </div>

                <form onSubmit={handlePublishAnnouncement} className="space-y-3 text-xs">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <input
                      required
                      value={annTitle}
                      onChange={(e) => setAnnTitle(e.target.value)}
                      placeholder="E’lon sarlavhasi"
                      className="sm:col-span-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 outline-none dark:border-slate-700 dark:bg-slate-800"
                    />
                    <select
                      value={annTone}
                      onChange={(e) =>
                        setAnnTone(e.target.value as "INFO" | "SUCCESS" | "WARNING")
                      }
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 dark:border-slate-700 dark:bg-slate-800"
                    >
                      <option value="INFO">Ma’lumot (INFO)</option>
                      <option value="SUCCESS">Yangilik (SUCCESS)</option>
                      <option value="WARNING">Ogohlantirish (WARNING)</option>
                    </select>
                  </div>
                  <textarea
                    required
                    rows={2}
                    value={annMsg}
                    onChange={(e) => setAnnMsg(e.target.value)}
                    placeholder="E’lon matnini kiriting..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 outline-none dark:border-slate-700 dark:bg-slate-800"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-brand-600 px-5 py-2.5 font-bold text-white hover:bg-brand-700"
                  >
                    E’lonni chop etish
                  </button>
                </form>

                {announcements.length > 0 && (
                  <div className="mt-4 space-y-2">
                    {announcements.map((a) => (
                      <div
                        key={a.id}
                        className="flex items-center justify-between rounded-xl border border-slate-100 p-3 text-xs dark:border-slate-800"
                      >
                        <div>
                          <span className="font-bold">{a.title}</span> —{" "}
                          <span className="text-slate-500">{a.message}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleDeleteAnnouncement(a.id)}
                          className="text-rose-500 hover:underline"
                        >
                          O‘chirish
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Audit Logs */}
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <h3 className="mb-4 flex items-center gap-2 text-base font-bold">
                  <History className="h-4 w-4 text-brand-600" />
                  Administrator harakatlari jurnali (Audit Log)
                </h3>
                {auditLogs.length === 0 ? (
                  <p className="text-xs text-slate-400">Hali jurnal yozuvlari yo‘q.</p>
                ) : (
                  <div className="space-y-2">
                    {auditLogs.map((log) => (
                      <div
                        key={log.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 px-3.5 py-2 text-xs dark:border-slate-800"
                      >
                        <div>
                          <strong className="text-brand-600">{log.action}</strong> •{" "}
                          <span>{log.adminName}</span>{" "}
                          {log.details && (
                            <span className="text-slate-500">({log.details})</span>
                          )}
                        </div>
                        <span className="font-mono text-[10px] text-slate-400">
                          {new Date(log.createdAt).toLocaleString("uz-UZ")}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === "signs" && (
            <div className="grid grid-cols-1 gap-3 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:grid-cols-2 lg:grid-cols-3 dark:border-slate-800 dark:bg-slate-900">
              {signs.map((s) => (
                <div
                  key={s.id}
                  className="rounded-xl border border-slate-100 p-4 text-xs dark:border-slate-800"
                >
                  <span className="font-mono font-bold text-brand-600">{s.code}</span> —{" "}
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {s.name}
                  </span>
                  <p className="mt-1 text-slate-500">{s.groupName}</p>
                </div>
              ))}
            </div>
          )}

          {tab === "categories" && (
            <div className="grid grid-cols-1 gap-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:grid-cols-2 dark:border-slate-800 dark:bg-slate-900">
              {categories.map((c) => (
                <div
                  key={c.id}
                  className="rounded-xl border border-slate-100 p-4 dark:border-slate-800"
                >
                  <div className="flex justify-between font-bold">
                    <span>
                      {c.id}. {c.name}
                    </span>
                    <span className="text-brand-600">{c.questionCount} ta</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">{c.description}</p>
                </div>
              ))}
            </div>
          )}

          {tab === "studio3d" && <Admin3DStudioTab />}
        </div>
      </div>

      {/* Create / Edit Question Modal */}
      <AnimatePresence>
        {qModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  {editingQuestion
                    ? `Savol #${editingQuestion.id} ni tahrirlash`
                    : "Yangi test savoli qo‘shish"}
                </h3>
                <button
                  type="button"
                  onClick={() => setQModalOpen(false)}
                  className="rounded-lg p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleSaveQuestion} className="mt-5 space-y-4 text-sm">
                <div>
                  <label className="mb-1 block text-xs font-semibold">Kategoriya</label>
                  <CategorySelect
                    categories={categories}
                    value={formCatId}
                    onChange={setFormCatId}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold">Savol matni</label>
                  <textarea
                    required
                    rows={3}
                    value={formQuestion}
                    onChange={(e) => setFormQuestion(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold">A varianti</label>
                    <input
                      required
                      value={formOptA}
                      onChange={(e) => setFormOptA(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">B varianti</label>
                    <input
                      required
                      value={formOptB}
                      onChange={(e) => setFormOptB(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">C varianti</label>
                    <input
                      required
                      value={formOptC}
                      onChange={(e) => setFormOptC(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">D varianti</label>
                    <input
                      required
                      value={formOptD}
                      onChange={(e) => setFormOptD(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold">To‘g‘ri javob</label>
                  <select
                    value={formCorrect}
                    onChange={(e) =>
                      setFormCorrect(e.target.value as "A" | "B" | "C" | "D")
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value="A">A</option>
                    <option value="B">B</option>
                    <option value="C">C</option>
                    <option value="D">D</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold">Izoh</label>
                  <textarea
                    required
                    rows={2}
                    value={formExplanation}
                    onChange={(e) => setFormExplanation(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setQModalOpen(false)}
                    className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold dark:border-slate-700"
                  >
                    Bekor qilish
                  </button>
                  <button
                    type="submit"
                    disabled={savingQ}
                    className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
                  >
                    {savingQ && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Saqlash
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* User Detail Inspection Modal */}
      <AnimatePresence>
        {selectedUserDetail && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                      {selectedUserDetail.name}
                    </h3>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                        selectedUserDetail.authProvider === "TELEGRAM"
                          ? "bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300"
                          : "bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                      }`}
                    >
                      {selectedUserDetail.authProvider === "TELEGRAM"
                        ? "Telegram"
                        : "Google"}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {selectedUserDetail.authProvider === "TELEGRAM"
                      ? selectedUserDetail.telegramUsername
                        ? `@${selectedUserDetail.telegramUsername} (ID: ${selectedUserDetail.telegramId})`
                        : `Telegram ID: ${selectedUserDetail.telegramId}`
                      : selectedUserDetail.email || "—"}
                    {selectedUserDetail.city ? ` • ${selectedUserDetail.city}` : ""}
                  </p>
                  {selectedUserDetail.bio && (
                    <p className="mt-2 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:bg-slate-950 dark:text-slate-300">
                      «{selectedUserDetail.bio}»
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedUserDetail(null)}
                  className="rounded-lg p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-2xl bg-slate-50 p-3 dark:bg-slate-950">
                  <p className="text-[11px] text-slate-500">Yakunlangan test</p>
                  <p className="mt-1 font-mono text-lg font-bold">
                    {selectedUserDetail.statistics?.testsCompleted ?? selectedUserDetail.tests.length}
                  </p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-3 dark:bg-slate-950">
                  <p className="text-[11px] text-slate-500">O‘rtacha ball</p>
                  <p className="mt-1 font-mono text-lg font-bold text-brand-600">
                    {Math.round(selectedUserDetail.statistics?.averageScore ?? 0)}%
                  </p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-3 dark:bg-slate-950">
                  <p className="text-[11px] text-slate-500">Streak / Nishon</p>
                  <p className="mt-1 font-mono text-lg font-bold text-amber-600">
                    {selectedUserDetail.streakDays}k / {selectedUserDetail.badges.length}
                  </p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-3 dark:bg-slate-950">
                  <p className="text-[11px] text-slate-500">Oxirgi kirish</p>
                  <p className="mt-1 text-xs font-bold">
                    {selectedUserDetail.lastLoginAt
                      ? new Date(selectedUserDetail.lastLoginAt).toLocaleDateString("uz-UZ")
                      : "Ma’lumot yo‘q"}
                  </p>
                </div>
              </div>

              <h4 className="mt-6 mb-3 text-sm font-bold text-slate-900 dark:text-white">
                Oxirgi 15 ta test natijasi
              </h4>
              {selectedUserDetail.tests.length === 0 ? (
                <p className="text-xs text-slate-500">Hali testlar yakunlanmagan.</p>
              ) : (
                <div className="space-y-2">
                  {selectedUserDetail.tests.map((t) => (
                    <div
                      key={t.id}
                      className="flex items-center justify-between rounded-xl border border-slate-100 px-3.5 py-2.5 text-xs dark:border-slate-800"
                    >
                      <div>
                        <span className="font-bold">
                          {t.type}
                          {t.ticketNumber ? ` #${t.ticketNumber}` : ""}
                        </span>
                        {t.finishedAt && (
                          <span className="ml-2 text-slate-400">
                            {new Date(t.finishedAt).toLocaleString("uz-UZ")}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {t.passed !== null && (
                          <span
                            className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                              t.passed
                                ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                                : "bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                            }`}
                          >
                            {t.passed ? "O‘tdi" : "Yiqildi"}
                          </span>
                        )}
                        <span className="font-mono font-bold text-brand-600">
                          {t.correctAnswers}/{t.totalQuestions}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
