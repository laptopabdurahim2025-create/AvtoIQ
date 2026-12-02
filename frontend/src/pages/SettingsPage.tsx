import {
  Check,
  Layout,
  Moon,
  Palette,
  RotateCcw,
  Settings,
  Sliders,
  Sun,
  Type,
} from "lucide-react";
import { useEffect } from "react";
import {
  ACCENT_OPTIONS,
  FONT_OPTIONS,
  UI_STYLE_OPTIONS,
} from "../components/UISettingsDrawer";
import { type Lang, useLanguage } from "../context/LanguageContext";
import { useTheme } from "../context/ThemeContext";
import {
  type CardRadius,
  type ExamLayout,
  type HomeOrder,
  type NavPosition,
  useUISettings,
} from "../context/UISettingsContext";

export function SettingsPage() {
  const { theme, toggleTheme } = useTheme();
  const { lang, setLang } = useLanguage();
  const {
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
    cardRadius,
    setCardRadius,
    homeOrder,
    setHomeOrder,
    resetDefaults,
  } = useUISettings();

  useEffect(() => {
    document.title = "Sozlamalar — AvtoIQ";
  }, []);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-lg shadow-brand-600/25">
            <Settings className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
              Interfeys va Joylashuv Sozlamalari
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Platforma ko‘rinishi, menyu joylashuvi, imtihon tuzilishi, ranglar va shriftlarni 0 dan moslang.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={resetDefaults}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
        >
          <RotateCcw className="h-4 w-4" />
          Asl holatiga qaytarish
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          {/* 1. UI Style Modes */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 className="flex items-center gap-2 text-base font-bold">
              <Sliders className="h-4 w-4 text-brand-600" />
              UI Dizayn Uslubi (Ko‘zga yoqimli 12 xil rejim)
            </h2>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {UI_STYLE_OPTIONS.map((st) => (
                <button
                  key={st.key}
                  type="button"
                  onClick={() => setCardStyle(st.key)}
                  className={`rounded-2xl border p-3.5 text-left transition ${
                    cardStyle === st.key
                      ? "border-brand-600 bg-brand-600 text-white shadow-md"
                      : "border-slate-200 bg-slate-50/70 hover:border-brand-300 dark:border-slate-800 dark:bg-slate-950/60"
                  }`}
                >
                  <p className="text-sm font-bold">{st.label}</p>
                  <p
                    className={`mt-1 text-[11px] ${
                      cardStyle === st.key ? "text-white/80" : "text-slate-500"
                    }`}
                  >
                    {st.desc}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* 2. Placement & Layout */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 className="flex items-center gap-2 text-base font-bold">
              <Layout className="h-4 w-4 text-brand-600" />
              Elementlar Joylashuvi (Layout & Placement)
            </h2>

            <div className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <p className="mb-2 text-xs font-bold text-slate-500 uppercase">
                  Menyu (Navbar) joylashuvi
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ["top", "Tepada"],
                      ["sidebar", "Chap panel"],
                      ["floating", "Suzuvchi"],
                    ] as Array<[NavPosition, string]>
                  ).map(([k, label]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setNavPosition(k)}
                      className={`rounded-xl border py-2.5 text-xs font-semibold ${
                        navPosition === k
                          ? "border-brand-600 bg-brand-600 text-white"
                          : "border-slate-200 dark:border-slate-800"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-bold text-slate-500 uppercase">
                  Kartalar burchagi
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ["rounded", "Yumaloq"],
                      ["medium", "O‘rtacha"],
                      ["sharp", "Qirrali"],
                    ] as Array<[CardRadius, string]>
                  ).map(([k, label]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setCardRadius(k)}
                      className={`rounded-xl border py-2.5 text-xs font-semibold ${
                        cardRadius === k
                          ? "border-brand-600 bg-brand-600 text-white"
                          : "border-slate-200 dark:border-slate-800"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-bold text-slate-500 uppercase">
                  Imtihon paneli joylashuvi
                </p>
                <div className="grid grid-cols-2 gap-2">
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
                          : "border-slate-200 dark:border-slate-800"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-bold text-slate-500 uppercase">
                  Bosh sahifa bo‘limlari tartibi
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      ["classic", "Klassik (Hero birinchi)"],
                      ["practice-first", "Test rejimlari tepada"],
                    ] as Array<[HomeOrder, string]>
                  ).map(([k, label]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setHomeOrder(k)}
                      className={`rounded-xl border px-2 py-2.5 text-xs font-semibold ${
                        homeOrder === k
                          ? "border-brand-600 bg-brand-600 text-white"
                          : "border-slate-200 dark:border-slate-800"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* 3. 12 Fonts */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 className="flex items-center gap-2 text-base font-bold">
              <Type className="h-4 w-4 text-brand-600" />
              Shriftlar (12 xil zamonaviy shrift)
            </h2>
            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {FONT_OPTIONS.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setFontFamily(f.key)}
                  className={`flex flex-col rounded-2xl border p-3 text-left transition ${
                    fontFamily === f.key
                      ? "border-brand-600 bg-brand-50 text-brand-900 dark:bg-brand-950/50 dark:text-brand-200"
                      : "border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-950"
                  }`}
                >
                  <span className="text-xs font-bold">{f.label}</span>
                  <span className="mt-0.5 text-[11px] text-slate-500">{f.sample}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Theme, Language & Live Preview */}
        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 className="flex items-center gap-2 text-base font-bold">
              <Palette className="h-4 w-4 text-brand-600" />
              Rang va Til
            </h2>

            <div className="mt-4 space-y-5">
              <div>
                <p className="mb-2 text-xs font-semibold text-slate-500">
                  Asosiy rang (Accent Color)
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {ACCENT_OPTIONS.map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setAccent(opt.key)}
                      className={`flex items-center gap-2 rounded-xl border p-2 ${
                        accent === opt.key
                          ? "border-brand-600 bg-brand-50/70 dark:bg-brand-950/40"
                          : "border-slate-200 dark:border-slate-800"
                      }`}
                    >
                      <span
                        className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-white"
                        style={{ backgroundColor: opt.hex }}
                      >
                        {accent === opt.key && <Check className="h-3 w-3" />}
                      </span>
                      <span className="truncate text-[11px] font-semibold">
                        {opt.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between rounded-2xl border border-slate-200 p-3.5 dark:border-slate-800">
                <span className="text-xs font-semibold">Kun / Tun rejimi</span>
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-3.5 py-2 text-xs font-bold text-white"
                >
                  {theme === "light" ? (
                    <>
                      <Moon className="h-3.5 w-3.5" /> Dark Mode
                    </>
                  ) : (
                    <>
                      <Sun className="h-3.5 w-3.5" /> Light Mode
                    </>
                  )}
                </button>
              </div>

              <div className="flex items-center justify-between rounded-2xl border border-slate-200 p-3.5 dark:border-slate-800">
                <span className="text-xs font-semibold">Interfeys tili</span>
                <div className="flex gap-1">
                  {(["uz", "ru", "en"] as Lang[]).map((l) => (
                    <button
                      key={l}
                      type="button"
                      onClick={() => setLang(l)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-bold uppercase ${
                        lang === l
                          ? "bg-brand-600 text-white"
                          : "bg-slate-100 dark:bg-slate-800"
                      }`}
                    >
                      {l}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Live Preview Card */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <span className="rounded-full bg-brand-100 px-3 py-1 text-[11px] font-bold text-brand-700 dark:bg-brand-950 dark:text-brand-300">
              Jonli ko‘rinish
            </span>
            <h3 className="mt-3 text-lg font-bold">Namuna karta dizayni</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              Tanlangan shrift, accent rang, UI uslubi va burchaklar butun platformada darhol mana shunday ko‘rinadi.
            </p>
            <button
              type="button"
              className="mt-4 w-full rounded-xl bg-brand-600 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-brand-700"
            >
              Namuna tugma
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
