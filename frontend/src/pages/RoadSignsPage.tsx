import { motion } from "framer-motion";
import { Award, CheckCircle2, Filter, HelpCircle, Info, RotateCcw, Search, Signpost, XCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { ExamContentGuard } from "../components/ExamContentGuard";
import { RoadSignGraphic } from "../components/RoadSignGraphic";
import { useLanguage } from "../context/LanguageContext";
import { api, getApiErrorMessage } from "../lib/api";
import type { RoadSign, RoadSignGroup } from "../types/api";

export function RoadSignsPage() {
  const { t } = useLanguage();
  const [groups, setGroups] = useState<RoadSignGroup[]>([]);
  const [signs, setSigns] = useState<RoadSign[]>([]);
  const [selectedGroup, setSelectedGroup] = useState<string>("all");
  const [search, setSearch] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Interactive Sign Quiz State
  const [quizActive, setQuizActive] = useState(false);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizScore, setQuizScore] = useState(0);
  const [quizItems, setQuizItems] = useState<
    Array<{ target: RoadSign; options: RoadSign[] }>
  >([]);
  const [selectedGuess, setSelectedGuess] = useState<number | null>(null);

  useEffect(() => {
    document.title = "Yo‘l belgilari — AvtoIQ";
    api
      .get<{ groups: RoadSignGroup[] }>("/road-signs/groups")
      .then((res) => setGroups(res.data.groups))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.get<{ signs: RoadSign[] }>("/road-signs", {
          params: {
            group: selectedGroup,
            search: search.trim() || undefined,
          },
        });
        setSigns(res.data.signs);
      } catch (err) {
        setError(getApiErrorMessage(err, "Yo‘l belgilarini yuklab bo‘lmadi."));
      } finally {
        setLoading(false);
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [selectedGroup, search]);

  const startSignQuiz = () => {
    if (signs.length < 4) return;
    const pool = [...signs].sort(() => Math.random() - 0.5).slice(0, Math.min(10, signs.length));
    const built = pool.map((target) => {
      const distractors = signs
        .filter((s) => s.id !== target.id)
        .sort(() => Math.random() - 0.5)
        .slice(0, 3);
      const options = [target, ...distractors].sort(() => Math.random() - 0.5);
      return { target, options };
    });
    setQuizItems(built);
    setQuizIndex(0);
    setQuizScore(0);
    setSelectedGuess(null);
    setQuizActive(true);
  };

  const handleGuess = (optionId: number) => {
    if (selectedGuess !== null) return;
    setSelectedGuess(optionId);
    if (optionId === quizItems[quizIndex].target.id) {
      setQuizScore((s) => s + 1);
    }
  };

  const nextQuizQuestion = () => {
    if (quizIndex < quizItems.length - 1) {
      setQuizIndex((i) => i + 1);
      setSelectedGuess(null);
    } else {
      setQuizActive(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 dark:bg-brand-950/60 dark:text-brand-300">
            <Signpost className="h-3.5 w-3.5" />
            {t("signsBadge")}
          </div>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t("signsTitle")}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
            {t("signsDesc")}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {signs.length >= 4 && (
            <button
              type="button"
              onClick={() => (quizActive ? setQuizActive(false) : startSignQuiz())}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-700"
            >
              <HelpCircle className="h-4 w-4" />
              {quizActive ? t("signsListBtn") : t("signsQuizBtn")}
            </button>
          )}
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Belgi kodi yoki nomi..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-slate-800 dark:bg-slate-900 dark:text-white"
            />
          </div>
        </div>
      </div>

      {quizActive && quizItems[quizIndex] ? (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-8 shadow-lg dark:border-slate-800 dark:bg-slate-900"
        >
          <ExamContentGuard label="Yo‘l belgilari testi himoyalangan">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
              <span>
                Savol {quizIndex + 1} / {quizItems.length}
              </span>
              <span className="inline-flex items-center gap-1 text-brand-600 dark:text-brand-400">
                <Award className="h-4 w-4" />
                Ball: {quizScore}
              </span>
            </div>

            <div className="my-6 flex flex-col items-center">
              <div className="rounded-3xl border border-slate-100 bg-slate-50 p-6 dark:border-slate-800 dark:bg-slate-950">
                <RoadSignGraphic
                  code={quizItems[quizIndex].target.code}
                  groupKey={quizItems[quizIndex].target.groupKey}
                  size={112}
                />
              </div>
              <h2 className="mt-4 text-center text-lg font-bold text-slate-900 dark:text-white">
                Ushbu yo‘l belgisining nomi nima?
              </h2>
            </div>

            <div className="space-y-3">
              {quizItems[quizIndex].options.map((opt) => {
                const isSelected = selectedGuess === opt.id;
                const isRight = opt.id === quizItems[quizIndex].target.id;
                let cls =
                  "border-slate-200 bg-slate-50 text-slate-900 hover:border-brand-400 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100";
                if (selectedGuess !== null) {
                  if (isRight)
                    cls =
                      "border-emerald-500 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200";
                  else if (isSelected)
                    cls =
                      "border-rose-500 bg-rose-50 text-rose-900 dark:bg-rose-950/50 dark:text-rose-200";
                }
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={selectedGuess !== null}
                    onClick={() => handleGuess(opt.id)}
                    className={`flex w-full items-center justify-between rounded-2xl border p-4 text-left text-sm font-semibold transition ${cls}`}
                  >
                    <span>
                      {opt.code} — {opt.name}
                    </span>
                    {selectedGuess !== null && isRight && (
                      <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                    )}
                    {selectedGuess !== null && isSelected && !isRight && (
                      <XCircle className="h-5 w-5 text-rose-600" />
                    )}
                  </button>
                );
              })}
            </div>

            {selectedGuess !== null && (
              <div className="mt-6 flex items-center justify-between gap-4 border-t border-slate-100 pt-5 dark:border-slate-800">
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {quizItems[quizIndex].target.description}
                </p>
                <button
                  type="button"
                  onClick={nextQuizQuestion}
                  className="shrink-0 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
                >
                  {quizIndex < quizItems.length - 1 ? "Keyingi" : "Tugatish"}
                </button>
              </div>
            )}
          </ExamContentGuard>

          <div className="mt-4 text-center">
            <button
              type="button"
              onClick={startSignQuiz}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Qayta boshlash
            </button>
          </div>
        </motion.div>
      ) : (
        <>
          {/* Group Filter Tabs */}
          <div className="mb-8 flex flex-wrap items-center gap-2">
            <span className="mr-1 inline-flex items-center gap-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
              <Filter className="h-3.5 w-3.5" />
              Guruhlar:
            </span>
            <button
              type="button"
              onClick={() => setSelectedGroup("all")}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                selectedGroup === "all"
                  ? "bg-brand-600 text-white"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
              }`}
            >
              Barchasi
            </button>
            {groups.map((g) => (
              <button
                key={g.key}
                type="button"
                onClick={() => setSelectedGroup(g.key)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  selectedGroup === g.key
                    ? "bg-brand-600 text-white"
                    : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
                }`}
              >
                {g.name} ({g.count})
              </button>
            ))}
          </div>

          {error ? (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-200">
              {error}
            </div>
          ) : loading ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="h-48 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800"
                />
              ))}
            </div>
          ) : signs.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center dark:border-slate-800 dark:bg-slate-900">
              <Signpost className="mx-auto h-10 w-10 text-slate-400" />
              <h3 className="mt-3 text-base font-semibold text-slate-900 dark:text-white">
                Qidiruv bo‘yicha yo‘l belgisi topilmadi
              </h3>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Boshqa kalit so‘z yoki guruhni tanlab ko‘ring.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {signs.map((sign) => (
                <motion.div
                  key={sign.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  whileHover={{ y: -3 }}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-brand-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-brand-700"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="rounded-2xl bg-slate-50 p-2 dark:bg-slate-950">
                        <RoadSignGraphic
                          code={sign.code}
                          groupKey={sign.groupKey}
                          size={68}
                        />
                      </div>
                      <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {sign.groupName}
                      </span>
                    </div>
                    <h2 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
                      {sign.code} — {sign.name}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                      {sign.description}
                    </p>
                  </div>
                  <div className="mt-4 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-600 dark:bg-slate-950/60 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-200">
                      <Info className="h-3.5 w-3.5 text-brand-600" />
                      Qo‘llanishi:
                    </span>{" "}
                    {sign.usage}
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
