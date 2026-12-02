import { motion } from "framer-motion";
import { Shield } from "lucide-react";
import { useState } from "react";

type PoseKey = "arms_side" | "right_forward" | "arm_up";

const POSES: Record<
  PoseKey,
  {
    title: string;
    subtitle: string;
    rules: Array<{ side: string; cars: string; tram: string; pedestrians: string }>;
  }
> = {
  arms_side: {
    title: "Qo‘llar yon tomonga uzatilgan yoki tushirilgan",
    subtitle: "Ko‘krak va orqa tomondan harakat taqiqlanadi; yon tomonlardan ruxsat beriladi.",
    rules: [
      { side: "Chap va o‘ng yonidan", cars: "To‘g‘riga va o‘ngga", tram: "Faqat to‘g‘riga", pedestrians: "Ko‘krak va orqaga parallel kesib o‘tish" },
      { side: "Old (ko‘krak) va orqadan", cars: "Taqiqlanadi", tram: "Taqiqlanadi", pedestrians: "Taqiqlanadi" },
    ],
  },
  right_forward: {
    title: "O‘ng qo‘l oldinga uzatilgan",
    subtitle: "Tartibga soluvchining chap yonidan barcha yo‘nalishlarga ruxsat etiladi.",
    rules: [
      { side: "Chap yonidan", cars: "Barcha yo‘nalishlarga", tram: "Faqat chapga", pedestrians: "Orqa tomondan o‘tish" },
      { side: "Old (ko‘krak) tomonidan", cars: "Faqat o‘ngga", tram: "Faqat o‘ngga", pedestrians: "Taqiqlanadi" },
      { side: "O‘ng yoni va orqasidan", cars: "Taqiqlanadi", tram: "Taqiqlanadi", pedestrians: "Orqadan o‘tish mumkin" },
    ],
  },
  arm_up: {
    title: "Qo‘l yuqoriga ko‘tarilgan",
    subtitle: "Barcha yo‘nalishlarda harakatlanish qat’iy taqiqlanadi (Sariq/Qizil ishora).",
    rules: [
      { side: "Barcha tomonlardan", cars: "Taqiqlanadi", tram: "Taqiqlanadi", pedestrians: "Taqiqlanadi" },
    ],
  },
};

export function TrafficControllerSim() {
  const [pose, setPose] = useState<PoseKey>("arms_side");
  const current = POSES[pose];

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white">
            <Shield className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Tartibga soluvchi interaktiv simulyatori
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Holatni tanlab, ruxsat etilgan yo‘nalishlarni ko‘ring
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              ["arms_side", "Qo‘llar yonda"],
              ["right_forward", "O‘ng qo‘l oldinda"],
              ["arm_up", "Qo‘l yuqorida"],
            ] as Array<[PoseKey, string]>
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setPose(key)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold ${
                pose === key
                  ? "bg-brand-600 text-white"
                  : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <motion.div
        key={pose}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3"
      >
        <div className="flex flex-col items-center justify-center rounded-2xl bg-slate-50 p-6 dark:bg-slate-950">
          <svg width="110" height="110" viewBox="0 0 110 110" aria-label={current.title}>
            <circle cx="55" cy="24" r="11" className="fill-brand-600" />
            <rect x="44" y="38" width="22" height="34" rx="8" className="fill-slate-800 dark:fill-slate-200" />
            {pose === "arms_side" && (
              <>
                <line x1="16" y1="46" x2="44" y2="46" stroke="#10B981" strokeWidth="7" strokeLinecap="round" />
                <line x1="66" y1="46" x2="94" y2="46" stroke="#10B981" strokeWidth="7" strokeLinecap="round" />
              </>
            )}
            {pose === "right_forward" && (
              <>
                <line x1="22" y1="68" x2="44" y2="46" stroke="#94A3B8" strokeWidth="6" strokeLinecap="round" />
                <line x1="55" y1="46" x2="55" y2="74" stroke="#10B981" strokeWidth="8" strokeLinecap="round" />
              </>
            )}
            {pose === "arm_up" && (
              <>
                <line x1="68" y1="46" x2="82" y2="14" stroke="#EF4444" strokeWidth="7" strokeLinecap="round" />
                <line x1="32" y1="68" x2="44" y2="46" stroke="#94A3B8" strokeWidth="6" strokeLinecap="round" />
              </>
            )}
          </svg>
          <p className="mt-3 text-center text-xs font-bold text-slate-900 dark:text-white">
            {current.title}
          </p>
          <p className="mt-1 text-center text-[11px] text-slate-500">
            {current.subtitle}
          </p>
        </div>

        <div className="space-y-3 md:col-span-2">
          {current.rules.map((r) => (
            <div
              key={r.side}
              className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 text-xs dark:border-slate-800 dark:bg-slate-950/60"
            >
              <p className="font-bold text-brand-600 dark:text-brand-400">{r.side}</p>
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                <div>
                  <span className="text-slate-400">Avtomobillar:</span>
                  <p className="font-semibold text-slate-800 dark:text-slate-200">{r.cars}</p>
                </div>
                <div>
                  <span className="text-slate-400">Tramvay:</span>
                  <p className="font-semibold text-slate-800 dark:text-slate-200">{r.tram}</p>
                </div>
                <div>
                  <span className="text-slate-400">Piyodalar:</span>
                  <p className="font-semibold text-slate-800 dark:text-slate-200">{r.pedestrians}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
