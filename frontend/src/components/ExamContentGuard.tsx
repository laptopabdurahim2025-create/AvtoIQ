import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Lock, ShieldAlert } from "lucide-react";
import { useAuth } from "../context/AuthContext";

interface ExamContentGuardProps {
  children: React.ReactNode;
  /** Himoya vaqtincha o'chirilishi kerak bo'lsa false bering */
  active?: boolean;
  /** Oyna fokusni yo'qotganda (Alt+Tab / skrinshot dasturi ochilganda) matnni yashirish */
  shieldOnBlur?: boolean;
  /** Savol ustida foydalanuvchi nomi/ID bo'yicha xira suv belgisi ko'rsatish */
  showWatermark?: boolean;
  label?: string;
  className?: string;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  return Boolean(target.closest("[contenteditable='true']"));
}

function tryClearClipboard(): void {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      void navigator.clipboard.writeText("AvtoIQ — Savol va javoblarni nusxalash taqiqlangan.");
    }
  } catch {
    // Clipboard ruxsati berilmagan holatlar e'tiborsiz qoldiriladi
  }
}

export function ExamContentGuard({
  children,
  active = true,
  shieldOnBlur = true,
  showWatermark = true,
  label = "Himoyalangan imtihon hududi",
  className = "",
}: ExamContentGuardProps) {
  const { user } = useAuth();
  const [windowBlurred, setWindowBlurred] = useState(false);
  const [blockedAlert, setBlockedAlert] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const watermarkText = useMemo(() => {
    const identity = user?.name?.trim() || user?.telegramUsername || user?.email || "AvtoIQ";
    const shortId = user?.id ? `#${user.id.slice(-6)}` : "";
    return `${identity} ${shortId}`.trim();
  }, [user?.email, user?.id, user?.name, user?.telegramUsername]);

  const triggerBlockAlert = useCallback((message: string) => {
    setBlockedAlert(message);
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setBlockedAlert(null);
      timerRef.current = null;
    }, 2000);
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!active) {
      setWindowBlurred(false);
      setBlockedAlert(null);
      return;
    }

    const handleBlur = () => {
      if (shieldOnBlur) {
        setWindowBlurred(true);
      }
    };

    const handleFocus = () => {
      setWindowBlurred(false);
    };

    const handleVisibilityChange = () => {
      if (document.hidden && shieldOnBlur) {
        setWindowBlurred(true);
      } else if (!document.hidden && document.hasFocus()) {
        setWindowBlurred(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const mod = e.ctrlKey || e.metaKey;

      // PrintScreen tugmasi (ko'p OS larda keyup/keydown da tutiladi)
      if (e.key === "PrintScreen" || e.code === "PrintScreen") {
        e.preventDefault();
        tryClearClipboard();
        triggerBlockAlert("Skrinshot olish taqiqlangan!");
        if (shieldOnBlur) setWindowBlurred(true);
        return;
      }

      // Snipping Tool / Screenshot kombinatsiyalari (Meta+Shift+S / Ctrl+Shift+S)
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && (key === "s" || key === "3" || key === "4" || key === "5")) {
        e.preventDefault();
        tryClearClipboard();
        triggerBlockAlert("Skrinshot olish taqiqlangan!");
        if (shieldOnBlur) setWindowBlurred(true);
        return;
      }

      // Chop etish va saqlash (Ctrl/Cmd + P / S / U)
      if (mod && (key === "p" || key === "s" || key === "u")) {
        e.preventDefault();
        triggerBlockAlert("Chop etish va sahifani saqlash taqiqlangan!");
        return;
      }

      // F12 / DevTools (Ctrl+Shift+I / J / C)
      if (e.key === "F12" || (mod && e.shiftKey && (key === "i" || key === "j" || key === "c"))) {
        e.preventDefault();
        triggerBlockAlert("Inspektor vositalari test vaqtida cheklangan!");
        return;
      }

      // Nusxalash / qirqish / hammasini belgilash (foydalanuvchi yozayotgan input/textarea bundan mustasno)
      if (!isEditableTarget(e.target) && mod && (key === "c" || key === "x" || key === "a")) {
        e.preventDefault();
        tryClearClipboard();
        triggerBlockAlert("Savol va javoblarni nusxalash taqiqlangan!");
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === "PrintScreen" || e.code === "PrintScreen") {
        tryClearClipboard();
        triggerBlockAlert("Skrinshot olish taqiqlangan!");
      }
    };

    const handleGlobalCopyOrCut = (e: ClipboardEvent) => {
      if (isEditableTarget(e.target)) return;
      e.preventDefault();
      e.clipboardData?.setData("text/plain", "AvtoIQ — Savol va javoblarni nusxalash taqiqlangan.");
      tryClearClipboard();
      triggerBlockAlert("Savol va javoblarni nusxalash taqiqlangan!");
    };

    window.addEventListener("blur", handleBlur);
    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("keydown", handleKeyDown, true);
    window.addEventListener("keyup", handleKeyUp, true);
    document.addEventListener("copy", handleGlobalCopyOrCut, true);
    document.addEventListener("cut", handleGlobalCopyOrCut, true);

    const el = containerRef.current;
    const handleNativeSelectOrDrag = (e: Event) => {
      if (isEditableTarget(e.target)) return;
      e.preventDefault();
    };
    el?.addEventListener("selectstart", handleNativeSelectOrDrag);
    el?.addEventListener("dragstart", handleNativeSelectOrDrag);

    return () => {
      el?.removeEventListener("selectstart", handleNativeSelectOrDrag);
      el?.removeEventListener("dragstart", handleNativeSelectOrDrag);
      window.removeEventListener("blur", handleBlur);
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("keydown", handleKeyDown, true);
      window.removeEventListener("keyup", handleKeyUp, true);
      document.removeEventListener("copy", handleGlobalCopyOrCut, true);
      document.removeEventListener("cut", handleGlobalCopyOrCut, true);
    };
  }, [active, shieldOnBlur, triggerBlockAlert]);

  const handleProtectedAction = (e: React.SyntheticEvent) => {
    if (!active || isEditableTarget(e.target)) return;
    e.preventDefault();
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    if (!active || isEditableTarget(e.target)) return;
    e.preventDefault();
    triggerBlockAlert("Kontekst menyu va nusxalash o‘chirilgan!");
  };

  if (!active) {
    return <div className={className}>{children}</div>;
  }

  return (
    <div
      ref={containerRef}
      className={`exam-protected relative select-none ${className}`}
      onCopy={handleProtectedAction}
      onCut={handleProtectedAction}
      onDragStart={handleProtectedAction}
      onContextMenu={handleContextMenu}
    >
      {/* Matnni nusxalash / skrinshot harakati qayd etilganda tezkor ogohlantirish */}
      {blockedAlert && (
        <div
          role="alert"
          className="fixed left-1/2 top-20 z-[80] flex -translate-x-1/2 items-center gap-2 rounded-2xl border border-rose-500/40 bg-slate-950/95 px-4 py-2.5 text-xs font-bold text-rose-200 shadow-2xl backdrop-blur-md"
        >
          <ShieldAlert className="h-4 w-4 shrink-0 text-rose-400" />
          <span>{blockedAlert}</span>
        </div>
      )}

      {/* Asosiy kontent (foydalanuvchi fokusni yo'qotsa xiralashadi) */}
      <div className={windowBlurred ? "pointer-events-none select-none blur-xl opacity-15 transition" : "transition"}>
        {children}
      </div>

      {/* Shaxsiy suv belgisi (rasmga tushirilsa kimning akkaunti ekani ko'rinib turadi) */}
      {showWatermark && !windowBlurred && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 overflow-hidden rounded-3xl select-none"
        >
          <div className="grid h-full w-full -rotate-12 scale-125 grid-cols-3 place-items-center gap-8 opacity-[0.045] dark:opacity-[0.06]">
            {Array.from({ length: 9 }).map((_, idx) => (
              <span
                key={idx}
                className="whitespace-nowrap text-xs font-black tracking-widest text-slate-900 dark:text-white"
              >
                {watermarkText}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Oyna nofaol yoki skrinshot tugmasi bosilganda qora himoya qatlami */}
      {windowBlurred && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center rounded-3xl border border-slate-700/80 bg-slate-950/92 p-6 text-center text-white backdrop-blur-xl">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/20 text-rose-400">
            <Lock className="h-6 w-6" />
          </div>
          <p className="text-sm font-extrabold">{label}</p>
          <p className="mt-1.5 max-w-md text-xs text-slate-300">
            Boshqa oynaga o‘tilganda yoki skrinshot vositasi faollashganda savol va javoblar vaqtincha yashiriladi.
          </p>
          <button
            type="button"
            onClick={() => setWindowBlurred(false)}
            className="mt-4 rounded-xl bg-brand-600 px-4 py-2 text-xs font-bold text-white shadow hover:bg-brand-500"
          >
            Testga qaytish
          </button>
        </div>
      )}
    </div>
  );
}
