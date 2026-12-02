import { motion } from "framer-motion";
import {
  CheckCircle2,
  Compass,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  XCircle,
} from "lucide-react";
import { useEffect, useState } from "react";
import { ParkingSimulator } from "../components/ParkingSimulator";
import {
  INTERSECTION_CATEGORIES,
  INTERSECTION_SCENARIOS,
  type IntersectionCategory,
  type SimVehicle,
} from "../data/intersectionsData";

export function IntersectionSimPage() {
  const [pageTab, setPageTab] = useState<"intersections" | "parking">("intersections");
  const [category, setCategory] = useState<IntersectionCategory>("all");
  const [scenarioId, setScenarioId] = useState<string>(INTERSECTION_SCENARIOS[0].id);
  const [userSequence, setUserSequence] = useState<string[]>([]);
  const [wrongClickMsg, setWrongClickMsg] = useState<string | null>(null);
  const [animatingFull, setAnimatingFull] = useState(false);
  const [solvedIds, setSolvedIds] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("yhq_solved_intersections") || "[]");
    } catch {
      return [];
    }
  });

  const filtered =
    category === "all"
      ? INTERSECTION_SCENARIOS
      : INTERSECTION_SCENARIOS.filter((s) => s.category === category);

  const current =
    filtered.find((s) => s.id === scenarioId) || filtered[0] || INTERSECTION_SCENARIOS[0];

  useEffect(() => {
    document.title = "Chorraha & Parkovka Simulyatori — AvtoIQ";
  }, []);

  const resetScenario = (nextId?: string) => {
    if (nextId) setScenarioId(nextId);
    setUserSequence([]);
    setWrongClickMsg(null);
    setAnimatingFull(false);
  };

  const expectedNextOrder = userSequence.length + 1;
  const allSolvedForCurrent = userSequence.length >= current.vehicles.length;

  const handleVehicleClick = (v: SimVehicle) => {
    if (allSolvedForCurrent || userSequence.includes(v.id)) return;
    if (v.passOrder === expectedNextOrder) {
      const nextSeq = [...userSequence, v.id];
      setUserSequence(nextSeq);
      setWrongClickMsg(null);
      if (nextSeq.length >= current.vehicles.length && !solvedIds.includes(current.id)) {
        const updated = [...solvedIds, current.id];
        setSolvedIds(updated);
        localStorage.setItem("yhq_solved_intersections", JSON.stringify(updated));
      }
    } else {
      setWrongClickMsg(
        `Noto‘g‘ri! ${expectedNextOrder}-bo‘lib «${v.label}» o‘ta olmaydi — qoidaga e’tibor bering.`
      );
    }
  };

  const playFullAnimation = () => {
    setWrongClickMsg(null);
    setAnimatingFull(true);
    setUserSequence(
      [...current.vehicles]
        .sort((a, b) => a.passOrder - b.passOrder)
        .map((v) => v.id)
    );
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 dark:bg-brand-950/60 dark:text-brand-300">
            <Compass className="h-3.5 w-3.5" />
            30+ Animatsiyali Simulyator
          </span>
          <h1 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
            Chorrahadan o‘tish va Parkovka Konstruktori
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Transport vositalarini to‘g‘ri o‘tish tartibida (1 → 2 → 3) bosing va animatsiyada ko‘ring.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setPageTab("intersections")}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              pageTab === "intersections"
                ? "bg-brand-600 text-white"
                : "text-slate-600 dark:text-slate-300"
            }`}
          >
            Chorrahalar ({solvedIds.length}/{INTERSECTION_SCENARIOS.length})
          </button>
          <button
            type="button"
            onClick={() => setPageTab("parking")}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              pageTab === "parking"
                ? "bg-brand-600 text-white"
                : "text-slate-600 dark:text-slate-300"
            }`}
          >
            Qiyalik & Parkovka
          </button>
        </div>
      </div>

      {pageTab === "parking" ? (
        <ParkingSimulator />
      ) : (
        <>
          {/* Category Filters */}
          <div className="mb-5 flex flex-wrap gap-2">
            {INTERSECTION_CATEGORIES.map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={() => {
                  setCategory(c.key);
                  const first =
                    c.key === "all"
                      ? INTERSECTION_SCENARIOS[0]
                      : INTERSECTION_SCENARIOS.find((s) => s.category === c.key);
                  if (first) resetScenario(first.id);
                }}
                className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                  category === c.key
                    ? "border-brand-600 bg-brand-600 text-white"
                    : "border-slate-200 bg-white text-slate-600 hover:border-brand-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Scenario Selector Sidebar */}
            <div className="max-h-[540px] space-y-2 overflow-y-auto pr-1 lg:col-span-4">
              {filtered.map((sc) => {
                const isActive = sc.id === current.id;
                const isSolved = solvedIds.includes(sc.id);
                return (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => resetScenario(sc.id)}
                    className={`flex w-full items-start justify-between gap-2 rounded-2xl border p-3.5 text-left transition ${
                      isActive
                        ? "border-brand-600 bg-brand-50/90 text-brand-950 dark:bg-brand-950/50 dark:text-white"
                        : "border-slate-200 bg-white hover:border-brand-300 dark:border-slate-800 dark:bg-slate-900"
                    }`}
                  >
                    <div>
                      <p className="text-xs font-bold">{sc.title}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500">{sc.subtitle}</p>
                    </div>
                    {isSolved && (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Interactive SVG Arena + Controls */}
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-8 dark:border-slate-800 dark:bg-slate-900">
              <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-2">
                {/* Road SVG */}
                <div className="relative flex flex-col items-center rounded-2xl border border-slate-200 bg-slate-100 p-4 dark:border-slate-800 dark:bg-slate-950">
                  <svg viewBox="0 0 260 260" className="h-64 w-64 select-none">
                    {/* Grass / Ground */}
                    <rect width="260" height="260" rx="18" fill="#1e293b" />
                    <rect x="6" y="6" width="84" height="84" rx="12" fill="#065f46" fillOpacity="0.45" />
                    <rect x="170" y="6" width="84" height="84" rx="12" fill="#065f46" fillOpacity="0.45" />
                    <rect x="6" y="170" width="84" height="84" rx="12" fill="#065f46" fillOpacity="0.45" />
                    <rect x="170" y="170" width="84" height="84" rx="12" fill="#065f46" fillOpacity="0.45" />

                    {/* Asphalt Roads */}
                    {current.roadType !== "t_junction" ? (
                      <rect x="94" y="0" width="72" height="260" fill="#475569" />
                    ) : (
                      <rect x="94" y="100" width="72" height="160" fill="#475569" />
                    )}
                    <rect x="0" y="94" width="260" height="72" fill="#475569" />

                    {/* Roundabout Island */}
                    {current.roadType === "roundabout" && (
                      <>
                        <circle cx="130" cy="130" r="68" fill="#475569" stroke="#cbd5e1" strokeWidth="2" />
                        <circle cx="130" cy="130" r="30" fill="#10b981" fillOpacity="0.7" stroke="#ffffff" strokeWidth="2" />
                      </>
                    )}

                    {/* Tram Tracks */}
                    {current.roadType === "tram_cross" && (
                      <>
                        <line x1="0" y1="126" x2="260" y2="126" stroke="#cbd5e1" strokeWidth="2" />
                        <line x1="0" y1="134" x2="260" y2="134" stroke="#cbd5e1" strokeWidth="2" />
                      </>
                    )}

                    {/* Center Lane Dashes */}
                    {current.roadType !== "roundabout" && (
                      <>
                        <line x1="130" y1="0" x2="130" y2="88" stroke="#e2e8f0" strokeDasharray="6 6" strokeWidth="2" />
                        <line x1="130" y1="172" x2="130" y2="260" stroke="#e2e8f0" strokeDasharray="6 6" strokeWidth="2" />
                        <line x1="0" y1="130" x2="88" y2="130" stroke="#e2e8f0" strokeDasharray="6 6" strokeWidth="2" />
                        <line x1="172" y1="130" x2="260" y2="130" stroke="#e2e8f0" strokeDasharray="6 6" strokeWidth="2" />
                      </>
                    )}

                    {/* Traffic Light Indicators */}
                    {current.trafficLight && (
                      <>
                        <circle
                          cx="176"
                          cy="176"
                          r="7"
                          fill={
                            current.trafficLight.vertical === "green"
                              ? "#22c55e"
                              : current.trafficLight.vertical === "amber"
                              ? "#f59e0b"
                              : "#ef4444"
                          }
                          stroke="#ffffff"
                          strokeWidth="1.5"
                        />
                        <circle
                          cx="84"
                          cy="176"
                          r="7"
                          fill={
                            current.trafficLight.horizontal === "green"
                              ? "#22c55e"
                              : current.trafficLight.horizontal === "amber"
                              ? "#f59e0b"
                              : "#ef4444"
                          }
                          stroke="#ffffff"
                          strokeWidth="1.5"
                        />
                      </>
                    )}

                    {/* Traffic Regulator in center */}
                    {current.regulatorPose && (
                      <g transform="translate(130, 130)">
                        <circle r="11" fill="#f8fafc" stroke="#0f172a" strokeWidth="2" />
                        {current.regulatorPose === "right_arm" && (
                          <line x1="0" y1="0" x2="-18" y2="0" stroke="#facc15" strokeWidth="4" strokeLinecap="round" />
                        )}
                        {current.regulatorPose === "side" && (
                          <>
                            <line x1="-15" y1="0" x2="15" y2="0" stroke="#facc15" strokeWidth="3.5" strokeLinecap="round" />
                          </>
                        )}
                        {current.regulatorPose === "hand_up" && (
                          <circle cx="0" cy="-14" r="4" fill="#facc15" />
                        )}
                        <circle r="4" fill="#1d4ed8" />
                      </g>
                    )}

                    {/* Vehicles (Clickable & Animated!) */}
                    {current.vehicles.map((v) => {
                      const orderPickedIdx = userSequence.indexOf(v.id);
                      const hasMoved = orderPickedIdx >= 0;
                      const tx = hasMoved ? v.endX : v.startX;
                      const ty = hasMoved ? v.endY : v.startY;
                      const trot = hasMoved ? v.endRot : v.rot;

                      return (
                        <motion.g
                          key={v.id}
                          onClick={() => handleVehicleClick(v)}
                          animate={{ x: tx, y: ty, rotate: trot }}
                          transition={{ type: "spring", stiffness: 90, damping: 16 }}
                          style={{ originX: "0px", originY: "0px", cursor: "pointer" }}
                        >
                          <rect
                            x={v.kind === "tram" || v.kind === "bus" || v.kind === "truck" ? -13 : -11}
                            y={v.kind === "tram" || v.kind === "bus" ? -24 : -19}
                            width={v.kind === "tram" || v.kind === "bus" || v.kind === "truck" ? 26 : 22}
                            height={v.kind === "tram" || v.kind === "bus" ? 48 : 38}
                            rx="6"
                            fill={v.color}
                            stroke={hasMoved ? "#fde047" : "#ffffff"}
                            strokeWidth={hasMoved ? "2.5" : "1.8"}
                          />
                          {/* Windshield */}
                          <rect x="-8" y="-12" width="16" height="9" rx="2" fill="#0f172a" fillOpacity="0.6" />
                          {/* Ambulance flashing siren */}
                          {v.kind === "ambulance" && (
                            <circle cx="0" cy="-1" r="4" fill="#38bdf8" stroke="#ffffff" strokeWidth="1" />
                          )}
                          {/* Blinking Turn Signal */}
                          {v.signal === "left" && (
                            <circle cx="-10" cy="-16" r="3" fill="#facc15" />
                          )}
                          {v.signal === "right" && (
                            <circle cx="10" cy="-16" r="3" fill="#facc15" />
                          )}
                          {/* Order Number Badge */}
                          <circle cx="0" cy="7" r="8" fill="#0f172a" fillOpacity="0.85" />
                          <text
                            x="0"
                            y="10.5"
                            textAnchor="middle"
                            fontSize="9"
                            fontWeight="bold"
                            fill="#ffffff"
                          >
                            {hasMoved ? orderPickedIdx + 1 : v.label.slice(0, 1)}
                          </text>
                        </motion.g>
                      );
                    })}
                  </svg>

                  {current.signSummary && (
                    <p className="mt-2 rounded-xl bg-white px-3 py-1.5 text-center text-[11px] font-semibold text-slate-700 shadow-sm dark:bg-slate-900 dark:text-slate-300">
                      {current.signSummary}
                    </p>
                  )}
                </div>

                {/* Question & Interactive Sequence Selection */}
                <div>
                  <span className="inline-flex items-center gap-1 rounded-lg bg-brand-50 px-2.5 py-1 text-[11px] font-bold text-brand-700 dark:bg-brand-950 dark:text-brand-300">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    {current.ruleRef}
                  </span>
                  <h2 className="mt-2.5 text-lg font-bold text-slate-900 dark:text-white">
                    {current.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                    {current.question}
                  </p>

                  <p className="mt-4 text-xs font-bold text-slate-500">
                    {allSolvedForCurrent
                      ? "Barcha transportlar harakatlandi!"
                      : `${expectedNextOrder}-o‘tadigan transportni tanlang:`}
                  </p>

                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {current.vehicles.map((v) => {
                      const pos = userSequence.indexOf(v.id);
                      const picked = pos >= 0;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          disabled={picked}
                          onClick={() => handleVehicleClick(v)}
                          className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                            picked
                              ? "border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200"
                              : "border-slate-200 bg-slate-50 hover:border-brand-500 dark:border-slate-800 dark:bg-slate-950"
                          }`}
                        >
                          <span
                            className="h-3 w-3 rounded-full"
                            style={{ backgroundColor: v.color }}
                          />
                          {v.label}
                          {picked && <span className="font-mono">#{pos + 1}</span>}
                        </button>
                      );
                    })}
                  </div>

                  {wrongClickMsg && (
                    <div className="mt-3 flex items-start gap-2 rounded-xl bg-rose-50 p-3 text-xs font-semibold text-rose-700 dark:bg-rose-950/50 dark:text-rose-200">
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{wrongClickMsg}</span>
                    </div>
                  )}

                  {(allSolvedForCurrent || animatingFull) && (
                    <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4 text-xs leading-relaxed text-emerald-950 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-100">
                      <p className="flex items-center gap-1.5 font-bold">
                        <Sparkles className="h-4 w-4 text-emerald-600" />
                        Qoida izohi:
                      </p>
                      <p className="mt-1">{current.explanation}</p>
                    </div>
                  )}

                  <div className="mt-5 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => resetScenario()}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold hover:bg-slate-50 dark:border-slate-700"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Qayta boshlash
                    </button>
                    <button
                      type="button"
                      onClick={playFullAnimation}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700"
                    >
                      <Play className="h-3.5 w-3.5" />
                      To‘g‘ri harakatni ko‘rish
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
