import { useId } from "react";

interface BrandLogoProps {
  compact?: boolean;
  size?: "sm" | "md" | "lg";
  withFrame?: boolean;
  subtitle?: string;
}

export function BrandLogo({
  compact = false,
  size = "md",
  withFrame = false,
  subtitle,
}: BrandLogoProps) {
  const uid = useId().replace(/:/g, "");
  const leftId = `avto-left-${uid}`;
  const cyanId = `avto-cyan-${uid}`;

  const markDims =
    size === "lg"
      ? "h-12 w-12"
      : size === "sm"
        ? "h-8 w-8"
        : "h-9 w-9";
  const framePad =
    size === "lg"
      ? "h-16 w-16 rounded-2xl p-2.5"
      : size === "sm"
        ? "h-9 w-9 rounded-xl p-1"
        : "h-10 w-10 rounded-xl p-1.5";
  const textSize =
    size === "lg" ? "text-2xl" : size === "sm" ? "text-lg" : "text-xl";

  const svgMark = (
    <svg
      viewBox="0 0 64 56"
      className={withFrame ? "h-full w-full" : markDims}
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={leftId} x1="6" y1="50" x2="36" y2="6" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#3B82F6" />
        </linearGradient>
        <linearGradient id={cyanId} x1="22" y1="42" x2="58" y2="10" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2563EB" />
          <stop offset="50%" stopColor="#0EA5E9" />
          <stop offset="100%" stopColor="#22D3EE" />
        </linearGradient>
      </defs>
      {/* Left pillar + A apex leaving open road channel below */}
      <path
        d="M6 50 L23.5 8 H34.5 L40.5 21.5 L32.5 28 L28.2 19 L14.8 50 Z"
        fill={`url(#${leftId})`}
      />
      {/* Perspective road centerline dashes inside the A negative space */}
      <path d="M18.6 49 H22 L23.1 44 H20 Z" fill="#22D3EE" />
      <path d="M21.2 40.5 H24 L25 36.2 H22.5 Z" fill="#22D3EE" opacity="0.9" />
      <path d="M23.7 33.2 H25.9 L26.7 29.6 H24.8 Z" fill="#22D3EE" opacity="0.8" />
      {/* Upward IQ victory checkmark cutting right across the A */}
      <path
        d="M23 30.2 L30 37.2 L56.5 11.2 L58.5 13 L30.6 42.8 L20.8 33 Z"
        fill={`url(#${cyanId})`}
      />
      {/* Sturdy right leg beneath checkmark */}
      <path d="M41.5 34.2 L49.5 50 H37.8 L32.8 40.2 Z" fill={`url(#${cyanId})`} />
    </svg>
  );

  return (
    <div className="inline-flex shrink-0 items-center gap-2.5 select-none">
      {withFrame ? (
        <div
          className={`flex shrink-0 items-center justify-center bg-[#101B35] shadow-md shadow-blue-950/25 ring-1 ring-white/10 ${framePad}`}
        >
          {svgMark}
        </div>
      ) : (
        <div className="flex shrink-0 items-center justify-center">{svgMark}</div>
      )}

      {!compact && (
        <div className="flex flex-col leading-none">
          <span
            className={`font-extrabold tracking-tight text-[#101B35] dark:text-white ${textSize}`}
          >
            Avto
            <span className="text-[#0284C7] dark:text-[#22D3EE]">IQ</span>
          </span>
          {subtitle && (
            <span className="mt-0.5 text-[10px] font-semibold tracking-wide text-slate-500 dark:text-slate-400">
              {subtitle}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
