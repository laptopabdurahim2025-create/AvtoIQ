import {
  CheckCircle2,
  Coins,
  Crown,
  Gift,
  Loader2,
  ShoppingBag,
  Sparkles,
  Target,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { api, getApiErrorMessage } from "../lib/api";

interface MissionItem {
  key: string;
  title: string;
  description: string;
  target: number;
  rewardXp: number;
  rewardCoins: number;
  period: "DAILY" | "WEEKLY";
  progress: number;
  completed: boolean;
  claimed: boolean;
}

interface ShopItem {
  key: string;
  itemType: "FRAME" | "TITLE" | "BOOST";
  name: string;
  description: string;
  price: number;
  previewClass: string;
}

interface WalletState {
  xp: number;
  coins: number;
  equippedFrame: string | null;
  equippedTitle: string | null;
}

export function MissionsShopPage() {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const [missions, setMissions] = useState<MissionItem[]>([]);
  const [shopItems, setShopItems] = useState<ShopItem[]>([]);
  const [ownedKeys, setOwnedKeys] = useState<string[]>([]);
  const [wallet, setWallet] = useState<WalletState>({
    xp: 0,
    coins: 0,
    equippedFrame: null,
    equippedTitle: null,
  });
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const loadMissions = useCallback(async () => {
    try {
      const res = await api.get<{
        missions: MissionItem[];
        wallet: WalletState;
        ownedKeys: string[];
        shopItems: ShopItem[];
      }>("/missions");
      setMissions(res.data.missions);
      setWallet(res.data.wallet);
      setOwnedKeys(res.data.ownedKeys);
      setShopItems(res.data.shopItems);
    } catch (err) {
      showToast(getApiErrorMessage(err, "Ma’lumotlarni yuklab bo‘lmadi."), "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    document.title = "Missiyalar & XP Do‘kon — AvtoIQ";
    if (user) void loadMissions();
  }, [user, loadMissions]);

  const handleClaim = async (missionKey: string) => {
    setBusyKey(missionKey);
    try {
      await api.post("/missions/claim", { missionKey });
      showToast("Mukofot hamyoningizga tushdi!", "success");
      await Promise.all([loadMissions(), refreshUser()]);
    } catch (err) {
      showToast(getApiErrorMessage(err, "Mukofotni olib bo‘lmadi."), "error");
    } finally {
      setBusyKey(null);
    }
  };

  const handleBuy = async (itemKey: string) => {
    setBusyKey(itemKey);
    try {
      await api.post("/missions/shop/buy", { itemKey });
      showToast("Sotib olindi va profilingizga o‘rnatildi!", "success");
      await Promise.all([loadMissions(), refreshUser()]);
    } catch (err) {
      showToast(getApiErrorMessage(err, "Xarid amalga oshmadi."), "error");
    } finally {
      setBusyKey(null);
    }
  };

  const handleEquip = async (itemKey: string) => {
    setBusyKey(itemKey);
    try {
      await api.post("/missions/shop/equip", { itemKey });
      showToast("Bezak taqildi!", "success");
      await Promise.all([loadMissions(), refreshUser()]);
    } catch (err) {
      showToast(getApiErrorMessage(err, "O‘rnatib bo‘lmadi."), "error");
    } finally {
      setBusyKey(null);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[65vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-brand-600" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500 text-white shadow-lg shadow-amber-500/25">
            <Gift className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
              Kunlik Missiyalar & XP Do‘koni
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Topshiriqlarni bajarib virtual tangalar yig‘ing va profilingizni bezang (100% bepul).
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-1.5 font-mono text-sm font-extrabold text-brand-600">
            <Sparkles className="h-4 w-4" />
            {wallet.xp} XP
          </div>
          <div className="h-4 w-px bg-slate-200 dark:bg-slate-700" />
          <div className="flex items-center gap-1.5 font-mono text-sm font-extrabold text-amber-500">
            <Coins className="h-4 w-4" />
            {wallet.coins} Tanga
          </div>
        </div>
      </div>

      {/* Missions Grid */}
      <div className="mb-10 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-5 flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
          <Target className="h-5 w-5 text-brand-600" />
          Faol Topshiriqlar
        </h2>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {missions.map((m) => {
            const pct = Math.min(100, Math.round((m.progress / m.target) * 100));
            return (
              <div
                key={m.key}
                className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                        m.period === "WEEKLY"
                          ? "bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300"
                          : "bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300"
                      }`}
                    >
                      {m.period === "WEEKLY" ? "HAFTALIK" : "KUNLIK"}
                    </span>
                    <span className="font-mono text-xs font-bold text-amber-600">
                      +{m.rewardXp} XP • +{m.rewardCoins} tanga
                    </span>
                  </div>
                  <h3 className="mt-2 text-sm font-bold text-slate-900 dark:text-white">
                    {m.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">{m.description}</p>
                </div>

                <div className="mt-4">
                  <div className="mb-1.5 flex justify-between text-[11px] font-bold">
                    <span>Jarayon</span>
                    <span className="font-mono">
                      {m.progress} / {m.target}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div
                      style={{ width: `${pct}%` }}
                      className="h-full rounded-full bg-brand-600 transition-all"
                    />
                  </div>

                  <div className="mt-3">
                    {m.claimed ? (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600">
                        <CheckCircle2 className="h-4 w-4" />
                        Mukofot olingan ✓
                      </span>
                    ) : m.completed ? (
                      <button
                        type="button"
                        disabled={busyKey === m.key}
                        onClick={() => void handleClaim(m.key)}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                      >
                        <Gift className="h-4 w-4" />
                        Mukofotni olish
                      </button>
                    ) : (
                      <span className="text-[11px] font-semibold text-slate-400">
                        Bajarilmoqda...
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Cosmetic Shop */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-5 flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
          <ShoppingBag className="h-5 w-5 text-brand-600" />
          Avatar Ramkalari va Unvonlar Do‘koni
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shopItems.map((item) => {
            const owned = ownedKeys.includes(item.key);
            const isEquipped =
              wallet.equippedFrame === item.key ||
              wallet.equippedTitle === item.name.replace("Unvon: ", "");
            return (
              <div
                key={item.key}
                className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-slate-50/70 p-5 dark:border-slate-800 dark:bg-slate-950/60"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-xl text-xs font-bold ${
                        item.itemType === "FRAME"
                          ? `bg-slate-200 dark:bg-slate-800 ${item.previewClass}`
                          : item.previewClass
                      }`}
                    >
                      <Crown className="h-5 w-5" />
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2.5 py-1 font-mono text-xs font-extrabold text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
                      <Coins className="h-3.5 w-3.5" />
                      {item.price}
                    </span>
                  </div>
                  <h3 className="mt-4 text-sm font-bold text-slate-900 dark:text-white">
                    {item.name}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">{item.description}</p>
                </div>

                <div className="mt-4">
                  {item.itemType === "BOOST" ? (
                    <button
                      type="button"
                      disabled={busyKey === item.key || wallet.coins < item.price}
                      onClick={() => void handleBuy(item.key)}
                      className="w-full rounded-xl bg-sky-600 py-2 text-xs font-bold text-white hover:bg-sky-700 disabled:opacity-50"
                    >
                      Sotib olish (+50 XP)
                    </button>
                  ) : isEquipped ? (
                    <span className="block w-full rounded-xl bg-emerald-100 py-2 text-center text-xs font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                      Hozir taqilgan ✓
                    </span>
                  ) : owned ? (
                    <button
                      type="button"
                      disabled={busyKey === item.key}
                      onClick={() => void handleEquip(item.key)}
                      className="w-full rounded-xl border border-brand-500 bg-brand-50 py-2 text-xs font-bold text-brand-700 hover:bg-brand-100 dark:bg-brand-950/50 dark:text-brand-300 dark:hover:bg-brand-900/60"
                    >
                      Profilga o‘rnatish
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busyKey === item.key || wallet.coins < item.price}
                      onClick={() => void handleBuy(item.key)}
                      className="w-full rounded-xl bg-brand-600 py-2 text-xs font-bold text-white hover:bg-brand-700 disabled:opacity-50"
                    >
                      Sotib olish ({item.price} tanga)
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
