import { Gauge } from "lucide-react";
import { useState } from "react";

export function BrakingCalculator() {
  const [speed, setSpeed] = useState(60);
  const [surface, setSurface] = useState<"dry" | "wet" | "ice">("dry");

  // Standard physics estimation: reaction (1s) + braking (v^2 / (2*mu*g))
  const mu = surface === "dry" ? 0.7 : surface === "wet" ? 0.4 : 0.15;
  const vMs = speed / 3.6;
  const reactionDist = Math.round(vMs * 1.0);
  const brakingDist = Math.round((vMs * vMs) / (2 * mu * 9.81));
  const totalDist = reactionDist + brakingDist;

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center gap-2.5">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500 text-white">
          <Gauge className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Tezlik va To‘xtash masofasi kalkulyatori
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Reaksiya (1 soniya) + tormozlanish masofasining taxminiy hisobi
          </p>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="space-y-4">
          <div>
            <div className="mb-1.5 flex justify-between text-xs font-semibold">
              <span>Tezlik</span>
              <span className="font-mono text-brand-600">{speed} km/soat</span>
            </div>
            <input
              type="range"
              min={20}
              max={120}
              step={10}
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
              className="w-full accent-brand-600"
            />
          </div>

          <div className="flex gap-2">
            {(
              [
                ["dry", "Quruq asfalt"],
                ["wet", "Ho‘l yo‘l"],
                ["ice", "Yaxmalak (muz)"],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setSurface(k)}
                className={`flex-1 rounded-xl py-2 text-xs font-semibold ${
                  surface === k
                    ? "bg-brand-600 text-white"
                    : "border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="rounded-2xl bg-slate-50 p-3 dark:bg-slate-950">
            <p className="text-[11px] text-slate-500">Reaksiya yo‘li</p>
            <p className="mt-1 font-mono text-xl font-bold text-slate-900 dark:text-white">
              ~{reactionDist} m
            </p>
          </div>
          <div className="rounded-2xl bg-slate-50 p-3 dark:bg-slate-950">
            <p className="text-[11px] text-slate-500">Tormoz yo‘li</p>
            <p className="mt-1 font-mono text-xl font-bold text-amber-600">
              ~{brakingDist} m
            </p>
          </div>
          <div className="rounded-2xl bg-brand-50 p-3 dark:bg-brand-950/50">
            <p className="text-[11px] text-brand-700 dark:text-brand-300">Jami to‘xtash</p>
            <p className="mt-1 font-mono text-xl font-extrabold text-brand-700 dark:text-brand-300">
              ~{totalDist} m
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
