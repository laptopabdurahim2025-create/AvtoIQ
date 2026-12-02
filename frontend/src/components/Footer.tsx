import { Copyright, Mail, ShieldAlert } from "lucide-react";
import { Link } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";
import { BrandLogo } from "./BrandLogo";

export function Footer() {
  const { t } = useLanguage();
  return (
    <footer className="border-t border-slate-200 bg-white dark:border-slate-800/80 dark:bg-[#080E1E]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="space-y-4">
            <Link to="/" className="inline-flex">
              <BrandLogo subtitle="Raqamli YHQ Akademiyasi" />
            </Link>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              {t("footerDesc")}
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-900 dark:text-white">
              {t("footerNav")}
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <Link to="/" className="hover:text-brand-600 dark:hover:text-[#22D3EE]">
                  {t("navHome")}
                </Link>
              </li>
              <li>
                <Link to="/learn" className="hover:text-brand-600 dark:hover:text-[#22D3EE]">
                  {t("navLearn")} (Duolingo)
                </Link>
              </li>
              <li>
                <Link to="/tests" className="hover:text-brand-600 dark:hover:text-[#22D3EE]">
                  {t("navTests")}
                </Link>
              </li>
              <li>
                <Link to="/road-signs" className="hover:text-brand-600 dark:hover:text-[#22D3EE]">
                  {t("navSigns")}
                </Link>
              </li>
              <li>
                <Link to="/arena" className="hover:text-brand-600 dark:hover:text-[#22D3EE]">
                  Bilim Arena
                </Link>
              </li>
              <li>
                <Link to="/support" className="hover:text-brand-600 dark:hover:text-[#22D3EE]">
                  Support / Yordam
                </Link>
              </li>
              <li>
                <Link to="/#faq" className="hover:text-brand-600 dark:hover:text-[#22D3EE]">
                  {t("navFaq")}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-900 dark:text-white">
              {t("footerModes")}
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <Link to="/tests?mode=exam" className="hover:text-brand-600 dark:hover:text-[#22D3EE]">
                  {t("mode1Title")}
                </Link>
              </li>
              <li>
                <Link to="/tests?mode=category" className="hover:text-brand-600 dark:hover:text-[#22D3EE]">
                  {t("mode2Title")}
                </Link>
              </li>
              <li>
                <Link to="/drive-3d" className="hover:text-brand-600 dark:hover:text-[#22D3EE]">
                  AvtoIQ Drive 3D (Avtodrom)
                </Link>
              </li>
              <li>
                <Link to="/simulator" className="hover:text-brand-600 dark:hover:text-[#22D3EE]">
                  Chorraha Simulyatori
                </Link>
              </li>
              <li>
                <Link to="/tests?mode=wrong" className="hover:text-brand-600 dark:hover:text-[#22D3EE]">
                  {t("mode5Title")}
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-900 dark:text-white">
              {t("footerLegal")}
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <a
                  href="https://lex.uz/docs/-5953883"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-brand-600 dark:hover:text-[#22D3EE]"
                >
                  {t("footerLex")}
                </a>
              </li>
              <li>
                <Link to="/terms" className="hover:text-brand-600 dark:hover:text-[#22D3EE]">
                  Mualliflik huquqi va shartlar
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="hover:text-brand-600 dark:hover:text-[#22D3EE]">
                  {t("footerPrivacy")}
                </Link>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-brand-600 dark:text-[#22D3EE]" />
                <a href="mailto:info@avtoiq.uz" className="hover:text-brand-600 dark:hover:text-[#22D3EE]">
                  info@avtoiq.uz
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-amber-200/80 bg-amber-50/70 p-4 text-xs leading-relaxed text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <p>
                <strong>{t("footerNoteLabel")}</strong> {t("footerDisclaimer")}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-blue-200/80 bg-blue-50/60 p-4 text-xs leading-relaxed text-slate-700 dark:border-blue-900/40 dark:bg-[#101B35]/80 dark:text-slate-300">
            <div className="flex items-start gap-2.5">
              <Copyright className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB] dark:text-[#22D3EE]" />
              <p>
                <strong>Mualliflik huquqi:</strong> AvtoIQ nomli savdo belgisi, logotip, interaktiv ta’lim darsliklari, vektor yo‘l belgilari, simulyatorlar va dasturiy kod intellektual mulk qonunchiligi bilan himoyalangan. Ruxsatsiz nusxalash va tijoriy tarqatish taqiqlanadi.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-4 border-t border-slate-200 pt-6 text-xs text-slate-500 sm:flex-row dark:border-slate-800 dark:text-slate-400">
          <p>© {new Date().getFullYear()} AvtoIQ. {t("footerRights")}</p>
          <p className="font-medium text-slate-600 dark:text-slate-300">
            avtoiq.uz • O‘zbekiston YHQ Ta’lim Platformasi
          </p>
        </div>
      </div>
    </footer>
  );
}
