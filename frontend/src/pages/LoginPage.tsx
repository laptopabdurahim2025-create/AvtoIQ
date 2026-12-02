import { motion } from "framer-motion";
import {
  AlertTriangle,
  Lock,
  LogIn,
  RefreshCw,
  Send,
  ShieldCheck,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { BrandLogo } from "../components/BrandLogo";
import { type TelegramAuthPayload, useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { useTheme } from "../context/ThemeContext";
import { useToast } from "../context/ToastContext";
import { getApiErrorMessage } from "../lib/api";

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (cfg: {
            client_id: string;
            auto_select?: boolean;
            use_fedcm_for_prompt?: boolean;
            callback: (res: { credential: string }) => void;
          }) => void;
          renderButton: (el: HTMLElement, opts: Record<string, unknown>) => void;
          disableAutoSelect?: () => void;
        };
      };
    };
    yhqOnTelegramAuth?: (user: TelegramAuthPayload) => void;
  }
}

export function LoginPage() {
  const { t } = useLanguage();
  const { theme } = useTheme();
  const {
    user,
    googleEnabled,
    googleClientId,
    telegramEnabled,
    telegramBotUsername,
    loginWithGoogleCredential,
    loginWithTelegram,
  } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const googleBtnRef = useRef<HTMLDivElement>(null);
  const telegramBtnRef = useRef<HTMLDivElement>(null);
  const [gsiStatus, setGsiStatus] = useState<"loading" | "ready" | "error">("loading");
  const [reloadKey, setReloadKey] = useState(0);
  const authHandlersRef = useRef({ loginWithGoogleCredential, navigate, showToast });
  authHandlersRef.current = { loginWithGoogleCredential, navigate, showToast };

  useEffect(() => {
    document.title = "Kirish — AvtoIQ";
    if (user) {
      navigate("/dashboard", { replace: true });
    }
  }, [user, navigate]);

  useEffect(() => {
    if (!googleEnabled || !googleClientId) return;

    let cancelled = false;
    let poll: ReturnType<typeof setInterval> | undefined;
    setGsiStatus("loading");

    const renderGoogleButton = () => {
      if (cancelled || !window.google?.accounts?.id || !googleBtnRef.current) {
        return false;
      }
      if (poll) {
        clearInterval(poll);
        poll = undefined;
      }
      try {
        window.google.accounts.id.initialize({
          client_id: googleClientId,
          auto_select: false,
          use_fedcm_for_prompt: true,
          callback: async (response) => {
            const {
              loginWithGoogleCredential: doLogin,
              navigate: goTo,
              showToast: toast,
            } = authHandlersRef.current;
            try {
              await doLogin(response.credential);
              toast("Google orqali muvaffaqiyatli kirdingiz!", "success");
              goTo("/dashboard", { replace: true });
            } catch (err) {
              toast(
                getApiErrorMessage(err, "Google orqali kirishda xatolik."),
                "error"
              );
            }
          },
        });
        googleBtnRef.current.innerHTML = "";
        window.google.accounts.id.renderButton(googleBtnRef.current, {
          theme: theme === "dark" ? "filled_black" : "outline",
          size: "large",
          width: 300,
          text: "continue_with",
          shape: "pill",
        });
        setGsiStatus("ready");
        return true;
      } catch {
        setGsiStatus("error");
        return false;
      }
    };

    if (renderGoogleButton()) {
      return () => {
        cancelled = true;
      };
    }

    const scriptId = "google-gsi-client";
    let scriptEl = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!scriptEl) {
      scriptEl = document.createElement("script");
      scriptEl.id = scriptId;
      scriptEl.src = "https://accounts.google.com/gsi/client";
      scriptEl.async = true;
      scriptEl.defer = true;
      document.body.appendChild(scriptEl);
    }

    const onLoad = () => {
      renderGoogleButton();
    };
    const onError = () => {
      if (!cancelled) setGsiStatus("error");
    };

    scriptEl.addEventListener("load", onLoad);
    scriptEl.addEventListener("error", onError);

    let attempts = 0;
    poll = setInterval(() => {
      attempts += 1;
      if (!renderGoogleButton() && attempts >= 30) {
        if (poll) clearInterval(poll);
        if (!cancelled) setGsiStatus("error");
      }
    }, 200);

    return () => {
      cancelled = true;
      if (poll) clearInterval(poll);
      scriptEl?.removeEventListener("load", onLoad);
      scriptEl?.removeEventListener("error", onError);
    };
  }, [googleEnabled, googleClientId, theme, reloadKey]);

  // Mount Official Telegram Login Widget when bot is configured
  useEffect(() => {
    if (!telegramEnabled || !telegramBotUsername || !telegramBtnRef.current) return;

    window.yhqOnTelegramAuth = async (tgUser: TelegramAuthPayload) => {
      try {
        await loginWithTelegram(tgUser);
        showToast("Telegram orqali muvaffaqiyatli kirdingiz!", "success");
        navigate("/dashboard", { replace: true });
      } catch (err) {
        showToast(
          getApiErrorMessage(err, "Telegram orqali kirishda xatolik."),
          "error"
        );
      }
    };

    const container = telegramBtnRef.current;
    container.innerHTML = "";
    const script = document.createElement("script");
    script.src = "https://telegram.org/js/telegram-widget.js?22";
    script.async = true;
    script.setAttribute("data-telegram-login", telegramBotUsername);
    script.setAttribute("data-size", "large");
    script.setAttribute("data-radius", "20");
    script.setAttribute("data-request-access", "write");
    script.setAttribute("data-onauth", "yhqOnTelegramAuth(user)");
    container.appendChild(script);

    return () => {
      container.innerHTML = "";
      delete window.yhqOnTelegramAuth;
    };
  }, [telegramEnabled, telegramBotUsername, loginWithTelegram, navigate, showToast]);

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md items-center px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full rounded-3xl border border-slate-200 bg-white p-8 shadow-xl dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex flex-col items-center text-center">
          <BrandLogo compact size="lg" />
          <h1 className="mt-5 text-2xl font-bold text-slate-900 dark:text-white">
            {t("loginTitle")}
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            {t("loginDesc")}
          </p>
        </div>

        {/* Google Login Section */}
        <div className="mt-7">
          {googleEnabled ? (
            <div className="flex flex-col items-center gap-3">
              <div
                ref={googleBtnRef}
                className="flex min-h-[44px] w-full items-center justify-center"
              />
              {gsiStatus === "loading" && (
                <span className="text-xs text-slate-400">
                  Google tugmasi yuklanmoqda...
                </span>
              )}
              {gsiStatus === "error" && (
                <div className="w-full rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-center text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                  <p className="font-semibold">
                    Google kirish tugmasi yuklanmadi (Incognito yoki AdBlocker
                    bloklagan bo‘lishi mumkin).
                  </p>
                  <button
                    type="button"
                    onClick={() => setReloadKey((k) => k + 1)}
                    className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Qayta yuklash
                  </button>
                </div>
              )}
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                <LogIn className="h-3.5 w-3.5" />
                Google (Gmail) orqali kirish
              </span>
            </div>
          ) : (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-left dark:border-amber-900/50 dark:bg-amber-950/30">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
                <div className="space-y-1 text-xs leading-relaxed text-amber-900 dark:text-amber-200">
                  <p className="font-semibold">Google OAuth credentials sozlanmagan</p>
                  <p>
                    Serverda <code>GOOGLE_CLIENT_ID</code> kiritilsa, Google tugmasi avtomatik paydo bo‘ladi.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Divider */}
        <div className="my-6 flex items-center gap-3">
          <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            yoki
          </span>
          <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
        </div>

        {/* Telegram Login Section */}
        <div>
          {telegramEnabled ? (
            <div className="flex flex-col items-center gap-2.5">
              <div
                ref={telegramBtnRef}
                className="flex min-h-[44px] w-full items-center justify-center"
              />
              <span className="inline-flex items-center gap-1.5 text-xs text-sky-600 dark:text-sky-400">
                <Send className="h-3.5 w-3.5" />
                Telegram (@{telegramBotUsername}) orqali tezkor kirish
              </span>
            </div>
          ) : (
            <div className="rounded-2xl border border-sky-200 bg-sky-50/70 p-4 text-left dark:border-sky-900/50 dark:bg-sky-950/30">
              <div className="flex items-start gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-500 text-white">
                  <Send className="h-4 w-4" />
                </div>
                <div className="space-y-1 text-xs leading-relaxed text-sky-950 dark:text-sky-100">
                  <p className="font-bold">Telegram orqali kirish (tez kunda)</p>
                  <p className="text-sky-800 dark:text-sky-300">
                    Telegram bot integratsiyasi tayyorlanmoqda. Hozircha Google orqali kirishdan bemalol foydalanishingiz mumkin.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="mt-7 space-y-2.5 border-t border-slate-100 pt-5 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-brand-600" />
            <span>Google & Telegram imzolari server tomonida tekshiriladi</span>
          </div>
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-brand-600" />
            <span>Xavfsiz HTTP-only cookie sessiya himoyasi</span>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
