import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Gauge,
  RotateCcw,
  Search,
  Sparkles,
  XCircle,
} from "lucide-react";
import { useEffect, useState } from "react";
import { ExamContentGuard } from "../components/ExamContentGuard";
import {
  DASHBOARD_LIGHTS,
  type DashboardLightItem,
  type LightSeverity,
} from "../data/dashboardLightsData";

export function DashboardLightsPage() {
  const [filter, setFilter] = useState<"all" | LightSeverity>("all");
  const [search, setSearch] = useState("");

  // Interactive Quiz Mode
  const [quizActive, setQuizActive] = useState(false);
  const [quizItems, setQuizItems] = useState<
    Array<{ target: DashboardLightItem; options: DashboardLightItem[] }>
  >([]);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizScore, setQuizScore] = useState(0);
  const [selectedGuess, setSelectedGuess] = useState<string | null>(null);

  useEffect(() => {
    document.title = "Asboblar paneli chiroqlari (45+) — AvtoIQ";
  }, []);

  const filtered = DASHBOARD_LIGHTS.filter((item) => {
    if (filter !== "all" && item.severity !== filter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      item.name.toLowerCase().includes(q) ||
      item.symbolText.toLowerCase().includes(q) ||
      item.meaning.toLowerCase().includes(q)
    );
  });

  const startQuiz = () => {
    const pool = [...DASHBOARD_LIGHTS].sort(() => Math.random() - 0.5).slice(0, 10);
    const built = pool.map((target) => {
      const distractors = DASHBOARD_LIGHTS.filter((x) => x.id !== target.id)
        .sort(() => Math.random() - 0.5)
        .slice(0, 3);
      return {
        target,
        options: [target, ...distractors].sort(() => Math.random() - 0.5),
      };
    });
    setQuizItems(built);
    setQuizIndex(0);
    setQuizScore(0);
    setSelectedGuess(null);
    setQuizActive(true);
  };

  const handleGuess = (id: string) => {
    if (selectedGuess !== null) return;
    setSelectedGuess(id);
    if (id === quizItems[quizIndex].target.id) {
      setQuizScore((s) => s + 1);
    }
  };

  const badgeStyle = (sev: LightSeverity) => {
    if (sev === "red") {
      return "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300";
    }
    if (sev === "amber") {
      return "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300";
    }
    return "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300";
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
            <Gauge className="h-3.5 w-3.5" />
            {DASHBOARD_LIGHTS.length} ta Asboblar Paneli Indikatori
          </span>
          <h1 className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
            Avtomobil Tablo Chiroqlari Ma’lumotnomasi
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Qizil — zudlik bilan to‘xtash xavfi; Sariq — tekshirish kerak; Yashil/Ko‘k — faol rejimlar.
          </p>
        </div>

        <button
          type="button"
          onClick={() => (quizActive ? setQuizActive(false) : startQuiz())}
          className="inline-flex items-center gap-2 rounded-2xl bg-brand-600 px-5 py-3 text-xs font-bold text-white shadow-sm hover:bg-brand-700"
        >
          <Sparkles className="h-4 w-4" />
          {quizActive ? "Katalogga qaytish" : "Viktorina boshlash (10 savol)"}
        </button>
      </div>

      {quizActive && quizItems[quizIndex] ? (
        <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-7 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          {quizIndex >= quizItems.length ? (
            <div className="text-center">
              <Award className="mx-auto h-12 w-12 text-amber-500" />
              <h2 className="mt-3 text-2xl font-bold">Natija: {quizScore} / 10</h2>
              <button
                type="button"
                onClick={startQuiz}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-xs font-bold text-white"
              >
                <RotateCcw className="h-4 w-4" /> Qayta o‘ynash
              </button>
            </div>
          ) : (
            <div>
              <div className="flex justify-between text-xs font-bold text-slate-500">
                <span>Savol {quizIndex + 1} / {quizItems.length}</span>
                <span>Ball: {quizScore}</span>
              </div>

              <ExamContentGuard label="Panel chiroqlari testi himoyalangan">
                <div className="my-6 flex flex-col items-center">
                  <div
                    className={`flex h-24 w-24 items-center justify-center rounded-3xl border-2 font-mono text-lg font-black shadow-inner ${badgeStyle(
                      quizItems[quizIndex].target.severity
                    )}`}
                  >
                    {quizItems[quizIndex].target.symbolText}
                  </div>
                  <p className="mt-3 text-xs font-semibold text-slate-500">
                    {quizItems[quizIndex].target.severityLabel}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-2.5">
                  {quizItems[quizIndex].options.map((opt) => {
                    const chosen = selectedGuess === opt.id;
                    const right = opt.id === quizItems[quizIndex].target.id;
                    let cls =
                      "border-slate-200 bg-slate-50 text-slate-900 hover:border-brand-400 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100";
                    if (selectedGuess) {
                      if (right) cls = "border-emerald-500 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200";
                      else if (chosen) cls = "border-rose-500 bg-rose-50 text-rose-900 dark:bg-rose-950/60 dark:text-rose-200";
                    }
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleGuess(opt.id)}
                        className={`flex items-center justify-between rounded-2xl border p-3.5 text-left text-xs font-bold transition ${cls}`}
                      >
                        <span>{opt.name}</span>
                        {selectedGuess && right && <CheckCircle2 className="h-4 w-4 text-emerald-600" />}
                        {selectedGuess && chosen && !right && <XCircle className="h-4 w-4 text-rose-600" />}
                      </button>
                    );
                  })}
                </div>

                {selectedGuess && (
                  <div className="mt-5 flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        if (quizIndex + 1 >= quizItems.length) {
                          setQuizIndex(quizItems.length);
                        } else {
                          setQuizIndex((i) => i + 1);
                          setSelectedGuess(null);
                        }
                      }}
                      className="rounded-xl bg-brand-600 px-5 py-2.5 text-xs font-bold text-white"
                    >
                      Keyingi →
                    </button>
                  </div>
                )}
              </ExamContentGuard>
            </div>
          )}
        </div>
      ) : (
        <>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {[
                { key: "all", label: `Barchasi (${DASHBOARD_LIGHTS.length})` },
                { key: "red", label: "Qizil (Xavfli)" },
                { key: "amber", label: "Sariq (Ogohlantiruvchi)" },
                { key: "green_blue", label: "Yashil / Ko‘k (Rejim)" },
              ].map((b) => (
                <button
                  key={b.key}
                  type="button"
                  onClick={() => setFilter(b.key as typeof filter)}
                  className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                    filter === b.key
                      ? "border-brand-600 bg-brand-600 text-white"
                      : "border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Chiroq nomi (ABS, OIL, EPS)..."
                className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs outline-none focus:border-brand-500 dark:border-slate-800 dark:bg-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((item) => (
              <div
                key={item.id}
                className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-start justify-between gap-3">
                  <div
                    className={`flex h-12 min-w-12 items-center justify-center rounded-2xl border px-2 font-mono text-xs font-black ${badgeStyle(
                      item.severity
                    )}`}
                  >
                    {item.symbolText}
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${badgeStyle(
                      item.severity
                    )}`}
                  >
                    <AlertTriangle className="h-3 w-3" />
                    {item.severityLabel}
                  </span>
                </div>

                <h2 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
                  {item.name}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  <strong>Ma’nosi:</strong> {item.meaning}
                </p>
                <p className="mt-2.5 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-700 dark:bg-slate-950 dark:text-slate-300">
                  <strong>Nima qilish kerak:</strong> {item.action}
                </p>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
