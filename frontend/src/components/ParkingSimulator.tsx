import { useState } from "react";
import { CheckCircle2, HelpCircle, RotateCw } from "lucide-react";

type SlopeScenario = "up_curb" | "up_no_curb" | "down_curb" | "down_no_curb";

const SLOPE_INFO: Record<
  SlopeScenario,
  {
    title: string;
    curb: boolean;
    dir: "chap" | "o‘ng";
    wheelAngle: number;
    explanation: string;
  }
> = {
  up_curb: {
    title: "Ko‘tarilishda • Bordyur (tosh) BOR",
    curb: true,
    dir: "chap",
    wheelAngle: -32,
    explanation:
      "Old g‘ildiraklarni yo‘l markaziga (CHAPGA) buring! Mashina orqaga siljisa, old g‘ildirak orqa tomoni bordyurga tiralib to‘xtaydi.",
  },
  up_no_curb: {
    title: "Ko‘tarilishda • Bordyur YO‘Q",
    curb: false,
    dir: "o‘ng",
    wheelAngle: 32,
    explanation:
      "Bordyur bo‘lmasa, mashina orqaga siljiganda qatnov qismiga chiqib ketmasligi uchun g‘ildirakni O‘NGGA (yo‘l chetiga) buring!",
  },
  down_curb: {
    title: "Tushishda • Bordyur BOR",
    curb: true,
    dir: "o‘ng",
    wheelAngle: 32,
    explanation:
      "Pastga qiyalikda g‘ildiraklarni O‘NGGA (bordyur tomonga) buring — mashina oldinga siljisa ham bordyur to‘xtatib qoladi.",
  },
  down_no_curb: {
    title: "Tushishda • Bordyur YO‘Q",
    curb: false,
    dir: "o‘ng",
    wheelAngle: 32,
    explanation:
      "Pastga tushishda bordyur bo‘lmasa ham O‘NGGA buriladi — har qanday siljishda avtomobil yo‘l o‘rtasiga emas, chetiga chiqadi.",
  },
};

export function ParkingSimulator() {
  const [scenario, setScenario] = useState<SlopeScenario>("up_curb");
  const [parkMode, setParkMode] = useState<"parallel" | "box">("parallel");
  const [userGuess, setUserGuess] = useState<"chap" | "o‘ng" | null>(null);

  const info = SLOPE_INFO[scenario];
  const isCorrect = userGuess === info.dir;

  return (
    <div className="space-y-6">
      {/* Wheel Turn on Slopes */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              Qiyalikda to‘xtab turganda g‘ildirakni qayerga burish kerak?
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Imtihonlarda eng ko‘p xato qilinadigan mavzu! Qiyalik turini tanlang va sinab ko‘ring.
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-xl bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
            <RotateCw className="h-3.5 w-3.5" />
            Qoida: Faqat «Ko‘tarilish + Bordyur bor» holatida CHAPGA!
          </span>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-2.5 lg:col-span-5">
            {(Object.keys(SLOPE_INFO) as SlopeScenario[]).map((k) => {
              const row = SLOPE_INFO[k];
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    setScenario(k);
                    setUserGuess(null);
                  }}
                  className={`flex w-full items-center justify-between rounded-2xl border p-3.5 text-left text-xs font-bold transition ${
                    scenario === k
                      ? "border-brand-600 bg-brand-50 text-brand-900 dark:bg-brand-950/50 dark:text-brand-200"
                      : "border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-950"
                  }`}
                >
                  <span>{row.title}</span>
                  <span className="rounded-lg bg-white px-2 py-0.5 text-[10px] shadow-sm dark:bg-slate-900">
                    {row.curb ? "Bordyur bor" : "Yo‘l yoqasi"}
                  </span>
                </button>
              );
            })}

            <div className="pt-3">
              <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-300">
                <HelpCircle className="h-3.5 w-3.5 text-brand-600" />
                G‘ildirakni qayerga burasiz?
              </p>
              <div className="grid grid-cols-2 gap-2">
                {(["chap", "o‘ng"] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setUserGuess(g)}
                    className={`rounded-xl border py-2.5 text-xs font-bold uppercase transition ${
                      userGuess === g
                        ? g === info.dir
                          ? "border-emerald-500 bg-emerald-600 text-white"
                          : "border-rose-500 bg-rose-600 text-white"
                        : "border-slate-200 hover:border-brand-400 dark:border-slate-700"
                    }`}
                  >
                    {g}GA burish
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-slate-50 p-5 lg:col-span-7 dark:border-slate-800 dark:bg-slate-950">
            <svg viewBox="0 0 360 190" className="mx-auto w-full max-w-md">
              {/* Road asphalt */}
              <rect x="20" y="20" width="240" height="150" rx="16" fill="#334155" />
              <line
                x1="80"
                y1="24"
                x2="80"
                y2="166"
                stroke="#cbd5e1"
                strokeDasharray="10 8"
                strokeWidth="3"
              />
              {/* Curb vs Soft Shoulder */}
              {info.curb ? (
                <rect x="260" y="20" width="22" height="150" rx="4" fill="#94a3b8" />
              ) : (
                <rect x="260" y="20" width="40" height="150" rx="4" fill="#a8a29e" fillOpacity="0.45" />
              )}
              <text
                x="275"
                y="95"
                fontSize="10"
                fill="#475569"
                transform="rotate(-90 275 95)"
                textAnchor="middle"
                fontWeight="bold"
              >
                {info.curb ? "BORDYUR" : "YO‘L YOQASI"}
              </text>

              {/* Slope direction arrow */}
              <text x="46" y="45" fill="#f8fafc" fontSize="11" fontWeight="bold">
                {scenario.startsWith("up") ? "↑ TEPAGA" : "↓ PASTGA"}
              </text>

              {/* Car body (top-down) */}
              <g transform="translate(175, 62)">
                {/* Turned front wheels */}
                <rect
                  x="-6"
                  y="14"
                  width="9"
                  height="20"
                  rx="3"
                  fill="#0f172a"
                  transform={`rotate(${userGuess ? (userGuess === "chap" ? -32 : 32) : info.wheelAngle} -1 24)`}
                />
                <rect
                  x="43"
                  y="14"
                  width="9"
                  height="20"
                  rx="3"
                  fill="#0f172a"
                  transform={`rotate(${userGuess ? (userGuess === "chap" ? -32 : 32) : info.wheelAngle} 47 24)`}
                />
                {/* Rear wheels */}
                <rect x="-5" y="70" width="8" height="20" rx="3" fill="#0f172a" />
                <rect x="43" y="70" width="8" height="20" rx="3" fill="#0f172a" />
                {/* Car chassis */}
                <rect x="2" y="4" width="42" height="96" rx="12" fill="rgb(var(--brand-500))" />
                <rect x="7" y="22" width="32" height="22" rx="5" fill="#0f172a" fillOpacity="0.7" />
                <rect x="7" y="64" width="32" height="16" rx="4" fill="#0f172a" fillOpacity="0.6" />
              </g>
            </svg>

            <div className="mt-4 rounded-2xl bg-white p-4 text-xs leading-relaxed shadow-sm dark:bg-slate-900">
              {userGuess ? (
                <div className="flex items-start gap-2">
                  <CheckCircle2
                    className={`mt-0.5 h-4 w-4 shrink-0 ${
                      isCorrect ? "text-emerald-600" : "text-amber-500"
                    }`}
                  />
                  <div>
                    <p className="font-bold text-slate-900 dark:text-white">
                      {isCorrect ? "To‘g‘ri! " : "E’tibor bering: "}
                      To‘g‘ri yo‘nalish — {info.dir.toUpperCase()}GA!
                    </p>
                    <p className="mt-1 text-slate-600 dark:text-slate-300">
                      {info.explanation}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-slate-500">
                  Chapdan g‘ildirak yo‘nalishini tanlab tekshirib ko‘ring.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Parking Guides */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">
            Avtodrom: Parallel va 90° Boksga kirish algoritmi
          </h3>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setParkMode("parallel")}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-bold ${
                parkMode === "parallel"
                  ? "bg-brand-600 text-white"
                  : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
              }`}
            >
              Parallel parkovka
            </button>
            <button
              type="button"
              onClick={() => setParkMode("box")}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-bold ${
                parkMode === "box"
                  ? "bg-brand-600 text-white"
                  : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
              }`}
            >
              90° Boks (Garaj)
            </button>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-4">
          {(parkMode === "parallel"
            ? [
                "1. Oldingi mashina bilan yonma-yon (50–70 sm oraliqda) to‘xtang.",
                "2. Rulni oxirigacha o‘ngga burib, orqa ko‘zguda ortdagi mashina ko‘ringuncha yuring.",
                "3. Rulni to‘g‘rilab (1.5 aylanish) orqa g‘ildirak chiziqqa kirguncha orqaga yuring.",
                "4. Rulni oxirigacha chapga burib joyiga to‘liq joylashib oling.",
              ]
            : [
                "1. Boks chizig‘idan ~1.5 metr uzoqlikda parallel o‘tib to‘xtang.",
                "2. Rulni boks tomonga oxirigacha burib sekin orqaga kiring.",
                "3. Ikki yon ko‘zguda boks chiziqlari parallel bo‘lganda rulni to‘g‘rilang.",
                "4. To‘liq kirgach to‘xtash chizig‘ini bosmasdan to‘xtang.",
              ]
          ).map((step, i) => (
            <div
              key={i}
              className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 text-xs leading-relaxed dark:border-slate-800 dark:bg-slate-950/60"
            >
              {step}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
