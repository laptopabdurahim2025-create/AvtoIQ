import {
  Award,
  BookOpen,
  Calculator,
  CheckCircle2,
  Compass,
  ExternalLink,
  HelpCircle,
  MapPin,
  Search,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BrakingCalculator } from "../components/BrakingCalculator";
import { ExamContentGuard } from "../components/ExamContentGuard";
import { TrafficControllerSim } from "../components/TrafficControllerSim";
import {
  ACADEMY_CHAPTERS,
  MJTK_FINES,
  ROAD_MARKINGS,
  UZ_PLATE_REGIONS,
} from "../data/academyData";
import { useLanguage } from "../context/LanguageContext";

export function RulesPage() {
  const { t } = useLanguage();
  const [tab, setTab] = useState<"chapters" | "markings" | "simulators" | "fines">("chapters");
  const [search, setSearch] = useState("");
  const [readIds, setReadIds] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("yhq_academy_read") || "[]");
    } catch {
      return [];
    }
  });
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});

  // Fines Calculator State
  const [bhmAmount, setBhmAmount] = useState<number>(375000);
  const [fineSearch, setFineSearch] = useState("");
  const [applyDiscount, setApplyDiscount] = useState<boolean>(true);

  // Plate Quiz State
  const [plateIdx, setPlateIdx] = useState(0);
  const [plateGuess, setPlateGuess] = useState<string | null>(null);

  useEffect(() => {
    document.title = "YHQ Akademiyasi & Qoidalar — AvtoIQ";
  }, []);

  const toggleRead = (id: string) => {
    setReadIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      localStorage.setItem("yhq_academy_read", JSON.stringify(next));
      return next;
    });
  };

  const filteredChapters = ACADEMY_CHAPTERS.filter((sec) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      sec.title.toLowerCase().includes(q) ||
      sec.summary.toLowerCase().includes(q) ||
      sec.points.some((p) => p.toLowerCase().includes(q))
    );
  });

  const filteredFines = MJTK_FINES.filter((f) => {
    if (!fineSearch.trim()) return true;
    const q = fineSearch.toLowerCase();
    return (
      f.article.toLowerCase().includes(q) ||
      f.title.toLowerCase().includes(q) ||
      f.notes.toLowerCase().includes(q)
    );
  });

  const currentPlate = UZ_PLATE_REGIONS[plateIdx % UZ_PLATE_REGIONS.length];
  const plateOptions = [
    currentPlate.region,
    UZ_PLATE_REGIONS[(plateIdx + 3) % UZ_PLATE_REGIONS.length].region,
    UZ_PLATE_REGIONS[(plateIdx + 7) % UZ_PLATE_REGIONS.length].region,
    UZ_PLATE_REGIONS[(plateIdx + 10) % UZ_PLATE_REGIONS.length].region,
  ].sort();

  const progressPct = Math.round((readIds.length / ACADEMY_CHAPTERS.length) * 100);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 dark:bg-brand-950/60 dark:text-brand-300">
            <BookOpen className="h-3.5 w-3.5" />
            12 Bobli Interaktiv Akademiya
          </span>
          <h1 className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
            {t("rulesTitle")}
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            {t("rulesDesc")}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/learn"
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-gradient-to-r from-[#2563EB] to-[#0EA5E9] px-4 py-2.5 text-xs font-extrabold text-white shadow-sm hover:opacity-95"
          >
            Interaktiv Duolingo Darslar
          </Link>
          <a
            href="https://lex.uz/docs/-5953883"
            target="_blank"
            rel="noreferrer"
            className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-brand-200 bg-brand-50 px-4 py-2.5 text-xs font-semibold text-brand-800 hover:bg-brand-100 dark:border-brand-800 dark:bg-brand-950/60 dark:text-brand-300"
          >
            {t("footerLex")}
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="mb-6 flex flex-wrap gap-2">
        {[
          { key: "chapters", label: `12 Bobli Darslik (${readIds.length}/${ACADEMY_CHAPTERS.length})`, icon: BookOpen },
          { key: "markings", label: `Yo‘l chiziqlari (${ROAD_MARKINGS.length})`, icon: Compass },
          { key: "simulators", label: "Tartibga soluvchi & Tormoz", icon: ShieldCheck },
          { key: "fines", label: "MJTK Jarima & Hudud kodlari", icon: Calculator },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key as typeof tab)}
              className={`inline-flex items-center gap-2 rounded-2xl border px-4 py-2.5 text-xs font-bold transition ${
                tab === item.key
                  ? "border-brand-600 bg-brand-600 text-white shadow-sm"
                  : "border-slate-200 bg-white text-slate-700 hover:border-brand-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: 12 CHAPTERS */}
      {tab === "chapters" && (
        <div className="space-y-6">
          {/* Progress + Search Bar */}
          <div className="grid grid-cols-1 gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-2 sm:items-center dark:border-slate-800 dark:bg-slate-900">
            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs font-bold">
                <span>O‘zlashtirish darajasi</span>
                <span className="font-mono text-brand-600">{progressPct}%</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  style={{ width: `${progressPct}%` }}
                  className="h-full rounded-full bg-brand-600 transition-all"
                />
              </div>
            </div>

            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Qoidalar bo‘yicha qidirish (masalan: tezlik, jgut, 150 m)..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-xs text-slate-900 outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          {filteredChapters.map((sec) => {
            const isRead = readIds.includes(sec.id);
            const picked = quizAnswers[sec.id];
            const isQuizDone = picked !== undefined;
            const isRight = picked === sec.checkQuestion.correctIndex;

            return (
              <section
                key={sec.id}
                className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900 sm:text-xl dark:text-white">
                      {sec.title}
                    </h2>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {sec.summary} • ~{sec.readMinutes} daqiqa o‘qish
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleRead(sec.id)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                      isRead
                        ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                        : "border border-slate-200 bg-slate-50 text-slate-600 hover:border-brand-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {isRead ? "O‘qildi ✓" : "O‘qilgan deb belgilash"}
                  </button>
                </div>

                <ul className="mt-4 space-y-2.5">
                  {sec.points.map((pt) => (
                    <li
                      key={pt}
                      className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-600 dark:text-brand-400" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>

                {/* End-of-Chapter Mini Check */}
                <ExamContentGuard shieldOnBlur={false} showWatermark={false} className="mt-5">
                  <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/50">
                    <p className="flex items-center gap-1.5 text-xs font-bold text-brand-700 dark:text-brand-300">
                      <HelpCircle className="h-3.5 w-3.5" />
                      Bob nazorat savoli:
                    </p>
                    <p className="mt-1 text-xs font-semibold text-slate-800 dark:text-slate-200">
                      {sec.checkQuestion.question}
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {sec.checkQuestion.options.map((opt, idx) => {
                        const chosen = picked === idx;
                        const correct = idx === sec.checkQuestion.correctIndex;
                        let cls =
                          "border-slate-200 bg-white text-slate-800 hover:border-brand-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200";
                        if (isQuizDone) {
                          if (correct)
                            cls =
                              "border-emerald-500 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200";
                          else if (chosen)
                            cls =
                              "border-rose-500 bg-rose-50 text-rose-900 dark:bg-rose-950/60 dark:text-rose-200";
                        }
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() =>
                              setQuizAnswers((prev) => ({ ...prev, [sec.id]: idx }))
                            }
                            className={`rounded-xl border px-3 py-1.5 text-left text-xs font-medium transition ${cls}`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {isQuizDone && (
                      <p
                        className={`mt-2.5 flex items-center gap-1.5 text-xs font-medium ${
                          isRight ? "text-emerald-700 dark:text-emerald-300" : "text-rose-700 dark:text-rose-300"
                        }`}
                      >
                        {isRight ? (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                        ) : (
                          <XCircle className="h-3.5 w-3.5 shrink-0" />
                        )}
                        {sec.checkQuestion.explanation}
                      </p>
                    )}
                  </div>
                </ExamContentGuard>
              </section>
            );
          })}
        </div>
      )}

      {/* TAB 2: ROAD MARKINGS */}
      {tab === "markings" && (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {ROAD_MARKINGS.map((mk) => (
            <div
              key={mk.code}
              className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-center justify-between">
                <span className="rounded-lg bg-brand-50 px-2.5 py-1 font-mono text-xs font-extrabold text-brand-700 dark:bg-brand-950 dark:text-brand-300">
                  Chiziq {mk.code}
                </span>
              </div>

              {/* Road Marking SVG Illustration */}
              <div className="my-4 overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800">
                <svg viewBox="0 0 220 72" className="h-18 w-full bg-slate-700">
                  <rect width="220" height="72" fill="#334155" />
                  {mk.kind === "white" && (
                    <line x1="12" y1="36" x2="208" y2="36" stroke="#ffffff" strokeWidth="6" />
                  )}
                  {mk.kind === "dashed" && (
                    <line
                      x1="12"
                      y1="36"
                      x2="208"
                      y2="36"
                      stroke="#ffffff"
                      strokeWidth="5"
                      strokeDasharray="18 14"
                    />
                  )}
                  {mk.kind === "double" && mk.code === "1.3" && (
                    <>
                      <line x1="12" y1="31" x2="208" y2="31" stroke="#ffffff" strokeWidth="4.5" />
                      <line x1="12" y1="41" x2="208" y2="41" stroke="#ffffff" strokeWidth="4.5" />
                    </>
                  )}
                  {mk.kind === "double" && mk.code === "1.11" && (
                    <>
                      <line x1="12" y1="31" x2="208" y2="31" stroke="#ffffff" strokeWidth="4.5" />
                      <line
                        x1="12"
                        y1="41"
                        x2="208"
                        y2="41"
                        stroke="#ffffff"
                        strokeWidth="4.5"
                        strokeDasharray="16 12"
                      />
                    </>
                  )}
                  {mk.kind === "yellow" && (
                    <line
                      x1="12"
                      y1="36"
                      x2="208"
                      y2="36"
                      stroke="#facc15"
                      strokeWidth="6"
                      strokeDasharray={mk.code === "1.10" ? "18 14" : undefined}
                    />
                  )}
                  {mk.kind === "stop" && (
                    <>
                      <line x1="110" y1="8" x2="110" y2="64" stroke="#ffffff" strokeWidth="8" />
                      <text x="148" y="40" fill="#ffffff" fontSize="12" fontWeight="bold">
                        STOP
                      </text>
                    </>
                  )}
                  {mk.kind === "zebra" && (
                    <g fill="#ffffff">
                      {[14, 34, 54].map((y) => (
                        <rect key={y} x="40" y={y} width="140" height="10" rx="2" />
                      ))}
                    </g>
                  )}
                </svg>
              </div>

              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {mk.name}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {mk.meaning}
              </p>
              <p className="mt-2.5 rounded-xl bg-slate-50 p-2.5 text-[11px] font-semibold text-brand-700 dark:bg-slate-950 dark:text-brand-300">
                {mk.rule}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* TAB 3: SIMULATORS */}
      {tab === "simulators" && (
        <div className="space-y-8">
          <TrafficControllerSim />
          <BrakingCalculator />
        </div>
      )}

      {/* TAB 4: FINES CALCULATOR & PLATE CODES */}
      {tab === "fines" && (
        <div className="space-y-8">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  MJTK Jarimalar va BHM Kalkulyatori (Ma’lumotnoma)
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Joriy BHM qiymatini kiriting — jarima miqdorlari avtomatik hisoblanadi.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800">
                  <span className="font-semibold">1 BHM:</span>
                  <input
                    type="number"
                    value={bhmAmount}
                    onChange={(e) => setBhmAmount(Math.max(100000, Number(e.target.value)))}
                    className="w-24 bg-transparent font-mono font-bold outline-none"
                  />
                  <span>so‘m</span>
                </div>
                <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-1.5 text-xs font-bold text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
                  <input
                    type="checkbox"
                    checked={applyDiscount}
                    onChange={(e) => setApplyDiscount(e.target.checked)}
                    className="accent-emerald-600"
                  />
                  15 kunda to‘lash (-50%)
                </label>
              </div>
            </div>

            <div className="relative mt-4">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={fineSearch}
                onChange={(e) => setFineSearch(e.target.value)}
                placeholder="Modda yoki qoidabuzarlik nomini qidiring (tezlik, kamar, svetofor)..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-xs outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            <div className="mt-5 space-y-2.5">
              {filteredFines.map((f) => {
                const factor = applyDiscount ? 0.5 : 1;
                const minSum = Math.round(f.bhmMin * bhmAmount * factor);
                const maxSum = Math.round(f.bhmMax * bhmAmount * factor);
                return (
                  <div
                    key={f.article + f.title}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-100 p-4 text-xs dark:border-slate-800"
                  >
                    <div>
                      <span className="font-mono font-bold text-brand-600">
                        {f.article}
                      </span>
                      <h3 className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
                        {f.title}
                      </h3>
                      <p className="mt-0.5 text-slate-500">{f.notes}</p>
                    </div>
                    <div className="text-right">
                      <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-mono font-bold dark:bg-slate-800">
                        {f.bhmMin === f.bhmMax ? `${f.bhmMin}` : `${f.bhmMin}–${f.bhmMax}`} BHM
                      </span>
                      <p className="mt-1 font-mono text-sm font-extrabold text-rose-600">
                        {minSum === maxSum
                          ? `${minSum.toLocaleString("ru-RU")} so‘m`
                          : `${minSum.toLocaleString("ru-RU")} – ${maxSum.toLocaleString("ru-RU")} so‘m`}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Regional Car Plate Quiz & Directory */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
              <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                <Award className="h-3.5 w-3.5" />
                Hudud kodi viktorinasi
              </span>
              <div className="my-5 flex items-center justify-center">
                <div className="flex items-center gap-3 rounded-xl border-4 border-slate-900 bg-white px-5 py-2.5 text-slate-900 shadow-md dark:border-slate-200">
                  <span className="font-mono text-3xl font-black">
                    {currentPlate.codes.slice(0, 2)}
                  </span>
                  <div className="h-8 w-0.5 bg-slate-900" />
                  <span className="font-mono text-2xl font-bold tracking-widest">
                    A 777 AA
                  </span>
                  <span className="rounded bg-sky-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                    UZ
                  </span>
                </div>
              </div>
              <p className="text-center text-xs font-semibold text-slate-500">
                Ushbu avtomobil raqami qaysi hududga tegishli?
              </p>
              <div className="mt-4 grid grid-cols-1 gap-2">
                {plateOptions.map((opt) => {
                  const chosen = plateGuess === opt;
                  const right = opt === currentPlate.region;
                  let cls =
                    "border-slate-200 bg-slate-50 text-slate-900 hover:border-brand-400 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100";
                  if (plateGuess) {
                    if (right) cls = "border-emerald-500 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200";
                    else if (chosen) cls = "border-rose-500 bg-rose-50 text-rose-900 dark:bg-rose-950/60 dark:text-rose-200";
                  }
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setPlateGuess(opt)}
                      className={`rounded-xl border px-3.5 py-2.5 text-left text-xs font-bold transition ${cls}`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              {plateGuess && (
                <button
                  type="button"
                  onClick={() => {
                    setPlateGuess(null);
                    setPlateIdx((i) => i + 1);
                  }}
                  className="mt-4 w-full rounded-xl bg-brand-600 py-2.5 text-xs font-bold text-white"
                >
                  Keyingi hudud →
                </button>
              )}
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
              <h3 className="mb-4 flex items-center gap-2 text-base font-bold">
                <MapPin className="h-4 w-4 text-brand-600" />
                O‘zbekiston davlat raqamlari hudud kodlari (01–99)
              </h3>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {UZ_PLATE_REGIONS.map((r) => (
                  <div
                    key={r.codes}
                    className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-xs dark:border-slate-800 dark:bg-slate-950/60"
                  >
                    <p className="font-mono text-sm font-extrabold text-brand-600">
                      {r.codes}
                    </p>
                    <p className="mt-0.5 font-semibold text-slate-700 dark:text-slate-300">
                      {r.region}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
