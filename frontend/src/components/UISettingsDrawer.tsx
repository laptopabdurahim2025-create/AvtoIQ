import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, Layout, Palette, RotateCcw, Settings, Sparkles, Type, X } from "lucide-react";
import { Link } from "react-router-dom";
import {
  type AccentKey,
  type CardStyle,
  type ExamLayout,
  type FontKey,
  type NavPosition,
  useUISettings,
} from "../context/UISettingsContext";

export const ACCENT_OPTIONS: Array<{ key: AccentKey; label: string; hex: string }> = [
  { key: "avtoiq", label: "AvtoIQ Navy & Cyan", hex: "#2563EB" },
  { key: "emerald", label: "Zumrad", hex: "#10B981" },
  { key: "ocean", label: "Okean", hex: "#3B82F6" },
  { key: "violet", label: "Binafsha", hex: "#8B5CF6" },
  { key: "sage", label: "Sokin", hex: "#4A806D" },
  { key: "amber", label: "Qahrabo", hex: "#F59E0B" },
  { key: "bw", label: "Oq-Qora", hex: "#18181B" },
];

export const FONT_OPTIONS: Array<{ key: FontKey; label: string; sample: string }> = [
  { key: "jakarta", label: "Plus Jakarta + Inter", sample: "Zamonaviy EdTech" },
  { key: "outfit", label: "Outfit", sample: "Geometrik toza" },
  { key: "manrope", label: "Manrope", sample: "Yumshoq va aniq" },
  { key: "space", label: "Space Grotesk", sample: "Texnologik uslub" },
  { key: "rubik", label: "Rubik", sample: "Ko‘zga yoqimli" },
  { key: "nunito", label: "Nunito", sample: "Yumaloq o‘quv shrifti" },
  { key: "dmsans", label: "DM Sans", sample: "Yengil va ixcham" },
  { key: "montserrat", label: "Montserrat", sample: "Kuchli sarlavhalar" },
  { key: "raleway", label: "Raleway", sample: "Nafis chiziqlar" },
  { key: "merriweather", label: "Merriweather", sample: "Klassik kitob uslubi" },
  { key: "poppins", label: "Poppins", sample: "Yorqin sarlavha" },
  { key: "inter", label: "Inter", sample: "Klassik UI" },
];

export const UI_STYLE_OPTIONS: Array<{ key: CardStyle; label: string; desc: string }> = [
  { key: "modern", label: "Modern", desc: "Toza va silliq" },
  { key: "glass", label: "Glassmorphism", desc: "Shaffof shisha" },
  { key: "aurora", label: "Aurora Soft", desc: "Yumshoq yog‘du" },
  { key: "neon", label: "Soft Neon", desc: "Mayin nurlanish" },
  { key: "classic", label: "Classic Paper", desc: "Sokin qog‘ozsimon" },
  { key: "coffee", label: "Warm Latte", desc: "Issiq kofe ohangi" },
  { key: "sagepaper", label: "Matcha Mint", desc: "Tinch yashil fon" },
  { key: "oceanic", label: "Deep Ocean", desc: "Dengiz moviyligi" },
  { key: "nordic", label: "Nordic Frost", desc: "Sovuq ko‘k tinchlik" },
  { key: "sunset", label: "Sunset Warm", desc: "Iliq ko‘zga yumshoq" },
  { key: "midnight", label: "Midnight OLED", desc: "Chuqur qora tungi" },
  { key: "bw", label: "Black & White", desc: "Minimal monoxrom" },
];

export function UISettingsDrawer() {
  const {
    drawerOpen,
    setDrawerOpen,
    accent,
    setAccent,
    fontFamily,
    setFontFamily,
    cardStyle,
    setCardStyle,
    examLayout,
    setExamLayout,
    navPosition,
    setNavPosition,
    resetDefaults,
  } = useUISettings();

  return (
    <AnimatePresence>
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-sm">
          <div className="flex-1" onClick={() => setDrawerOpen(false)} />
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 300 }}
            className="h-full w-full max-w-sm overflow-y-auto border-l border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-950"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Tezkor UI Sozlamalari
                  </h2>
                  <p className="text-xs text-slate-500">
                    Rang, shrift va uslubni tanlang
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 space-y-6">
              <Link
                to="/settings"
                onClick={() => setDrawerOpen(false)}
                className="flex items-center justify-between rounded-2xl border border-brand-200 bg-brand-50/70 px-4 py-3 text-xs font-bold text-brand-800 hover:bg-brand-100 dark:border-brand-800 dark:bg-brand-950/50 dark:text-brand-200"
              >
                <span className="inline-flex items-center gap-2">
                  <Settings className="h-4 w-4" />
                  To‘liq Sozlamalar sahifasini ochish
                </span>
                <ArrowRight className="h-4 w-4" />
              </Link>

              {/* UI Theme Style */}
              <div>
                <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <Layout className="h-3.5 w-3.5 text-brand-600" />
                  UI Uslubi (12 ta dizayn)
                </h3>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {UI_STYLE_OPTIONS.map((st) => (
                    <button
                      key={st.key}
                      type="button"
                      onClick={() => setCardStyle(st.key)}
                      className={`rounded-xl border p-2.5 text-left transition ${
                        cardStyle === st.key
                          ? "border-brand-600 bg-brand-600 text-white shadow-sm"
                          : "border-slate-200 bg-white text-slate-700 hover:border-brand-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                      }`}
                    >
                      <p className="text-xs font-bold">{st.label}</p>
                      <p
                        className={`text-[10px] ${
                          cardStyle === st.key ? "text-white/80" : "text-slate-400"
                        }`}
                      >
                        {st.desc}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Accent Color */}
              <div>
                <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <Palette className="h-3.5 w-3.5 text-brand-600" />
                  Asosiy rang
                </h3>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {ACCENT_OPTIONS.map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setAccent(opt.key)}
                      className={`flex items-center gap-2 rounded-xl border p-2 transition ${
                        accent === opt.key
                          ? "border-brand-600 bg-brand-50/70 dark:bg-brand-950/50"
                          : "border-slate-200 hover:border-slate-300 dark:border-slate-800"
                      }`}
                    >
                      <span
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white shadow-sm"
                        style={{ backgroundColor: opt.hex }}
                      >
                        {accent === opt.key && <Check className="h-3 w-3" />}
                      </span>
                      <span className="truncate text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                        {opt.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Nav Position */}
              <div>
                <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <Layout className="h-3.5 w-3.5 text-brand-600" />
                  Menyu (Navbar) joylashuvi
                </h3>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {(
                    [
                      ["top", "Tepada"],
                      ["sidebar", "Chapda"],
                      ["floating", "Suzuvchi"],
                    ] as Array<[NavPosition, string]>
                  ).map(([k, label]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setNavPosition(k)}
                      className={`rounded-xl border py-2 text-xs font-semibold ${
                        navPosition === k
                          ? "border-brand-600 bg-brand-600 text-white"
                          : "border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Font Family */}
              <div>
                <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <Type className="h-3.5 w-3.5 text-brand-600" />
                  Shrift (12 ta variant)
                </h3>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {FONT_OPTIONS.map((f) => (
                    <button
                      key={f.key}
                      type="button"
                      onClick={() => setFontFamily(f.key)}
                      className={`flex flex-col rounded-xl border px-3 py-2 text-left transition ${
                        fontFamily === f.key
                          ? "border-brand-600 bg-brand-50 text-brand-900 dark:bg-brand-950/50 dark:text-brand-200"
                          : "border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-900"
                      }`}
                    >
                      <span className="text-xs font-bold">{f.label}</span>
                      <span className="text-[10px] text-slate-500">{f.sample}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Exam Layout */}
              <div>
                <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <Layout className="h-3.5 w-3.5 text-brand-600" />
                  Imtihon joylashuvi
                </h3>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {(
                    [
                      ["split", "Raqamlar o‘ngda"],
                      ["split-left", "Raqamlar chapda"],
                      ["bottom", "Raqamlar pastda"],
                      ["focused", "Fokus (Keng)"],
                    ] as Array<[ExamLayout, string]>
                  ).map(([k, label]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setExamLayout(k)}
                      className={`rounded-xl border py-2 text-xs font-semibold ${
                        examLayout === k
                          ? "border-brand-600 bg-brand-600 text-white"
                          : "border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-8 border-t border-slate-100 pt-5 dark:border-slate-800">
              <button
                type="button"
                onClick={resetDefaults}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-900"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Asl holatiga qaytarish
              </button>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
