import { AnimatePresence, motion } from "framer-motion";
import {
  Award,
  BookOpen,
  Calendar,
  Car,
  ChevronDown,
  Compass,
  Crown,
  Gamepad2,
  Gauge,
  Gift,
  Globe,
  GraduationCap,
  Home,
  LayoutDashboard,
  LogIn,
  Menu,
  MessageSquare,
  Moon,
  Palette,
  Settings,
  Signpost,
  Sparkles,
  Sun,
  Swords,
  User as UserIcon,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { type Lang, useLanguage } from "../context/LanguageContext";
import { useTheme } from "../context/ThemeContext";
import { useUISettings } from "../context/UISettingsContext";
import { BrandLogo } from "./BrandLogo";
import { CommandPalette } from "./CommandPalette";
import { NotificationBell } from "./NotificationBell";

export function Navbar() {
  const { theme, toggleTheme } = useTheme();
  const { lang, setLang, t } = useLanguage();
  const { setDrawerOpen, navPosition } = useUISettings();
  const { user } = useAuth();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);
  const langRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMoreOpen(false);
    setLangOpen(false);
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
      if (langRef.current && !langRef.current.contains(e.target as Node)) {
        setLangOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMoreOpen(false);
        setLangOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    window.addEventListener("keydown", onEsc);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      window.removeEventListener("keydown", onEsc);
    };
  }, []);

  const primaryItems = [
    { label: t("navHome"), to: "/", icon: Home },
    { label: t("navLearn"), to: "/learn", icon: Sparkles, highlight: true },
    { label: t("navTests"), to: "/tests", icon: BookOpen },
    { label: t("navSigns"), to: "/road-signs", icon: Signpost },
    { label: t("navRules"), to: "/rules", icon: Compass },
  ];

  const extraItems = [
    { label: "AvtoIQ Drive 3D", desc: "3D Avtodrom & P/R/N/D", to: "/drive-3d", icon: Car },
    { label: "Bilim Arena", desc: "Belgi Blitz & reaksiya", to: "/arena", icon: Gamepad2 },
    { label: "1v1 Duellar", desc: "Jonli bilim musobaqasi", to: "/duels", icon: Swords },
    { label: "Chorraha Simulyatori", desc: "30+ vaziyat & parkovka", to: "/simulator", icon: Compass },
    { label: "Panel Chiroqlari", desc: "45+ indikator izohi", to: "/dashboard-lights", icon: Gauge },
    { label: t("navStudyPlan"), desc: "Aqlli takrorlash rejasi", to: "/study-plan", icon: Calendar },
    { label: t("navMissions"), desc: "XP va tanga do‘koni", to: "/missions", icon: Gift },
    { label: t("navGroups"), desc: "Avto-maktab guruhlari", to: "/groups", icon: GraduationCap },
    { label: "Reyting & Yutuqlar", desc: "Top haydovchilar jadvali", to: "/leaderboard", icon: Award },
    { label: "AvtoIQ PRO", desc: "60 bilet va tahlillar", to: "/premium", icon: Crown },
    { label: t("navSettings"), desc: "Dizayn, rang va shrift", to: "/settings", icon: Settings },
    { label: t("navSupport"), desc: "Savol va yordam markazi", to: "/support", icon: MessageSquare },
  ];

  const allNavItems = [
    ...primaryItems,
    ...extraItems.map((e) => ({ label: e.label, to: e.to, icon: e.icon, highlight: false })),
  ];

  const isActive = (to: string) => {
    if (to.startsWith("/#")) return false;
    return location.pathname === to;
  };

  const renderMobileDrawer = (hideClass: string) => (
    <AnimatePresence>
      {mobileOpen && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          className={`overflow-hidden border-t border-slate-200 bg-white ${hideClass} dark:border-slate-800 dark:bg-[#0B1224]`}
        >
          <div className="max-h-[78vh] space-y-1 overflow-y-auto px-4 py-3">
            {allNavItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium ${active
                    ? "bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300"
                    : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-900"
                    }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 text-brand-600 dark:text-brand-400" />
                    {item.label}
                  </span>
                  {item.highlight && (
                    <span className="rounded-full bg-gradient-to-r from-[#2563EB] to-[#22D3EE] px-2 py-0.5 text-[10px] font-bold text-white">
                      YANGI
                    </span>
                  )}
                </Link>
              );
            })}
            {user?.role === "ADMIN" && (
              <Link
                to="/admin"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-amber-600 hover:bg-amber-50 dark:text-amber-400 dark:hover:bg-amber-950/40"
              >
                <LayoutDashboard className="h-4 w-4" />
                Admin panel
              </Link>
            )}
            <div className="flex items-center gap-2 px-3 py-2">
              {(["uz", "ru", "en"] as Lang[]).map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setLang(l)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold uppercase ${lang === l
                    ? "bg-[#2563EB] text-white"
                    : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                >
                  {l}
                </button>
              ))}
            </div>
            <div className="pt-2">
              {user ? (
                <Link
                  to="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white"
                >
                  <LayoutDashboard className="h-4 w-4" />
                  Shaxsiy kabinet ({user.name})
                </Link>
              ) : (
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white"
                >
                  <LogIn className="h-4 w-4" />
                  {t("navLogin")}
                </Link>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  // Sidebar Navigation Mode on Desktop
  if (navPosition === "sidebar") {
    return (
      <>
        <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-slate-200/80 bg-white/90 p-5 backdrop-blur-lg lg:flex dark:border-slate-800/80 dark:bg-[#0B1224]/95">
          <div>
            <Link to="/" className="inline-flex items-center">
              <BrandLogo />
            </Link>

            <nav className="mt-7 max-h-[65vh] space-y-1 overflow-y-auto pr-1">
              {allNavItems.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.to);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${active
                      ? "bg-brand-600 text-white shadow-sm"
                      : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/70"
                      }`}
                  >
                    <span className="flex items-center gap-3 whitespace-nowrap">
                      <Icon className="h-4 w-4 shrink-0" />
                      {item.label}
                    </span>
                    {item.highlight && !active && (
                      <span className="rounded-full bg-[#22D3EE]/15 px-2 py-0.5 text-[10px] font-bold text-[#0284C7] dark:text-[#22D3EE]">
                        DUO
                      </span>
                    )}
                  </Link>
                );
              })}
              {user?.role === "ADMIN" && (
                <Link
                  to="/admin"
                  className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${isActive("/admin")
                    ? "bg-amber-500 text-white"
                    : "text-amber-600 hover:bg-amber-50 dark:text-amber-400 dark:hover:bg-amber-950/40"
                    }`}
                >
                  <LayoutDashboard className="h-4 w-4" />
                  Admin
                </Link>
              )}
            </nav>
          </div>

          <div className="space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-brand-600 dark:border-slate-800 dark:text-brand-400"
              >
                <Palette className="h-4 w-4" />
                UI
              </button>
              <button
                type="button"
                onClick={toggleTheme}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800"
              >
                {theme === "light" ? (
                  <Moon className="h-4 w-4" />
                ) : (
                  <Sun className="h-4 w-4 text-amber-400" />
                )}
              </button>
            </div>

            <div className="flex justify-center gap-1 rounded-xl border border-slate-200 p-1 dark:border-slate-800">
              {(["uz", "ru", "en"] as Lang[]).map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setLang(l)}
                  className={`flex-1 rounded-lg py-1 text-[11px] font-bold uppercase ${lang === l ? "bg-brand-600 text-white" : "text-slate-500"
                    }`}
                >
                  {l}
                </button>
              ))}
            </div>

            {user ? (
              <Link
                to="/dashboard"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-3 py-2.5 text-sm font-semibold text-white"
              >
                <UserIcon className="h-4 w-4" />
                <span className="truncate">{user.name}</span>
              </Link>
            ) : (
              <Link
                to="/login"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-3 py-2.5 text-sm font-semibold text-white"
              >
                <LogIn className="h-4 w-4" />
                {t("navLogin")}
              </Link>
            )}
          </div>
        </aside>

        {/* Mobile fallback top bar */}
        <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-lg lg:hidden dark:border-slate-800/80 dark:bg-[#0B1224]/90">
          <div className="flex h-16 items-center justify-between px-4">
            <Link to="/" className="inline-flex items-center">
              <BrandLogo size="sm" />
            </Link>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-brand-600 dark:border-slate-800"
              >
                <Palette className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={toggleTheme}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800"
              >
                {theme === "light" ? (
                  <Moon className="h-4 w-4" />
                ) : (
                  <Sun className="h-4 w-4 text-amber-400" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setMobileOpen((p) => !p)}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800"
              >
                {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>
          {renderMobileDrawer("lg:hidden")}
        </header>
      </>
    );
  }

  const isFloating = navPosition === "floating";

  return (
    <header
      className={
        isFloating
          ? "sticky top-3 z-40 mx-auto w-[96%] max-w-7xl rounded-2xl border border-slate-200/80 bg-white/90 shadow-lg backdrop-blur-xl dark:border-slate-800/80 dark:bg-[#101B35]/85"
          : "sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl dark:border-slate-800/80 dark:bg-[#0B1224]/90"
      }
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
        <Link to="/" className="inline-flex shrink-0 items-center">
          <BrandLogo />
        </Link>

        {/* Single-line zero-wrap desktop navigation */}
        <nav className="hidden shrink-0 items-center gap-0.5 lg:flex xl:gap-1">
          {primaryItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-2 py-2 text-xs font-semibold transition xl:px-3 xl:text-[13px] ${active
                  ? "bg-brand-50 text-brand-700 ring-1 ring-brand-500/20 dark:bg-[#162547] dark:text-[#22D3EE] dark:ring-cyan-400/25"
                  : item.highlight
                    ? "bg-gradient-to-r from-[#2563EB]/10 to-[#22D3EE]/10 text-[#1D4ED8] hover:from-[#2563EB]/20 hover:to-[#22D3EE]/20 dark:text-[#22D3EE]"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white"
                  }`}
              >
                <Icon className="hidden h-3.5 w-3.5 shrink-0 xl:block" />
                <span>{item.label}</span>
              </Link>
            );
          })}

          {/* Platform Modules Dropdown */}
          <div className="relative shrink-0" ref={moreRef}>
            <button
              type="button"
              onClick={() => setMoreOpen((p) => !p)}
              aria-expanded={moreOpen}
              className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-xl px-2 py-2 text-xs font-semibold transition xl:px-3 xl:text-[13px] ${moreOpen || extraItems.some((e) => isActive(e.to))
                ? "bg-brand-50 text-brand-700 dark:bg-[#162547] dark:text-[#22D3EE]"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white"
                }`}
            >
              <span>{t("navMore")}</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-150 ${moreOpen ? "rotate-180" : ""
                  }`}
              />
            </button>

            <AnimatePresence>
              {moreOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.98 }}
                  transition={{ duration: 0.14 }}
                  className="absolute left-0 top-full mt-2 w-[480px] rounded-2xl border border-slate-200 bg-white p-3 shadow-2xl dark:border-slate-800 dark:bg-[#101B35]"
                >
                  <div className="grid grid-cols-2 gap-1.5">
                    {extraItems.map((item) => {
                      const Icon = item.icon;
                      const active = isActive(item.to);
                      return (
                        <Link
                          key={item.to}
                          to={item.to}
                          onClick={() => setMoreOpen(false)}
                          className={`flex items-start gap-2.5 rounded-xl p-2.5 transition ${active
                            ? "bg-brand-50 text-brand-700 dark:bg-[#18294F] dark:text-[#22D3EE]"
                            : "hover:bg-slate-50 dark:hover:bg-white/5"
                            }`}
                        >
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600 dark:bg-[#18294F] dark:text-[#22D3EE]">
                            <Icon className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                              {item.label}
                            </p>
                            <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                              {item.desc}
                            </p>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {user?.role === "ADMIN" && (
            <Link
              to="/admin"
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 py-2 text-[13px] font-semibold transition ${isActive("/admin")
                ? "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
                : "text-amber-600 hover:bg-amber-50 dark:text-amber-400 dark:hover:bg-amber-950/40"
                }`}
            >
              <LayoutDashboard className="h-3.5 w-3.5 shrink-0" />
              Admin
            </Link>
          )}
        </nav>

        <div className="flex shrink-0 items-center gap-1.5">
          <CommandPalette />
          <NotificationBell />
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            title="UI Sozlamalari"
            aria-label="UI Sozlamalari"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-brand-600 hover:bg-brand-50 dark:border-slate-800 dark:bg-slate-900 dark:text-[#22D3EE] dark:hover:bg-slate-800"
          >
            <Palette className="h-4 w-4" />
          </button>

          <div className="relative hidden shrink-0 sm:block" ref={langRef}>
            <button
              type="button"
              onClick={() => setLangOpen((p) => !p)}
              aria-expanded={langOpen}
              aria-label="Tilni tanlash"
              className="inline-flex h-9 shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-bold uppercase text-slate-700 hover:border-brand-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
            >
              <Globe className="h-3.5 w-3.5 text-brand-600 dark:text-[#22D3EE]" />
              <span>{lang}</span>
              <ChevronDown
                className={`h-3 w-3 text-slate-400 transition-transform ${langOpen ? "rotate-180" : ""
                  }`}
              />
            </button>

            <AnimatePresence>
              {langOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.96 }}
                  transition={{ duration: 0.12 }}
                  className="absolute right-0 top-full mt-1.5 w-28 overflow-hidden rounded-xl border border-slate-200 bg-white p-1 shadow-xl dark:border-slate-800 dark:bg-[#101B35]"
                >
                  {(
                    [
                      { code: "uz", label: "O‘zbekcha" },
                      { code: "ru", label: "Русский" },
                      { code: "en", label: "English" },
                    ] as Array<{ code: Lang; label: string }>
                  ).map((item) => (
                    <button
                      key={item.code}
                      type="button"
                      onClick={() => {
                        setLang(item.code);
                        setLangOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs font-semibold transition ${lang === item.code
                        ? "bg-brand-600 text-white"
                        : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/10"
                        }`}
                    >
                      <span>{item.label}</span>
                      <span className="text-[10px] uppercase opacity-75">
                        {item.code}
                      </span>
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.9 }}
            whileHover={{ rotate: 12 }}
            onClick={toggleTheme}
            aria-label="Mavzuni almashtirish"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {theme === "light" ? (
              <Moon className="h-4 w-4" />
            ) : (
              <Sun className="h-4 w-4 text-amber-400" />
            )}
          </motion.button>

          {user ? (
            <Link
              to="/dashboard"
              className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-gradient-to-r from-[#2563EB] to-[#0284C7] px-3 py-2 text-[13px] font-semibold text-white shadow-sm hover:opacity-95 sm:inline-flex"
            >
              <UserIcon className="h-4 w-4 shrink-0" />
              <span className="max-w-[92px] truncate">{user.name}</span>
            </Link>
          ) : (
            <Link
              to="/login"
              className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-gradient-to-r from-[#2563EB] to-[#0284C7] px-3.5 py-2 text-[13px] font-semibold text-white shadow-sm hover:opacity-95 sm:inline-flex"
            >
              <LogIn className="h-4 w-4 shrink-0" />
              <span>{t("navLogin")}</span>
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((p) => !p)}
            aria-label="Menyu"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-700 lg:hidden dark:border-slate-800 dark:text-slate-200"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {renderMobileDrawer("lg:hidden")}
    </header>
  );
}
