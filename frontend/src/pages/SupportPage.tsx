import {
  CheckCircle2,
  Clock,
  HelpCircle,
  Loader2,
  MessageSquare,
  Send,
  ShieldCheck,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { api, getApiErrorMessage } from "../lib/api";

interface SupportTicketItem {
  id: string;
  name: string;
  contact: string;
  category: string;
  subject: string;
  message: string;
  status: "OPEN" | "IN_PROGRESS" | "RESOLVED";
  adminReply: string | null;
  createdAt: string;
}

const CATEGORIES = [
  { key: "UMUMIY", label: "Umumiy savol" },
  { key: "SAVOL_XATOSI", label: "Savol / javob xatosi" },
  { key: "TEXNIK", label: "Texnik nosozlik" },
  { key: "TAKLIF", label: "Taklif va g‘oya" },
] as const;

export function SupportPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [name, setName] = useState(user?.name || "");
  const [contact, setContact] = useState(
    user?.email || (user?.telegramUsername ? `@${user.telegramUsername}` : "")
  );
  const [category, setCategory] = useState<string>("UMUMIY");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [tickets, setTickets] = useState<SupportTicketItem[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(false);

  useEffect(() => {
    document.title = "Yordam & Support — AvtoIQ";
  }, []);

  useEffect(() => {
    if (user) {
      setName((prev) => prev || user.name || "");
      setContact(
        (prev) =>
          prev ||
          user.email ||
          (user.telegramUsername ? `@${user.telegramUsername}` : "")
      );
      setLoadingTickets(true);
      api
        .get<{ tickets: SupportTicketItem[] }>("/support/my")
        .then((res) => setTickets(res.data.tickets))
        .catch(() => {})
        .finally(() => setLoadingTickets(false));
    }
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.post<{ ticket: SupportTicketItem }>("/support", {
        name,
        contact,
        category,
        subject,
        message,
      });
      setTickets((prev) => [res.data.ticket, ...prev]);
      setSubject("");
      setMessage("");
      showToast("Murojaatingiz yuborildi! Tez orada javob beramiz.", "success");
    } catch (err) {
      showToast(getApiErrorMessage(err, "Xabarni yuborib bo‘lmadi."), "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-lg shadow-brand-600/25">
            <MessageSquare className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
              Qo‘llab-quvvatlash (Support) markazi
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Savoldagi xatolikni xabar qiling, texnik yordam so‘rang yoki yangi g‘oya yuboring.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Form */}
        <div className="lg:col-span-7">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Yangi murojaat yuborish
            </h2>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4 text-sm">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                    Ismingiz
                  </label>
                  <input
                    required
                    minLength={2}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Masalan: Jasur"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                    Aloqa (Email yoki @Telegram)
                  </label>
                  <input
                    required
                    minLength={3}
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    placeholder="@username yoki email@gmail.com"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Murojaat turi
                </label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {CATEGORIES.map((c) => (
                    <button
                      key={c.key}
                      type="button"
                      onClick={() => setCategory(c.key)}
                      className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                        category === c.key
                          ? "border-brand-600 bg-brand-600 text-white"
                          : "border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Mavzu
                </label>
                <input
                  required
                  minLength={3}
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Masalan: #412 savolda izoh bo‘yicha savol"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Batafsil xabar
                </label>
                <textarea
                  required
                  minLength={10}
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Muammo yoki taklifingizni batafsil yozing..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-brand-700 disabled:opacity-60"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                Xabarni yuborish
              </button>
            </form>
          </div>
        </div>

        {/* My Tickets & Info */}
        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <Clock className="h-4 w-4 text-brand-600" />
              Mening murojaatlarim
            </h2>

            {!user && tickets.length === 0 ? (
              <p className="mt-3 text-xs leading-relaxed text-slate-500">
                Murojaatlaringiz tarixi va admin javoblarini kuzatish uchun tizimga kiring (yoki yuqoridan xabar yuboring).
              </p>
            ) : loadingTickets ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-5 w-5 animate-spin text-brand-600" />
              </div>
            ) : tickets.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500">
                Hali yuborilgan murojaatlaringiz yo‘q.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {tickets.map((tk) => (
                  <div
                    key={tk.id}
                    className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 text-xs dark:border-slate-800 dark:bg-slate-950/50"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900 dark:text-white">
                        {tk.subject}
                      </span>
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                          tk.status === "RESOLVED"
                            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                            : tk.status === "IN_PROGRESS"
                            ? "bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300"
                            : "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
                        }`}
                      >
                        {tk.status === "RESOLVED"
                          ? "Javob berildi"
                          : tk.status === "IN_PROGRESS"
                          ? "Jarayonda"
                          : "Kutilmoqda"}
                      </span>
                    </div>
                    <p className="mt-1.5 text-slate-600 dark:text-slate-400">
                      {tk.message}
                    </p>
                    {tk.adminReply && (
                      <div className="mt-2.5 rounded-xl bg-emerald-50 p-2.5 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
                        <span className="inline-flex items-center gap-1 font-bold">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Admin javobi:
                        </span>{" "}
                        {tk.adminReply}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h3 className="flex items-center gap-2 text-sm font-bold">
              <HelpCircle className="h-4 w-4 text-brand-600" />
              Tezkor ma’lumot
            </h3>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              <li className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                Barcha 60 ta bilet, 1200 ta savol va mashq rejimlari hozir 100% bepul ochiq.
              </li>
              <li className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                Murojaatingiz to‘g‘ridan-to‘g‘ri admin panelga tushadi va odatda tez ko‘rib chiqiladi.
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
