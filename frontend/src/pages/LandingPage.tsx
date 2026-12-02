import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Clock,
  Compass,
  FileText,
  Flame,
  Gamepad2,
  Heart,
  Layers,
  RefreshCw,
  Shuffle,
  Signpost,
  Sparkles,
  Users,
  XCircle,
  Zap,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FAQ_TRANSLATIONS, useLanguage } from "../context/LanguageContext";
import { useUISettings } from "../context/UISettingsContext";
import { api, getApiErrorMessage } from "../lib/api";
import type { Category, PlatformStats } from "../types/api";

export function LandingPage() {
  const { lang, t } = useLanguage();
  const { homeOrder } = useUISettings();
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [miniSelected, setMiniSelected] = useState<string | null>(null);

  const loadLandingData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [statsRes, catsRes] = await Promise.all([
        api.get<PlatformStats>("/stats"),
        api.get<{ categories: Category[] }>("/categories"),
      ]);
      setStats(statsRes.data);
      setCategories(catsRes.data.categories);
    } catch (err) {
      setError(getApiErrorMessage(err, "Ma’lumotlarni yuklab bo‘lmadi."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    document.title =
      "AvtoIQ — O‘zbekiston Yo‘l Harakati Qoidalari va Interaktiv Ta’lim Platformasi";
    void loadLandingData();
  }, []);

  const testModes = [
    {
      title: t("mode1Title"),
      desc: t("mode1Desc"),
      icon: Award,
      to: "/tests?mode=exam",
      badge: t("modeBadgeMain"),
    },
    {
      title: t("mode2Title"),
      desc: t("mode2Desc"),
      icon: Layers,
      to: "/tests?mode=category",
    },
    {
      title: t("mode3Title"),
      desc: t("mode3Desc"),
      icon: Shuffle,
      to: "/tests?mode=random",
    },
    {
      title: t("mode4Title"),
      desc: t("mode4Desc"),
      icon: BookOpen,
      to: "/tests?mode=all",
    },
    {
      title: t("mode5Title"),
      desc: t("mode5Desc"),
      icon: AlertTriangle,
      to: "/tests?mode=wrong",
    },
    {
      title: t("mode6Title"),
      desc: t("mode6Desc"),
      icon: Signpost,
      to: "/road-signs",
    },
  ];

  const faqItems = FAQ_TRANSLATIONS[lang];

  // Editorial Hero Section
  const heroSection = (
    <section className="relative overflow-hidden border-b border-slate-200/80 py-14 sm:py-20 lg:py-24 dark:border-slate-800/80">
      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="space-y-6 lg:col-span-6"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50/90 px-3.5 py-1.5 text-xs font-bold text-[#1D4ED8] shadow-sm dark:border-cyan-500/30 dark:bg-[#101B35] dark:text-[#22D3EE]">
            <span className="h-2 w-2 animate-pulse rounded-full bg-[#10B981]" />
            <Sparkles className="h-3.5 w-3.5" />
            <span>{t("heroBadge")}</span>
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight text-[#101B35] sm:text-5xl lg:text-[3.35rem] lg:leading-[1.1] dark:text-white">
            {t("heroTitle1")}{" "}
            <span className="my-1 inline-block rounded-2xl border border-[#2563EB]/25 bg-gradient-to-r from-[#2563EB]/10 via-[#22D3EE]/15 to-[#10B981]/10 px-3.5 py-0.5 font-editorial text-[1.14em] font-normal italic text-[#1D4ED8] shadow-sm dark:border-[#22D3EE]/30 dark:from-[#2563EB]/25 dark:via-[#22D3EE]/15 dark:to-[#10B981]/15 dark:text-[#22D3EE]">
              {t("heroTitleItalic")}
            </span>{" "}
            <span className="block sm:inline">{t("heroTitle2")}</span>
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
            {t("heroDesc")}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              <Link
                to="/learn"
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#2563EB] to-[#0EA5E9] px-6 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-blue-600/25 hover:opacity-95"
              >
                <Sparkles className="h-4 w-4" />
                {t("learnHeroBtn")}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </motion.div>

            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              <Link
                to="/tests?mode=exam"
                className="inline-flex items-center gap-2 rounded-2xl bg-[#10B981] px-6 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-emerald-600/20 hover:bg-emerald-600"
              >
                <ClipboardCheck className="h-4 w-4" />
                {t("startExam")}
              </Link>
            </motion.div>

            <Link
              to="/road-signs"
              className="inline-flex items-center gap-2 rounded-2xl border border-slate-300 bg-white px-5 py-3.5 text-sm font-bold text-slate-700 shadow-sm hover:border-[#2563EB]/40 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#101B35] dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Signpost className="h-4 w-4 text-[#2563EB] dark:text-[#22D3EE]" />
              {t("learnSigns")}
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-5 pt-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-[#2563EB] dark:text-[#22D3EE]" />
              {t("heroTimer")}
            </span>
            <span className="flex items-center gap-1.5">
              <Award className="h-4 w-4 text-[#10B981]" />
              {t("heroPass")}
            </span>
            <span className="flex items-center gap-1.5">
              <FileText className="h-4 w-4 text-[#2563EB] dark:text-[#22D3EE]" />
              {t("heroExplanations")}
            </span>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.45, delay: 0.08 }}
          className="relative lg:col-span-6"
        >
          <div className="absolute -inset-4 rounded-3xl bg-gradient-to-tr from-[#2563EB]/25 via-[#22D3EE]/15 to-[#10B981]/20 blur-2xl" />
          <div className="relative overflow-hidden rounded-3xl border border-slate-200/80 bg-[#101B35] shadow-2xl dark:border-cyan-500/20">
            <div className="relative">
              <img
                src="/images/hero-avtoiq.jpg"
                alt="AvtoIQ aqlli chorraha va yo‘l harakati ta’lim simulyatori"
                className="h-64 w-full object-cover sm:h-80 lg:h-[340px]"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#101B35] via-transparent to-transparent" />
              <div className="absolute left-4 top-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#101B35]/80 px-3 py-1.5 text-[11px] font-bold text-white backdrop-blur-md">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981]" />
                AvtoIQ • 3D YHQ & Imtihon Tizimi
              </div>
            </div>

            <div className="grid grid-cols-3 divide-x divide-white/10 border-t border-white/10 bg-[#101B35]/95 p-4 text-center backdrop-blur-md">
              <div>
                <p className="font-mono text-lg font-extrabold text-[#22D3EE] sm:text-xl">
                  {stats?.totalQuestions ?? 1200}
                </p>
                <p className="text-[11px] font-medium text-slate-300">
                  {t("heroCardQuestions")}
                </p>
              </div>
              <div>
                <p className="font-mono text-lg font-extrabold text-white sm:text-xl">
                  25:00
                </p>
                <p className="text-[11px] font-medium text-slate-300">
                  {t("heroCardTimer")}
                </p>
              </div>
              <div>
                <p className="font-mono text-lg font-extrabold text-[#10B981] sm:text-xl">
                  18 / 20
                </p>
                <p className="text-[11px] font-medium text-slate-300">
                  {t("heroCardPass")}
                </p>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );

  const bentoAndStatsSection = (
    <>
      {/* Duolingo Education Flagship + Live Mini-Quiz Bento */}
      <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Flagship Card 1: Duolingo-style Education Academy */}
          <div className="relative overflow-hidden rounded-3xl border border-slate-200/80 bg-[#101B35] text-white shadow-xl lg:col-span-7 dark:border-cyan-500/20">
            <div className="grid h-full grid-cols-1 sm:grid-cols-12">
              <div className="flex flex-col justify-between p-6 sm:col-span-7 sm:p-7">
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#2563EB] to-[#0EA5E9] px-3 py-1 text-[11px] font-extrabold text-white">
                      <Sparkles className="h-3 w-3" />
                      DUOLINGO USLUBIDA TA’LIM
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-rose-400/30 bg-rose-500/15 px-2.5 py-1 text-[11px] font-bold text-rose-300">
                      <Heart className="h-3 w-3 fill-current" /> 5 Jon
                    </span>
                  </div>

                  <h2 className="text-2xl font-extrabold leading-tight sm:text-3xl">
                    Zerikarli kitobsiz,{" "}
                    <span className="inline-block rounded-xl border border-cyan-400/30 bg-cyan-400/10 px-2.5 py-0.5 font-editorial font-normal italic text-[#22D3EE]">
                      qadam-baqadam
                    </span>{" "}
                    YHQ ni o‘rganing
                  </h2>

                  <p className="text-xs leading-relaxed text-slate-300 sm:text-sm">
                    5 ta bo‘lim, 15 ta interaktiv dars: nazariya kartasi, vizual belgilar, juftlashtirish mashqlari va XP seriyasi bilan qoidalar xotirangizga muhrlanadi.
                  </p>

                  {/* Mini Progress Nodes Preview */}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {["1. Asoslar", "2. Belgilar", "3. Tezlik", "4. Chorraha", "5. Tibbiyot"].map(
                      (pill, i) => (
                        <span
                          key={pill}
                          className={`rounded-xl px-2.5 py-1 text-[11px] font-bold ${
                            i === 0
                              ? "bg-[#10B981] text-white"
                              : "border border-white/15 bg-white/5 text-slate-200"
                          }`}
                        >
                          {pill}
                        </span>
                      )
                    )}
                  </div>
                </div>

                <div className="mt-6">
                  <Link
                    to="/learn"
                    className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#10B981] to-[#22D3EE] px-5 py-3 text-sm font-extrabold text-[#0B1224] shadow-lg transition hover:opacity-95"
                  >
                    Interaktiv ta’limni boshlash
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>

              <div className="relative min-h-[220px] sm:col-span-5">
                <img
                  src="/images/learn-duolingo.jpg"
                  alt="AvtoIQ Duolingo uslubidagi ta’lim yo‘li"
                  className="h-full w-full object-cover"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#101B35] via-transparent to-transparent sm:w-20" />
              </div>
            </div>
          </div>

          {/* Right Column: Live Mini-Quiz + Arena Feature */}
          <div className="flex flex-col gap-6 lg:col-span-5">
            {/* Live Interactive Mini-Quiz */}
            <div className="glass-card rounded-3xl p-6">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-[#2563EB] dark:bg-cyan-950/50 dark:text-[#22D3EE]">
                  <Zap className="h-3.5 w-3.5" />
                  {t("miniQuizBadge")}
                </span>
                <span className="text-xs font-medium text-slate-400">
                  {t("miniQuizSample")}
                </span>
              </div>
              <h3 className="mt-3.5 text-sm font-extrabold leading-snug text-slate-900 sm:text-base dark:text-white">
                {t("miniQuizQuestion")}
              </h3>
              <div className="mt-4 grid grid-cols-2 gap-2.5">
                {[
                  { id: "A", text: "20 km/soat" },
                  { id: "B", text: "30 km/soat" },
                  { id: "C", text: "40 km/soat" },
                  { id: "D", text: "50 km/soat" },
                ].map((opt) => {
                  const isSelected = miniSelected === opt.id;
                  const isRight = opt.id === "B";
                  let cls =
                    "border-slate-200 bg-slate-50 hover:border-[#2563EB] dark:border-slate-800 dark:bg-[#0B1224]";
                  if (miniSelected) {
                    if (isRight)
                      cls =
                        "border-emerald-500 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200";
                    else if (isSelected)
                      cls =
                        "border-rose-500 bg-rose-50 text-rose-900 dark:bg-rose-950/60 dark:text-rose-200";
                  }
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setMiniSelected(opt.id)}
                      className={`flex items-center justify-between rounded-xl border p-3 text-left text-xs font-bold transition sm:text-sm ${cls}`}
                    >
                      <span>
                        {opt.id}. {opt.text}
                      </span>
                      {miniSelected && isRight && (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      )}
                      {miniSelected && isSelected && !isRight && (
                        <XCircle className="h-4 w-4 text-rose-600" />
                      )}
                    </button>
                  );
                })}
              </div>
              {miniSelected && (
                <p className="mt-3 rounded-xl bg-emerald-50/80 p-3 text-xs leading-relaxed text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
                  {t("miniQuizExplain")}
                </p>
              )}
            </div>

            {/* 3D Avtodrom & Simulator Card */}
            <div className="glass-card group relative flex items-center gap-4 overflow-hidden rounded-3xl p-4 transition hover:border-[#2563EB]/40">
              <img
                src="/images/exam-arena.jpg"
                alt="AvtoIQ 3D Avtodrom va Simulyator"
                className="h-24 w-28 shrink-0 rounded-2xl object-cover transition duration-300 group-hover:scale-105"
              />
              <div className="min-w-0 flex-1">
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#2563EB] dark:text-[#22D3EE]">
                  <Gamepad2 className="h-3.5 w-3.5" />
                  3D Avtodrom & Chorraha
                </span>
                <h3 className="mt-1 font-extrabold text-slate-900 dark:text-white">
                  AvtoIQ Drive 3D & Simulyator
                </h3>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  <Link
                    to="/drive-3d"
                    className="inline-flex items-center gap-1 rounded-xl bg-gradient-to-r from-[#2563EB] to-[#0EA5E9] px-3 py-1.5 text-[11px] font-extrabold text-white shadow-sm hover:opacity-95"
                  >
                    3D Haydash
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                  <Link
                    to="/simulator"
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] font-bold text-slate-700 hover:border-[#2563EB] dark:border-slate-700 dark:bg-[#0B1224] dark:text-slate-200"
                  >
                    30+ Chorraha
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 4-Step Preparation Roadmap */}
        <div className="glass-card mt-8 grid grid-cols-1 gap-4 rounded-3xl p-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { step: "01", title: "Interaktiv ta’lim", desc: "Duolingo uslubidagi darslarda qoidalarni o‘rganing", icon: Sparkles },
            { step: "02", title: t("road2Title"), desc: t("road2Desc"), icon: Signpost },
            { step: "03", title: t("road3Title"), desc: t("road3Desc"), icon: Flame },
            { step: "04", title: t("road4Title"), desc: t("road4Desc"), icon: Award },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="flex items-start gap-3.5 rounded-2xl border border-slate-200/70 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-[#0B1224]/70"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#2563EB] to-[#0EA5E9] text-xs font-extrabold text-white">
                  {item.step}
                </div>
                <div>
                  <h4 className="flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
                    <Icon className="h-4 w-4 text-[#2563EB] dark:text-[#22D3EE]" />
                    {item.title}
                  </h4>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {item.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Statistics Section */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {error ? (
          <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-rose-200 bg-rose-50 p-6 sm:flex-row dark:border-rose-900/50 dark:bg-rose-950/30">
            <p className="text-sm font-medium text-rose-800 dark:text-rose-200">
              {error}
            </p>
            <button
              type="button"
              onClick={() => void loadLandingData()}
              className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Qayta urinish
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[
              {
                label: t("statQuestions"),
                value: stats?.totalQuestions,
                icon: BookOpen,
              },
              {
                label: t("statCategories"),
                value: stats?.totalCategories,
                icon: Compass,
              },
              {
                label: t("statUsers"),
                value: stats?.totalUsers,
                icon: Users,
              },
              {
                label: t("statTests"),
                value: stats?.completedTests,
                icon: ClipboardCheck,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.label}
                  whileHover={{ y: -2 }}
                  className="glass-card rounded-2xl p-5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {item.label}
                    </span>
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-[#2563EB] dark:bg-[#16274D] dark:text-[#22D3EE]">
                      <Icon className="h-4 w-4" />
                    </div>
                  </div>
                  {loading ? (
                    <div className="mt-3 h-8 w-20 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
                  ) : (
                    <p className="mt-2 font-mono text-2xl font-extrabold text-slate-900 sm:text-3xl dark:text-white">
                      {item.value ?? 0}
                    </p>
                  )}
                </motion.div>
              );
            })}
          </div>
        )}
      </section>
    </>
  );

  const practiceSection = (
    <>
      {/* Test Modes Section */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8 max-w-2xl">
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            {t("modesTitle")}{" "}
            <span className="inline-block rounded-xl border border-[#2563EB]/20 bg-blue-50/70 px-2.5 py-0.5 font-editorial text-[1.12em] font-normal italic text-[#2563EB] dark:border-cyan-400/20 dark:bg-cyan-950/40 dark:text-[#22D3EE]">
              professional
            </span>
          </h2>
          <p className="mt-2 text-sm text-slate-600 sm:text-base dark:text-slate-400">
            {t("modesDesc")}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {testModes.map((mode) => {
            const Icon = mode.icon;
            return (
              <motion.div
                key={mode.title}
                whileHover={{ y: -3 }}
                className="glass-card flex flex-col justify-between rounded-2xl p-6 transition hover:border-[#2563EB]/40 hover:shadow-md dark:hover:border-cyan-400/35"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB] dark:bg-[#16274D] dark:text-[#22D3EE]">
                      <Icon className="h-5 w-5" />
                    </div>
                    {mode.badge && (
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                        {mode.badge}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-4 text-lg font-extrabold text-slate-900 dark:text-white">
                    {mode.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {mode.desc}
                  </p>
                </div>
                <Link
                  to={mode.to}
                  className="mt-6 inline-flex items-center gap-1.5 text-sm font-bold text-[#2563EB] hover:text-[#1D4ED8] dark:text-[#22D3EE]"
                >
                  {t("startExam")}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Categories Section */}
      <section
        id="categories"
        className="border-y border-slate-200/80 bg-white/80 py-14 dark:border-slate-800/80 dark:bg-[#0D162D]"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                {t("catsTitle")}{" "}
                <span className="inline-block rounded-xl border border-emerald-500/20 bg-emerald-50/70 px-2.5 py-0.5 font-editorial text-[1.12em] font-normal italic text-emerald-700 dark:border-emerald-400/20 dark:bg-emerald-950/40 dark:text-[#10B981]">
                  1200 savol
                </span>
              </h2>
              <p className="mt-2 text-sm text-slate-600 sm:text-base dark:text-slate-400">
                {t("catsDesc")}
              </p>
            </div>
            <Link
              to="/tests?mode=category"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[#2563EB] hover:text-[#1D4ED8] dark:text-[#22D3EE]"
            >
              {t("allCatsLink")}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-32 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800"
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {categories.map((cat) => (
                <Link
                  key={cat.id}
                  to={`/tests?mode=category&categoryId=${cat.id}`}
                  className="group rounded-2xl border border-slate-200 bg-slate-50/70 p-5 transition hover:border-[#2563EB]/40 hover:bg-white hover:shadow-sm dark:border-slate-800 dark:bg-[#101B35] dark:hover:border-cyan-400/35"
                >
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-bold text-slate-900 group-hover:text-[#2563EB] dark:text-white dark:group-hover:text-[#22D3EE]">
                      {cat.name}
                    </h3>
                    <span className="shrink-0 rounded-lg bg-blue-50 px-2.5 py-1 font-mono text-xs font-bold text-[#2563EB] dark:bg-[#16274D] dark:text-[#22D3EE]">
                      {cat.questionCount} {t("questionUnit")}
                    </span>
                  </div>
                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {cat.description}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );

  // FAQ Section
  const faqSection = (
    <section id="faq" className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="mb-10 text-center">
        <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
          {t("faqTitle")}{" "}
          <span className="inline-block rounded-xl border border-[#2563EB]/20 bg-blue-50/70 px-2.5 py-0.5 font-editorial text-[1.12em] font-normal italic text-[#2563EB] dark:border-cyan-400/20 dark:bg-cyan-950/40 dark:text-[#22D3EE]">
            javoblar
          </span>
        </h2>
        <p className="mt-2 text-sm text-slate-600 sm:text-base dark:text-slate-400">
          {t("faqDesc")}
        </p>
      </div>

      <div className="space-y-3">
        {faqItems.map((item, idx) => {
          const isOpen = openFaq === idx;
          return (
            <div
              key={item.q}
              className="glass-card overflow-hidden rounded-2xl"
            >
              <button
                type="button"
                onClick={() => setOpenFaq(isOpen ? null : idx)}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-bold text-slate-900 sm:text-base dark:text-white"
              >
                <span>{item.q}</span>
                <ChevronDown
                  className={`h-5 w-5 shrink-0 text-slate-500 transition-transform ${
                    isOpen ? "rotate-180 text-[#2563EB] dark:text-[#22D3EE]" : ""
                  }`}
                />
              </button>
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <div className="border-t border-slate-100 px-5 py-4 text-sm leading-relaxed text-slate-600 dark:border-slate-800 dark:text-slate-300">
                      {item.a}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </section>
  );

  return (
    <div className="bg-mesh-light dark:bg-mesh-dark">
      {homeOrder === "practice-first" ? (
        <>
          {practiceSection}
          {heroSection}
          {bentoAndStatsSection}
          {faqSection}
        </>
      ) : (
        <>
          {heroSection}
          {bentoAndStatsSection}
          {practiceSection}
          {faqSection}
        </>
      )}
    </div>
  );
}
