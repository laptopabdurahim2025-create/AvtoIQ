import { motion } from "framer-motion";
import {
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Crown,
  ExternalLink,
  Loader2,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { api, getApiErrorMessage } from "../lib/api";

interface PlanItem {
  key: "WEEKLY" | "MONTHLY" | "QUARTERLY";
  name: string;
  durationDays: number;
  price: number;
  marketPrice: number;
  popular?: boolean;
}

interface PlansResponse {
  settings: {
    cardNumber: string;
    cardHolder: string;
    paymeConfigured: boolean;
    clickConfigured: boolean;
    paymeEnabled: boolean;
    clickEnabled: boolean;
  };
  plans: PlanItem[];
  premiumUntil: string | null;
  isPremium: boolean;
}

interface OrderState {
  id: string;
  planKey: string;
  uniqueAmount: number;
  provider: string;
  status: string;
  checkoutUrl: string | null;
  cardNumber: string;
  cardHolder: string;
}

export function PricingPage() {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [data, setData] = useState<PlansResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedPlan, setSelectedPlan] = useState<"WEEKLY" | "MONTHLY" | "QUARTERLY">("MONTHLY");
  const [provider, setProvider] = useState<"P2P_CARD" | "PAYME" | "CLICK">("P2P_CARD");
  const [creating, setCreating] = useState(false);
  const [activeOrder, setActiveOrder] = useState<OrderState | null>(null);
  const [receiptNote, setReceiptNote] = useState("");
  const [savingReceipt, setSavingReceipt] = useState(false);

  useEffect(() => {
    document.title = "Premium Tariflar — AvtoIQ";
    api
      .get<PlansResponse>("/payments/plans")
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, [user]);

  // Poll active order status for automatic activation feedback
  useEffect(() => {
    if (!activeOrder || activeOrder.status === "PAID") return;
    const interval = setInterval(async () => {
      try {
        const res = await api.get<{ status: string; premiumUntil: string | null }>(
          `/payments/orders/${activeOrder.id}/status`
        );
        if (res.data.status === "PAID") {
          setActiveOrder((prev) => (prev ? { ...prev, status: "PAID" } : prev));
          showToast("To‘lov tasdiqlandi! Premium obuna avtomatik faollashdi.", "success");
          await refreshUser();
          clearInterval(interval);
        }
      } catch {
        // ignore polling transient errors
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [activeOrder, refreshUser, showToast]);

  const handleCreateOrder = async () => {
    if (!user) {
      showToast("Obuna olish uchun avval Google orqali kiring.", "info");
      navigate("/login");
      return;
    }
    setCreating(true);
    try {
      const res = await api.post<{
        order: { id: string; planKey: string; uniqueAmount: number; provider: string; status: string };
        checkoutUrl: string | null;
        cardNumber: string;
        cardHolder: string;
      }>("/payments/orders", {
        planKey: selectedPlan,
        provider,
      });

      setActiveOrder({
        id: res.data.order.id,
        planKey: res.data.order.planKey,
        uniqueAmount: res.data.order.uniqueAmount,
        provider: res.data.order.provider,
        status: res.data.order.status,
        checkoutUrl: res.data.checkoutUrl,
        cardNumber: res.data.cardNumber,
        cardHolder: res.data.cardHolder,
      });

      if (res.data.checkoutUrl) {
        window.open(res.data.checkoutUrl, "_blank", "noopener,noreferrer");
      }
    } catch (err) {
      showToast(getApiErrorMessage(err, "Buyurtma yaratib bo‘lmadi."), "error");
    } finally {
      setCreating(false);
    }
  };

  const handleSubmitReceipt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrder || !receiptNote.trim()) return;
    setSavingReceipt(true);
    try {
      await api.post(`/payments/orders/${activeOrder.id}/receipt`, {
        receiptNote: receiptNote.trim(),
      });
      showToast("Chek ma’lumoti yuborildi. Tasdiqlanishi kutilmoqda.", "success");
      setReceiptNote("");
    } catch (err) {
      showToast(getApiErrorMessage(err, "Yuborishda xatolik."), "error");
    } finally {
      setSavingReceipt(false);
    }
  };

  const copyText = (txt: string, label: string) => {
    void navigator.clipboard.writeText(txt);
    showToast(`${label} nusxalandi!`, "success");
  };

  if (loading || !data) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-brand-600" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3.5 py-1 text-xs font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
          <Crown className="h-3.5 w-3.5" />
          AvtoIQ PRO • Bozor narxidan 30% gacha arzon
        </span>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
          Imtihonga to‘liq tayyorgarlik uchun Premium obuna
        </h1>
        <p className="mt-3 text-sm text-slate-600 sm:text-base dark:text-slate-400">
          Oddiy platformalardagi 35,000 so‘mlik oylik obunadan ancha arzon narxda
          barcha 60 ta bilet, 1200 savol va maxsus simulyatorlarga ega bo‘ling.
        </p>

        {data.isPremium && data.premiumUntil && (
          <div className="mt-5 inline-flex items-center gap-2 rounded-2xl border border-emerald-300 bg-emerald-50 px-5 py-2.5 text-sm font-bold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4" />
            Sizda Premium faol: {new Date(data.premiumUntil).toLocaleDateString("uz-UZ")} gacha
          </div>
        )}
      </div>

      {/* Pricing Cards */}
      <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
        {data.plans.map((plan) => {
          const isSelected = selectedPlan === plan.key;
          const discountPct = Math.round(
            ((plan.marketPrice - plan.price) / plan.marketPrice) * 100
          );
          return (
            <motion.div
              key={plan.key}
              whileHover={{ y: -4 }}
              onClick={() => setSelectedPlan(plan.key)}
              className={`relative cursor-pointer rounded-3xl border-2 p-7 transition ${
                isSelected
                  ? "border-brand-600 bg-white shadow-xl shadow-brand-600/10 dark:bg-slate-900"
                  : "border-slate-200 bg-white/80 hover:border-brand-300 dark:border-slate-800 dark:bg-slate-900/80"
              }`}
            >
              {plan.popular && (
                <span className="absolute -top-3 right-6 rounded-full bg-brand-600 px-3 py-1 text-[11px] font-bold text-white shadow">
                  Eng ommabop
                </span>
              )}
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  {plan.name}
                </h2>
                <span className="rounded-lg bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                  -{discountPct}%
                </span>
              </div>

              <div className="mt-4 flex items-baseline gap-2">
                <span className="font-mono text-3xl font-extrabold text-slate-900 dark:text-white">
                  {plan.price.toLocaleString("ru-RU")}
                </span>
                <span className="text-xs font-semibold text-slate-500">so‘m</span>
                <span className="ml-auto text-xs text-slate-400 line-through">
                  {plan.marketPrice.toLocaleString("ru-RU")} so‘m
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                {plan.durationDays} kun to‘liq kirish
              </p>

              <ul className="mt-6 space-y-2.5 text-xs text-slate-700 dark:text-slate-300">
                {[
                  "Barcha 60 ta bilet (#1–#60)",
                  "Cheksiz aralash imtihonlar",
                  "Qat’iy rejim (3 ta xato = yakun)",
                  "1200 savollik Marafon va Qaydlar",
                  "Chorraha simulyatori va Sertifikat",
                ].map((feat) => (
                  <li key={feat} className="flex items-center gap-2">
                    <Check className="h-4 w-4 shrink-0 text-brand-600" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
          );
        })}
      </div>

      {/* Checkout Panel */}
      <div className="mt-10 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        <h3 className="text-lg font-bold text-slate-900 dark:text-white">
          Uzcard / Humo orqali to‘lov usulini tanlang
        </h3>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => setProvider("P2P_CARD")}
            className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition ${
              provider === "P2P_CARD"
                ? "border-brand-600 bg-brand-50/70 dark:bg-brand-950/40"
                : "border-slate-200 dark:border-slate-800"
            }`}
          >
            <CreditCard className="h-5 w-5 text-brand-600" />
            <div>
              <p className="text-sm font-bold">Uzcard / Humo Karta</p>
              <p className="text-[11px] text-slate-500">Noyob aniq summa bilan</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setProvider("PAYME")}
            className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition ${
              provider === "PAYME"
                ? "border-brand-600 bg-brand-50/70 dark:bg-brand-950/40"
                : "border-slate-200 dark:border-slate-800"
            }`}
          >
            <Zap className="h-5 w-5 text-sky-500" />
            <div>
              <p className="text-sm font-bold">Payme (Avto)</p>
              <p className="text-[11px] text-slate-500">
                {data.settings.paymeConfigured ? "Avto-tasdiq faol" : "Merchant kalit kutilmoqda"}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setProvider("CLICK")}
            className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition ${
              provider === "CLICK"
                ? "border-brand-600 bg-brand-50/70 dark:bg-brand-950/40"
                : "border-slate-200 dark:border-slate-800"
            }`}
          >
            <Sparkles className="h-5 w-5 text-indigo-500" />
            <div>
              <p className="text-sm font-bold">Click (Avto)</p>
              <p className="text-[11px] text-slate-500">
                {data.settings.clickConfigured ? "Avto-tasdiq faol" : "Merchant kalit kutilmoqda"}
              </p>
            </div>
          </button>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-6 dark:border-slate-800">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="h-4 w-4 text-brand-600" />
            <span>To‘lov tasdiqlangan zahoti Premium avtomatik yoqiladi</span>
          </div>

          <button
            type="button"
            disabled={creating}
            onClick={() => void handleCreateOrder()}
            className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-6 py-3 text-sm font-bold text-white shadow-md hover:bg-brand-700 disabled:opacity-60"
          >
            {creating && <Loader2 className="h-4 w-4 animate-spin" />}
            To‘lovni boshlash
          </button>
        </div>

        {/* Active Payment Order Box */}
        {activeOrder && (
          <div className="mt-6 rounded-2xl border border-brand-200 bg-brand-50/50 p-5 dark:border-brand-900/50 dark:bg-brand-950/20">
            {activeOrder.status === "PAID" ? (
              <div className="flex items-center gap-3 text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-6 w-6" />
                <div>
                  <p className="font-bold">To‘lov muvaffaqiyatli tasdiqlandi!</p>
                  <p className="text-xs">Sizning Premium obunangiz faollashtirildi.</p>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase text-brand-700 dark:text-brand-300">
                    Buyurtma #{activeOrder.id.slice(-8)} • Kutilmoqda
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-brand-600" />
                    Avto-tekshiruv faol...
                  </span>
                </div>

                {activeOrder.provider === "P2P_CARD" ? (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="rounded-xl bg-white p-4 dark:bg-slate-900">
                      <p className="text-xs text-slate-500">Qabul qiluvchi karta ({activeOrder.cardHolder}):</p>
                      <div className="mt-1 flex items-center justify-between">
                        <span className="font-mono text-base font-extrabold text-slate-900 dark:text-white">
                          {activeOrder.cardNumber}
                        </span>
                        <button
                          type="button"
                          onClick={() => copyText(activeOrder.cardNumber.replace(/\s+/g, ""), "Karta raqami")}
                          className="rounded-lg p-1.5 text-brand-600 hover:bg-brand-50 dark:text-brand-400 dark:hover:bg-brand-950/50"
                        >
                          <Copy className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <div className="rounded-xl bg-white p-4 dark:bg-slate-900">
                      <p className="text-xs text-slate-500">Aynan shu summani o‘tkazing (avto-tanish uchun):</p>
                      <div className="mt-1 flex items-center justify-between">
                        <span className="font-mono text-base font-extrabold text-brand-600 dark:text-brand-400">
                          {activeOrder.uniqueAmount.toLocaleString("ru-RU")} so‘m
                        </span>
                        <button
                          type="button"
                          onClick={() => copyText(String(activeOrder.uniqueAmount), "Aniq summa")}
                          className="rounded-lg p-1.5 text-brand-600 hover:bg-brand-50 dark:text-brand-400 dark:hover:bg-brand-950/50"
                        >
                          <Copy className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ) : activeOrder.checkoutUrl ? (
                  <a
                    href={activeOrder.checkoutUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2 text-xs font-bold text-white"
                  >
                    To‘lov sahifasini ochish
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                ) : (
                  <p className="text-xs text-amber-700 dark:text-amber-300">
                    Serverda ushbu provayder kalitlari kiritilmagan. Admin karta orqali P2P to‘lovdan foydalanishingiz mumkin.
                  </p>
                )}

                <form onSubmit={handleSubmitReceipt} className="flex gap-2">
                  <input
                    type="text"
                    value={receiptNote}
                    onChange={(e) => setReceiptNote(e.target.value)}
                    placeholder="O‘tkazma vaqti yoki karta oxirgi 4 raqami (ixtiyoriy)..."
                    className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none dark:border-slate-700 dark:bg-slate-900"
                  />
                  <button
                    type="submit"
                    disabled={savingReceipt}
                    className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white dark:bg-brand-600"
                  >
                    Izoh yuborish
                  </button>
                </form>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
