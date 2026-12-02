export function HeroIllustration() {
  return (
    <div className="relative mx-auto w-full max-w-lg">
      <div className="absolute -inset-4 rounded-3xl bg-gradient-to-tr from-brand-500/20 via-teal-400/10 to-emerald-300/20 blur-2xl dark:from-brand-500/15 dark:to-teal-500/10" />
      <div className="relative overflow-hidden rounded-3xl border border-slate-200/80 bg-white/90 p-6 shadow-xl backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90">
        <svg
          viewBox="0 0 480 340"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-auto w-full"
          aria-label="Yo‘l harakati xavfsizligi va imtihon simulyatori"
        >
          <rect width="480" height="340" rx="20" className="fill-slate-100 dark:fill-slate-950" />
          {/* Road */}
          <path
            d="M40 310 L175 130 H305 L440 310 Z"
            className="fill-slate-700 dark:fill-slate-800"
          />
          {/* Road center dashed line */}
          <line
            x1="240"
            y1="145"
            x2="240"
            y2="300"
            stroke="#FBBF24"
            strokeWidth="5"
            strokeDasharray="16 14"
            strokeLinecap="round"
          />
          {/* Traffic Light Pole */}
          <rect x="348" y="60" width="8" height="110" rx="4" className="fill-slate-500" />
          <rect x="330" y="34" width="44" height="92" rx="12" className="fill-slate-800 dark:fill-slate-700" />
          <circle cx="352" cy="56" r="9" fill="#EF4444" opacity="0.35" />
          <circle cx="352" cy="80" r="9" fill="#F59E0B" opacity="0.35" />
          <circle cx="352" cy="104" r="10" fill="#10B981" />
          {/* Priority Sign (Diamond) */}
          <rect x="116" y="74" width="6" height="96" rx="3" className="fill-slate-500" />
          <g transform="translate(119 66) rotate(45)">
            <rect x="-24" y="-24" width="48" height="48" rx="6" fill="#FFFFFF" stroke="#1E293B" strokeWidth="3" />
            <rect x="-15" y="-15" width="30" height="30" rx="3" fill="#FBBF24" />
          </g>
          {/* Stylized Car */}
          <g transform="translate(185, 215)">
            <rect x="10" y="20" width="90" height="34" rx="12" fill="#059669" />
            <path d="M24 22 L38 4 H74 L88 22 Z" fill="#10B981" />
            <rect x="38" y="8" width="16" height="12" rx="2" fill="#E0F2FE" />
            <rect x="58" y="8" width="16" height="12" rx="2" fill="#E0F2FE" />
            <circle cx="28" cy="54" r="10" fill="#0F172A" />
            <circle cx="28" cy="54" r="4" fill="#94A3B8" />
            <circle cx="82" cy="54" r="10" fill="#0F172A" />
            <circle cx="82" cy="54" r="4" fill="#94A3B8" />
          </g>
          {/* Floating Exam Card Badge */}
          <rect x="24" y="24" width="165" height="52" rx="12" className="fill-white dark:fill-slate-800" />
          <circle cx="48" cy="50" r="12" fill="#D1FAE5" />
          <path d="M43 50 L47 54 L54 46" stroke="#059669" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="68" y="39" width="96" height="8" rx="4" className="fill-slate-700 dark:fill-slate-200" />
          <rect x="68" y="54" width="66" height="7" rx="3.5" fill="#10B981" />
        </svg>
      </div>
    </div>
  );
}
